// ==========================================
// Code Off - Server-Side Test Harness Generator
// ==========================================

import { SubmissionStatus } from '@code-off/shared';
import { ALLOWED_LANGUAGES, JUDGE_LIMITS } from '../config/judgeConfig';
import { TestCasePayload, RawJudgeResult } from './localSandboxRunner';

export const OUTPUT_START_DELIMITER = '__JUDGE_OUTPUT_START__';
export const OUTPUT_END_DELIMITER = '__JUDGE_OUTPUT_END__';

/**
 * Returns delimiters dynamically parameterized with a unique submission nonce.
 */
export function getOutputDelimiters(submissionNonce?: string): { start: string; end: string } {
  if (submissionNonce) {
    return {
      start: `__JUDGE_OUTPUT_START_${submissionNonce}__`,
      end: `__JUDGE_OUTPUT_END_${submissionNonce}__`,
    };
  }
  return {
    start: OUTPUT_START_DELIMITER,
    end: OUTPUT_END_DELIMITER,
  };
}

/**
 * Parses delimited judge output JSON from process stdout.
 * When a submissionNonce is provided, strictly validates that the dynamic nonce delimiters match.
 */
export function parseJudgeOutput(rawOutput: string, submissionNonce?: string): RawJudgeResult | null {
  if (!rawOutput) return null;

  let startIdx = -1;
  let endIdx = -1;
  let startDelimLen = 0;

  if (submissionNonce) {
    const { start: startDelim, end: endDelim } = getOutputDelimiters(submissionNonce);
    startIdx = rawOutput.indexOf(startDelim);
    endIdx = rawOutput.indexOf(endDelim);
    startDelimLen = startDelim.length;
  } else {
    // Check if output contains dynamic nonce delimiters first
    const dynamicMatch = /__JUDGE_OUTPUT_START_([a-zA-Z0-9]+)__/.exec(rawOutput);
    if (dynamicMatch) {
      const nonce = dynamicMatch[1];
      const startDelim = `__JUDGE_OUTPUT_START_${nonce}__`;
      const endDelim = `__JUDGE_OUTPUT_END_${nonce}__`;
      startIdx = rawOutput.indexOf(startDelim);
      endIdx = rawOutput.indexOf(endDelim);
      startDelimLen = startDelim.length;
    } else {
      startIdx = rawOutput.indexOf(OUTPUT_START_DELIMITER);
      endIdx = rawOutput.indexOf(OUTPUT_END_DELIMITER);
      startDelimLen = OUTPUT_START_DELIMITER.length;
    }
  }

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return null;
  }

  const jsonStr = rawOutput.substring(startIdx + startDelimLen, endIdx).trim();
  try {
    const data = JSON.parse(jsonStr);
    const failedIdx =
      data.failedCaseIndex !== null && data.failedCaseIndex !== undefined && Number(data.failedCaseIndex) > 0
        ? Number(data.failedCaseIndex)
        : null;

    return {
      status: data.status as SubmissionStatus,
      passedCount: Number(data.passedCount) || 0,
      totalCount: Number(data.totalCount) || 0,
      failedCaseIndex: failedIdx,
      runtimeSec: typeof data.runtimeSec === 'number' ? data.runtimeSec : 0.01,
      memoryKb: typeof data.memoryKb === 'number' ? data.memoryKb : 15000,
      compilerOutput: null,
    };
  } catch {
    return null;
  }
}

/**
 * Sanitizes compiler output by removing internal filesystem paths.
 */
export function sanitizeCompilerOutput(output: string, tempDir?: string): string {
  if (!output) return '';
  let sanitized = output;
  if (tempDir) {
    const escaped = tempDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    sanitized = sanitized.replace(
      new RegExp(escaped + '[\\\\/](run-[a-f0-9-]+\\.[a-z]+)', 'gi'),
      'solution'
    );
  }
  sanitized = sanitized
    .replace(/[A-Za-z]:\\[^ \n\r\t:]+\\(run-[a-f0-9-]+\.[a-z]+)/gi, 'solution')
    .replace(/\/tmp\/[^ \n\r\t:]+\/(run-[a-f0-9-]+\.[a-z]+)/gi, 'solution')
    .replace(/File ".*[\\\/](run-[a-f0-9-]+\.py)",/gi, 'File "solution.py",')
    .trim();

  if (sanitized.length > JUDGE_LIMITS.MAX_OUTPUT_SIZE_BYTES) {
    sanitized = sanitized.slice(0, JUDGE_LIMITS.MAX_OUTPUT_SIZE_BYTES) + '... (truncated)';
  }
  return sanitized;
}

/**
 * Dynamically extracts declared function or variable names from JavaScript source code.
 */
export function extractJsFunctionNames(sourceCode: string): string[] {
  const names: string[] = [];
  const fnRegex =
    /(?:function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)|(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:function|\([^)]*\)\s*=>|[a-zA-Z_$][a-zA-Z0-9_$]*\s*=>))/g;
  let match: RegExpExecArray | null;
  while ((match = fnRegex.exec(sourceCode)) !== null) {
    const name = match[1] || match[2];
    if (name && !['ListNode', 'arrayToList', 'listToArray', 'deepEqual'].includes(name)) {
      names.push(name);
    }
  }
  return names;
}

/**
 * Dynamically extracts declared function names from Python source code.
 */
export function extractPythonFunctionNames(sourceCode: string): string[] {
  const names: string[] = [];
  const fnRegex = /def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g;
  let match: RegExpExecArray | null;
  while ((match = fnRegex.exec(sourceCode)) !== null) {
    const name = match[1];
    if (name && !['ListNode', 'array_to_list', 'list_to_array', '__init__'].includes(name)) {
      names.push(name);
    }
  }
  return names;
}

/**
 * Builds an executable JavaScript harness with clean scope isolation.
 */
export function buildJsHarness(
  sourceCode: string,
  testCases: TestCasePayload[],
  problemSlug?: string,
  submissionNonce?: string
): string {
  const { start: startDelim, end: endDelim } = getOutputDelimiters(submissionNonce);
  const sanitizedSlug = problemSlug || '';
  const serializedCases = JSON.stringify(testCases);
  const candidateNames = extractJsFunctionNames(sourceCode);

  return `
// Server-Side Injected Test Harness (JavaScript)
(function() {
  const _origStdoutWrite = process.stdout.write.bind(process.stdout);
  const _noop = function() { return true; };

  // Silence user console and stdout during execution so user prints cannot leak or tamper with test output
  console.log = _noop;
  console.info = _noop;
  console.warn = _noop;
  console.error = _noop;
  console.debug = _noop;
  process.stdout.write = _noop;

  function ListNode(val, next) {
    this.val = (val === undefined ? 0 : val);
    this.next = (next === undefined ? null : next);
  }

  function arrayToList(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const dummy = new ListNode(0);
    let curr = dummy;
    for (let i = 0; i < arr.length; i++) {
      curr.next = new ListNode(arr[i]);
      curr = curr.next;
    }
    return dummy.next;
  }

  function listToArray(head) {
    const arr = [];
    let curr = head;
    let count = 0;
    while (curr && count < 100000) {
      arr.push(curr.val);
      curr = curr.next;
      count++;
    }
    return arr;
  }

  function deepEqual(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if (!deepEqual(a[i], b[i])) return false;
      }
      return true;
    }
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (let i = 0; i < keysA.length; i++) {
      const k = keysA[i];
      if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
      if (!deepEqual(a[k], b[k])) return false;
    }
    return true;
  }

  // --- SCOPE ISOLATION: User code runs inside isolated closure without access to testCases ---
  const userExports = (function() {
    ${sourceCode}

    let target = null;
    if (typeof Solution === 'function') {
      try {
        const inst = new Solution();
        const proto = Object.getPrototypeOf(inst);
        const methods = Object.getOwnPropertyNames(proto).filter(m => m !== 'constructor' && typeof inst[m] === 'function');
        if (methods.length > 0) {
          target = inst[methods[0]].bind(inst);
        }
      } catch {}
    }

    if (!target) {
      const candidates = ${JSON.stringify(candidateNames)};
      candidates.push('twoSum', 'isAnagram', 'reverseList', 'lengthOfLongestSubstring', 'coinChange');
      for (const name of candidates) {
        try {
          if (typeof eval(name) === 'function') {
            target = eval(name);
            break;
          }
        } catch {}
      }
    }

    if (!target) {
      for (const key of Object.getOwnPropertyNames(globalThis)) {
        if (typeof globalThis[key] === 'function' && !['ListNode', 'arrayToList', 'listToArray', 'deepEqual'].includes(key)) {
          target = globalThis[key];
          break;
        }
      }
    }

    return target;
  })();

  if (!userExports) {
    throw new Error('No callable solution function found in submission');
  }

  // --- RUNNER SCOPE: testCases is evaluated and executed against user target function ---
  (function(targetFn) {
    const testCases = ${serializedCases};
    const slug = ${JSON.stringify(sanitizedSlug)};
    const PARAM_ORDERS = {
      'two-sum': ['nums', 'target'],
      'valid-anagram': ['s', 't'],
      'reverse-linked-list': ['head'],
      'longest-substring-without-repeating': ['s'],
      'coin-change': ['coins', 'amount']
    };

    let passedCount = 0;
    let failedCaseIndex = null;
    const hrStart = process.hrtime.bigint();

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      let args = [];
      if (slug === 'reverse-linked-list') {
        const headArr = (tc.input && tc.input.head) ? tc.input.head : (Array.isArray(tc.input) ? tc.input : []);
        args = [arrayToList(headArr)];
      } else if (slug && PARAM_ORDERS[slug] && tc.input && typeof tc.input === 'object' && !Array.isArray(tc.input)) {
        // Enforce deterministic argument ordering based on problem specification
        args = PARAM_ORDERS[slug].map(k => tc.input[k]);
      } else if (tc.input !== null && typeof tc.input === 'object' && !Array.isArray(tc.input)) {
        // Stable key sorting to avoid insertion order dependency
        args = Object.keys(tc.input).sort().map(k => tc.input[k]);
      } else if (Array.isArray(tc.input)) {
        args = tc.input;
      } else {
        args = [tc.input];
      }

      let result;
      try {
        result = targetFn.apply(null, args);
      } catch (err) {
        failedCaseIndex = i + 1;
        break;
      }

      if (slug === 'reverse-linked-list') {
        if (result && typeof result === 'object' && 'val' in result) {
          result = listToArray(result);
        } else if (result === null || result === undefined) {
          result = [];
        }
      }

      if (deepEqual(result, tc.expected)) {
        passedCount++;
      } else {
        failedCaseIndex = i + 1;
        break;
      }
    }

    const hrEnd = process.hrtime.bigint();
    const runtimeSec = Number(hrEnd - hrStart) / 1e9;
    const mem = process.memoryUsage();
    const memoryKb = Math.round(mem.heapUsed / 1024);

    const output = {
      status: failedCaseIndex === null ? 'ACCEPTED' : 'WRONG_ANSWER',
      passedCount,
      totalCount: testCases.length,
      failedCaseIndex,
      runtimeSec: Math.round(runtimeSec * 1000) / 1000,
      memoryKb,
    };

    _origStdoutWrite('${startDelim}' + JSON.stringify(output) + '${endDelim}\\n');
  })(userExports);
})();
`;
}

/**
 * Builds an executable Python harness with clean namespace isolation.
 */
export function buildPythonHarness(
  sourceCode: string,
  testCases: TestCasePayload[],
  problemSlug?: string,
  submissionNonce?: string
): string {
  const { start: startDelim, end: endDelim } = getOutputDelimiters(submissionNonce);
  const sanitizedSlug = problemSlug || '';
  const serializedCases = JSON.stringify(testCases);
  const candidateNames = extractPythonFunctionNames(sourceCode);

  return `
# Server-Side Injected Test Harness (Python)
import sys, json, time, tracemalloc, io

_real_stdout = sys.stdout
_blackhole = io.StringIO()
# Silence stdout during user execution so prints cannot leak or tamper with test output
sys.stdout = _blackhole

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def array_to_list(arr):
    if not arr:
        return None
    dummy = ListNode(0)
    curr = dummy
    for v in arr:
        curr.next = ListNode(v)
        curr = curr.next
    return dummy.next

def list_to_array(head):
    arr = []
    curr = head
    count = 0
    while curr and count < 100000:
        arr.append(curr.val)
        curr = curr.next
        count += 1
    return arr

# --- SCOPE ISOLATION: Execute user code in isolated namespace without test_cases ---
user_code = ${JSON.stringify(sourceCode)}
user_ns = {
    '__builtins__': __builtins__,
    'ListNode': ListNode
}

try:
    exec(user_code, user_ns)
except Exception as e:
    sys.stderr.write(f"SyntaxError or RuntimeError: {e}\\n")
    sys.exit(1)

# Dynamically resolve target function from user_ns
target_fn = None
if 'Solution' in user_ns and isinstance(user_ns['Solution'], type):
    try:
        inst = user_ns['Solution']()
        candidates = ${JSON.stringify(candidateNames)} + ['twoSum', 'isAnagram', 'reverseList', 'lengthOfLongestSubstring', 'coinChange']
        for c in candidates:
            if hasattr(inst, c) and callable(getattr(inst, c)):
                target_fn = getattr(inst, c)
                break
        if not target_fn:
            for attr in dir(inst):
                if not attr.startswith('_') and callable(getattr(inst, attr)):
                    target_fn = getattr(inst, attr)
                    break
    except Exception:
        pass

if not target_fn:
    candidates = ${JSON.stringify(candidateNames)} + ['twoSum', 'isAnagram', 'reverseList', 'lengthOfLongestSubstring', 'coinChange']
    for c in candidates:
        if c in user_ns and callable(user_ns[c]):
            target_fn = user_ns[c]
            break

if not target_fn:
    for k, v in user_ns.items():
        if callable(v) and not k.startswith('_') and k not in ['array_to_list', 'list_to_array', 'ListNode']:
            target_fn = v
            break

if not target_fn:
    sys.stderr.write("No callable solution function or Solution class found\\n")
    sys.exit(1)

slug = ${JSON.stringify(sanitizedSlug)}
test_cases = json.loads('''${serializedCases.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}''')

PARAM_ORDERS = {
    'two-sum': ['nums', 'target'],
    'valid-anagram': ['s', 't'],
    'reverse-linked-list': ['head'],
    'longest-substring-without-repeating': ['s'],
    'coin-change': ['coins', 'amount']
}

passed_count = 0
failed_case_index = None

tracemalloc.start()
t0 = time.perf_counter()

for i, tc in enumerate(test_cases):
    tc_input = tc["input"]
    expected = tc["expected"]

    try:
        if slug == "reverse-linked-list":
            head_arr = tc_input.get("head", []) if isinstance(tc_input, dict) else (tc_input if isinstance(tc_input, list) else [])
            res = target_fn(array_to_list(head_arr))
            if isinstance(res, ListNode):
                res = list_to_array(res)
            elif res is None:
                res = []
        elif isinstance(tc_input, dict):
            # Try keyword arguments first
            try:
                res = target_fn(**tc_input)
            except TypeError:
                order = PARAM_ORDERS.get(slug)
                if order and all(k in tc_input for k in order):
                    res = target_fn(*[tc_input[k] for k in order])
                else:
                    sorted_keys = sorted(tc_input.keys())
                    res = target_fn(*[tc_input[k] for k in sorted_keys])
        elif isinstance(tc_input, list):
            res = target_fn(*tc_input)
        else:
            res = target_fn(tc_input)
    except Exception:
        failed_case_index = i + 1
        break

    if res == expected:
        passed_count += 1
    else:
        failed_case_index = i + 1
        break

t1 = time.perf_counter()
_, peak = tracemalloc.get_traced_memory()
tracemalloc.stop()

runtime_sec = round(t1 - t0, 4)
memory_kb = max(1024, int(peak / 1024))

out = {
    "status": "ACCEPTED" if failed_case_index is None else "WRONG_ANSWER",
    "passedCount": passed_count,
    "totalCount": len(test_cases),
    "failedCaseIndex": failed_case_index,
    "runtimeSec": runtime_sec,
    "memoryKb": memory_kb
}
_real_stdout.write('${startDelim}' + json.dumps(out) + '${endDelim}\\n')
_real_stdout.flush()
`;
}

/**
 * Generates C++ test runner blocks based on problem slug and test cases.
 */
function generateCppCaseExecution(problemSlug: string | undefined, testCases: TestCasePayload[]): string {
  const slug = problemSlug || '';

  if (slug === 'two-sum') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == 0) {
        std::vector<int> nums = { ${Array.isArray(tc.input?.nums) ? tc.input.nums.join(',') : ''} };
        int target = ${Number(tc.input?.target) || 0};
        std::vector<int> expected = { ${Array.isArray(tc.expected) ? tc.expected.join(',') : ''} };
        try {
            std::vector<int> actual = sol.twoSum(nums, target);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (...) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'valid-anagram') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == 0) {
        std::string s = ${JSON.stringify(tc.input?.s ?? '')};
        std::string t = ${JSON.stringify(tc.input?.t ?? '')};
        bool expected = ${tc.expected ? 'true' : 'false'};
        try {
            bool actual = sol.isAnagram(s, t);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (...) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'reverse-linked-list') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == 0) {
        std::vector<int> headVals = { ${Array.isArray(tc.input?.head) ? tc.input.head.join(',') : ''} };
        std::vector<int> expected = { ${Array.isArray(tc.expected) ? tc.expected.join(',') : ''} };
        try {
            ListNode* head = createList(headVals);
            ListNode* rev = sol.reverseList(head);
            std::vector<int> actual = listToVector(rev);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (...) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'longest-substring-without-repeating') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == 0) {
        std::string s = ${JSON.stringify(tc.input?.s ?? '')};
        int expected = ${Number(tc.expected) || 0};
        try {
            int actual = sol.lengthOfLongestSubstring(s);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (...) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'coin-change') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == 0) {
        std::vector<int> coins = { ${Array.isArray(tc.input?.coins) ? tc.input.coins.join(',') : ''} };
        int amount = ${Number(tc.input?.amount) || 0};
        int expected = ${Number(tc.expected) || 0};
        try {
            int actual = sol.coinChange(coins, amount);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (...) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  // Fallback for custom / unexpected problems
  return `
    failedCaseIndex = 1;
  `;
}

/**
 * Builds an executable C++ harness with main method and delimited result output.
 */
export function buildCppHarness(
  sourceCode: string,
  testCases: TestCasePayload[],
  problemSlug?: string,
  submissionNonce?: string
): string {
  const { start: startDelim, end: endDelim } = getOutputDelimiters(submissionNonce);
  const caseExecution = generateCppCaseExecution(problemSlug, testCases);

  return `
// Server-Side Injected Test Harness (C++ GCC)
#include <iostream>
#include <vector>
#include <string>
#include <chrono>
#include <algorithm>
#include <map>
#include <unordered_map>
#include <set>
#include <unordered_set>
#include <queue>
#include <stack>
#include <cmath>

#ifndef LISTNODE_DEF
#define LISTNODE_DEF
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};
#endif

static ListNode* createList(const std::vector<int>& vals) {
    if (vals.empty()) return nullptr;
    ListNode* head = new ListNode(vals[0]);
    ListNode* curr = head;
    for (size_t i = 1; i < vals.size(); ++i) {
        curr->next = new ListNode(vals[i]);
        curr = curr->next;
    }
    return head;
}

static std::vector<int> listToVector(ListNode* head) {
    std::vector<int> res;
    ListNode* curr = head;
    int count = 0;
    while (curr && count < 100000) {
        res.push_back(curr->val);
        curr = curr->next;
        count++;
    }
    return res;
}

// --- USER CODE START ---
${sourceCode}
// --- USER CODE END ---

int main() {
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);

    int passedCount = 0;
    int failedCaseIndex = 0;
    int totalCount = ${testCases.length};
    auto start = std::chrono::high_resolution_clock::now();

    Solution sol;

    ${caseExecution}

    auto finish = std::chrono::high_resolution_clock::now();
    double runtimeSec = std::chrono::duration<double>(finish - start).count();

    std::cout << "${startDelim}{\\"status\\":\\"" 
              << (failedCaseIndex == 0 ? "ACCEPTED" : "WRONG_ANSWER") 
              << "\\",\\"passedCount\\":" << passedCount 
              << ",\\"totalCount\\":" << totalCount 
              << ",\\"failedCaseIndex\\":" << (failedCaseIndex == 0 ? "null" : std::to_string(failedCaseIndex))
              << ",\\"runtimeSec\\":" << runtimeSec 
              << ",\\"memoryKb\\":16000}${endDelim}\\n";

    return 0;
}
`;
}

/**
 * Generates Java test runner blocks based on problem slug and test cases.
 */
function generateJavaCaseExecution(problemSlug: string | undefined, testCases: TestCasePayload[]): string {
  const slug = problemSlug || '';

  if (slug === 'two-sum') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == null) {
        int[] nums = new int[]{ ${Array.isArray(tc.input?.nums) ? tc.input.nums.join(',') : ''} };
        int target = ${Number(tc.input?.target) || 0};
        int[] expected = new int[]{ ${Array.isArray(tc.expected) ? tc.expected.join(',') : ''} };
        try {
            int[] actual = sol.twoSum(nums, target);
            if (Arrays.equals(actual, expected)) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (Exception e) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'valid-anagram') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == null) {
        String s = ${JSON.stringify(tc.input?.s ?? '')};
        String t = ${JSON.stringify(tc.input?.t ?? '')};
        boolean expected = ${tc.expected ? 'true' : 'false'};
        try {
            boolean actual = sol.isAnagram(s, t);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (Exception e) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'reverse-linked-list') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == null) {
        int[] headVals = new int[]{ ${Array.isArray(tc.input?.head) ? tc.input.head.join(',') : ''} };
        int[] expected = new int[]{ ${Array.isArray(tc.expected) ? tc.expected.join(',') : ''} };
        try {
            ListNode head = createList(headVals);
            ListNode rev = sol.reverseList(head);
            int[] actual = listToArray(rev);
            if (Arrays.equals(actual, expected)) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (Exception e) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'longest-substring-without-repeating') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == null) {
        String s = ${JSON.stringify(tc.input?.s ?? '')};
        int expected = ${Number(tc.expected) || 0};
        try {
            int actual = sol.lengthOfLongestSubstring(s);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (Exception e) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  if (slug === 'coin-change') {
    return testCases
      .map(
        (tc, idx) => `
    if (failedCaseIndex == null) {
        int[] coins = new int[]{ ${Array.isArray(tc.input?.coins) ? tc.input.coins.join(',') : ''} };
        int amount = ${Number(tc.input?.amount) || 0};
        int expected = ${Number(tc.expected) || 0};
        try {
            int actual = sol.coinChange(coins, amount);
            if (actual == expected) {
                passedCount++;
            } else {
                failedCaseIndex = ${idx + 1};
            }
        } catch (Exception e) {
            failedCaseIndex = ${idx + 1};
        }
    }`
      )
      .join('\n');
  }

  return `
    failedCaseIndex = 1;
  `;
}

/**
 * Builds an executable Java harness with Main class and delimited result output.
 */
export function buildJavaHarness(
  sourceCode: string,
  testCases: TestCasePayload[],
  problemSlug?: string,
  submissionNonce?: string
): string {
  const { start: startDelim, end: endDelim } = getOutputDelimiters(submissionNonce);
  // Strip public class Solution / ListNode to allow packaging into Main.java
  const sanitizedSource = sourceCode
    .replace(/public\s+class\s+Solution/g, 'class Solution')
    .replace(/public\s+class\s+ListNode/g, 'class ListNode');

  const caseExecution = generateJavaCaseExecution(problemSlug, testCases);

  return `
// Server-Side Injected Test Harness (Java OpenJDK)
import java.util.*;

class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

// --- USER CODE START ---
${sanitizedSource}
// --- USER CODE END ---

public class Main {
    static ListNode createList(int[] vals) {
        if (vals == null || vals.length == 0) return null;
        ListNode head = new ListNode(vals[0]);
        ListNode curr = head;
        for (int i = 1; i < vals.length; i++) {
            curr.next = new ListNode(vals[i]);
            curr = curr.next;
        }
        return head;
    }

    static int[] listToArray(ListNode head) {
        List<Integer> list = new ArrayList<>();
        ListNode curr = head;
        int count = 0;
        while (curr != null && count < 100000) {
            list.add(curr.val);
            curr = curr.next;
            count++;
        }
        int[] res = new int[list.size()];
        for (int i = 0; i < list.size(); i++) res[i] = list.get(i);
        return res;
    }

    public static void main(String[] args) {
        int passedCount = 0;
        Integer failedCaseIndex = null;
        int totalCount = ${testCases.length};
        long startTime = System.nanoTime();

        Solution sol = new Solution();

        ${caseExecution}

        long endTime = System.nanoTime();
        double runtimeSec = (endTime - startTime) / 1e9;
        String status = failedCaseIndex == null ? "ACCEPTED" : "WRONG_ANSWER";
        String failedStr = failedCaseIndex == null ? "null" : String.valueOf(failedCaseIndex);

        System.out.println("${startDelim}{\\"status\\":\\"" + status + "\\",\\"passedCount\\":" + passedCount + ",\\"totalCount\\":" + totalCount + ",\\"failedCaseIndex\\":" + failedStr + ",\\"runtimeSec\\":" + runtimeSec + ",\\"memoryKb\\":16000}${endDelim}");
    }
}
`;
}

/**
 * Universal harness generator for any supported language.
 */
export function buildHarness(
  languageId: number,
  sourceCode: string,
  testCases: TestCasePayload[],
  problemSlug?: string,
  submissionNonce?: string
): string {
  switch (languageId) {
    case ALLOWED_LANGUAGES.JAVASCRIPT:
      return buildJsHarness(sourceCode, testCases, problemSlug, submissionNonce);
    case ALLOWED_LANGUAGES.PYTHON:
      return buildPythonHarness(sourceCode, testCases, problemSlug, submissionNonce);
    case ALLOWED_LANGUAGES.CPP:
      return buildCppHarness(sourceCode, testCases, problemSlug, submissionNonce);
    case ALLOWED_LANGUAGES.JAVA:
      return buildJavaHarness(sourceCode, testCases, problemSlug, submissionNonce);
    default:
      throw new Error(`Unsupported language ID ${languageId} for harness generation`);
  }
}
