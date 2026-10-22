// ==========================================
// Code Off - Local Deterministic Sandbox Runner
// ==========================================

import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vm from 'vm';
import { v4 as uuidv4 } from 'uuid';
import { SubmissionStatus } from '@code-off/shared';
import { ALLOWED_LANGUAGES, JUDGE_LIMITS } from '../config/judgeConfig';

export interface TestCasePayload {
  input: any;
  expected: any;
}

export interface SandboxExecutionOptions {
  languageId: number;
  sourceCode: string;
  testCases: TestCasePayload[];
  problemSlug?: string;
  timeoutMs?: number;
}

export interface RawJudgeResult {
  status: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  failedCaseIndex: number | null;
  runtimeSec: number;
  memoryKb: number | null;
  compilerOutput: string | null;
}

const OUTPUT_START_DELIMITER = '__JUDGE_OUTPUT_START__';
const OUTPUT_END_DELIMITER = '__JUDGE_OUTPUT_END__';

export class LocalSandboxRunner {
  private tempDir: string;

  constructor() {
    this.tempDir = path.join(os.tmpdir(), 'code-off-sandbox');
    if (!fs.existsSync(this.tempDir)) {
      try {
        fs.mkdirSync(this.tempDir, { recursive: true });
      } catch {
        this.tempDir = os.tmpdir();
      }
    }
  }

  /**
   * Executes code in a local isolated child process sandbox.
   * Supports JavaScript (63) and Python 3 (71).
   */
  public async execute(options: SandboxExecutionOptions): Promise<RawJudgeResult> {
    const { languageId, sourceCode, testCases, problemSlug, timeoutMs } = options;
    const effectiveTimeoutMs = timeoutMs || JUDGE_LIMITS.CPU_TIME_LIMIT_SEC * 1000;

    if (languageId === ALLOWED_LANGUAGES.JAVASCRIPT) {
      return this.executeJavaScript(sourceCode, testCases, problemSlug, effectiveTimeoutMs);
    } else if (languageId === ALLOWED_LANGUAGES.PYTHON) {
      return this.executePython(sourceCode, testCases, problemSlug, effectiveTimeoutMs);
    } else {
      return {
        status: SubmissionStatus.JUDGE_ERROR,
        passedCount: 0,
        totalCount: testCases.length,
        failedCaseIndex: null,
        runtimeSec: 0,
        memoryKb: null,
        compilerOutput: `Local sandbox fallback only supports JavaScript (63) and Python (71). Language ID ${languageId} requires live Judge0.`,
      };
    }
  }

  /**
   * Evaluates JavaScript solution with Node.js child process.
   */
  private async executeJavaScript(
    sourceCode: string,
    testCases: TestCasePayload[],
    problemSlug?: string,
    timeoutMs = 2000
  ): Promise<RawJudgeResult> {
    // 1. Fast static syntax check
    try {
      new vm.Script(sourceCode);
    } catch (err: any) {
      const errMsg = err?.message || 'Invalid JavaScript';
      const sanitizedMsg = this.sanitizeCompilerOutput(
        errMsg.startsWith('SyntaxError') ? errMsg : `SyntaxError: ${errMsg}`
      );
      return {
        status: SubmissionStatus.COMPILATION_ERROR,
        passedCount: 0,
        totalCount: testCases.length,
        failedCaseIndex: null,
        runtimeSec: 0,
        memoryKb: null,
        compilerOutput: sanitizedMsg,
      };
    }

    // 2. Generate injected test harness
    const harnessCode = this.buildJsHarness(sourceCode, testCases, problemSlug);
    const tempFile = path.join(this.tempDir, `run-${uuidv4()}.cjs`);

    try {
      await fs.promises.writeFile(tempFile, harnessCode, 'utf8');

      const result = await this.runProcess(
        'node',
        ['--max-old-space-size=256', tempFile],
        timeoutMs,
        testCases.length
      );
      return result;
    } finally {
      try {
        if (fs.existsSync(tempFile)) {
          await fs.promises.unlink(tempFile);
        }
      } catch {
        // Ignore cleanup error
      }
    }
  }

  /**
   * Evaluates Python solution with Python child process.
   */
  private async executePython(
    sourceCode: string,
    testCases: TestCasePayload[],
    problemSlug?: string,
    timeoutMs = 2000
  ): Promise<RawJudgeResult> {
    // 1. Fast static syntax check with ast.parse
    const syntaxCheckScript = `
import ast, sys
try:
    ast.parse(sys.stdin.read())
except SyntaxError as e:
    sys.stderr.write(f"SyntaxError: {e.msg} at line {e.lineno}")
    sys.exit(1)
except IndentationError as e:
    sys.stderr.write(f"IndentationError: {e.msg} at line {e.lineno}")
    sys.exit(1)
`;

    const syntaxCheck = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
      const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
      const child = spawn(pyCmd, ['-c', syntaxCheckScript], { timeout: 3000 });
      let stderr = '';

      child.stderr.on('data', (d) => {
        stderr += d.toString();
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve({ ok: true });
        } else {
          resolve({ ok: false, error: stderr.trim() });
        }
      });

      child.on('error', () => {
        resolve({ ok: true }); // Fallback to execution if quick check fails to spawn
      });

      child.stdin.write(sourceCode);
      child.stdin.end();
    });

    if (!syntaxCheck.ok && syntaxCheck.error) {
      return {
        status: SubmissionStatus.COMPILATION_ERROR,
        passedCount: 0,
        totalCount: testCases.length,
        failedCaseIndex: null,
        runtimeSec: 0,
        memoryKb: null,
        compilerOutput: this.sanitizeCompilerOutput(syntaxCheck.error),
      };
    }

    // 2. Generate injected test harness
    const harnessCode = this.buildPythonHarness(sourceCode, testCases, problemSlug);
    const tempFile = path.join(this.tempDir, `run-${uuidv4()}.py`);

    try {
      await fs.promises.writeFile(tempFile, harnessCode, 'utf8');

      const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
      const result = await this.runProcess(
        pyCmd,
        [tempFile],
        timeoutMs,
        testCases.length
      );
      return result;
    } finally {
      try {
        if (fs.existsSync(tempFile)) {
          await fs.promises.unlink(tempFile);
        }
      } catch {
        // Ignore cleanup error
      }
    }
  }

  /**
   * Spawns child process with hard timeout and output extraction.
   */
  private runProcess(
    command: string,
    args: string[],
    timeoutMs: number,
    totalCasesCount: number
  ): Promise<RawJudgeResult> {
    return new Promise((resolve) => {
      let stdout = '';
      let stderr = '';
      let isTimedOut = false;
      const startTime = Date.now();

      const child = spawn(command, args, {
        timeout: timeoutMs,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      const timer = setTimeout(() => {
        isTimedOut = true;
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
      }, timeoutMs);

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('error', (err: any) => {
        clearTimeout(timer);
        if (err.code === 'ETIMEDOUT' || isTimedOut) {
          return resolve({
            status: SubmissionStatus.TIME_LIMIT_EXCEEDED,
            passedCount: 0,
            totalCount: totalCasesCount,
            failedCaseIndex: null,
            runtimeSec: timeoutMs / 1000,
            memoryKb: null,
            compilerOutput: null,
          });
        }
        resolve({
          status: SubmissionStatus.JUDGE_ERROR,
          passedCount: 0,
          totalCount: totalCasesCount,
          failedCaseIndex: null,
          runtimeSec: 0,
          memoryKb: null,
          compilerOutput: this.sanitizeCompilerOutput(err.message || 'Execution error'),
        });
      });

      child.on('close', (code, signal) => {
        clearTimeout(timer);
        const elapsedSec = (Date.now() - startTime) / 1000;

        if (isTimedOut || signal === 'SIGTERM' || signal === 'SIGKILL' || code === 143 || code === 137) {
          return resolve({
            status: SubmissionStatus.TIME_LIMIT_EXCEEDED,
            passedCount: 0,
            totalCount: totalCasesCount,
            failedCaseIndex: null,
            runtimeSec: timeoutMs / 1000,
            memoryKb: null,
            compilerOutput: null,
          });
        }

        // Memory limit detection (Node OOM or exit code 134)
        if (
          stderr.includes('JavaScript heap out of memory') ||
          stderr.includes('MemoryError') ||
          code === 134
        ) {
          return resolve({
            status: SubmissionStatus.MEMORY_LIMIT_EXCEEDED,
            passedCount: 0,
            totalCount: totalCasesCount,
            failedCaseIndex: null,
            runtimeSec: elapsedSec,
            memoryKb: JUDGE_LIMITS.MEMORY_LIMIT_KB,
            compilerOutput: null,
          });
        }

        // Try extracting delimited judge output
        const parsed = this.parseJudgeOutput(stdout);
        if (parsed) {
          return resolve(parsed);
        }

        // Syntax error or compilation error
        if (stderr.includes('SyntaxError') || stderr.includes('IndentationError')) {
          return resolve({
            status: SubmissionStatus.COMPILATION_ERROR,
            passedCount: 0,
            totalCount: totalCasesCount,
            failedCaseIndex: null,
            runtimeSec: elapsedSec,
            memoryKb: null,
            compilerOutput: this.sanitizeCompilerOutput(stderr),
          });
        }

        // Unhandled crash during execution -> WRONG_ANSWER on first test with zero test leak
        return resolve({
          status: SubmissionStatus.WRONG_ANSWER,
          passedCount: 0,
          totalCount: totalCasesCount,
          failedCaseIndex: 1,
          runtimeSec: elapsedSec,
          memoryKb: null,
          compilerOutput: null,
        });
      });
    });
  }

  /**
   * Parses the delimited JSON protocol output from stdout.
   */
  private parseJudgeOutput(rawOutput: string): RawJudgeResult | null {
    const startIdx = rawOutput.indexOf(OUTPUT_START_DELIMITER);
    const endIdx = rawOutput.indexOf(OUTPUT_END_DELIMITER);

    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      return null;
    }

    const jsonStr = rawOutput.substring(startIdx + OUTPUT_START_DELIMITER.length, endIdx).trim();
    try {
      const data = JSON.parse(jsonStr);
      return {
        status: data.status as SubmissionStatus,
        passedCount: Number(data.passedCount) || 0,
        totalCount: Number(data.totalCount) || 0,
        failedCaseIndex: data.failedCaseIndex != null ? Number(data.failedCaseIndex) : null,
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
  private sanitizeCompilerOutput(output: string): string {
    if (!output) return '';
    // Strip local directory paths and temp file references
    let sanitized = output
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
   * Injects JavaScript solution and test cases into an isolated harness.
   */
  private buildJsHarness(
    sourceCode: string,
    testCases: TestCasePayload[],
    problemSlug?: string
  ): string {
    const sanitizedSlug = problemSlug || '';
    const serializedCases = JSON.stringify(testCases);

    return `
// Server-Side Injected Test Harness (JavaScript)
(function() {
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

  // --- USER CODE START ---
  ${sourceCode}
  // --- USER CODE END ---

  let targetFn = null;

  if (typeof Solution === 'function') {
    try {
      const inst = new Solution();
      const proto = Object.getPrototypeOf(inst);
      const methods = Object.getOwnPropertyNames(proto).filter(m => m !== 'constructor' && typeof inst[m] === 'function');
      if (methods.length > 0) {
        targetFn = inst[methods[0]].bind(inst);
      }
    } catch {}
  }

  if (!targetFn) {
    const candidates = ['twoSum', 'isAnagram', 'reverseList', 'lengthOfLongestSubstring', 'coinChange'];
    for (const name of candidates) {
      if (typeof globalThis[name] === 'function') {
        targetFn = globalThis[name];
        break;
      }
      try {
        if (typeof eval(name) === 'function') {
          targetFn = eval(name);
          break;
        }
      } catch {}
    }
  }

  if (!targetFn) {
    for (const key of Object.getOwnPropertyNames(globalThis)) {
      if (typeof globalThis[key] === 'function' && !['ListNode', 'arrayToList', 'listToArray', 'deepEqual'].includes(key)) {
        targetFn = globalThis[key];
        break;
      }
    }
  }

  if (!targetFn) {
    throw new Error('No callable solution function found in submission');
  }

  const testCases = ${serializedCases};
  const slug = ${JSON.stringify(sanitizedSlug)};

  let passedCount = 0;
  let failedCaseIndex = null;
  const hrStart = process.hrtime.bigint();

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    let args = [];
    if (slug === 'reverse-linked-list') {
      const headArr = (tc.input && tc.input.head) ? tc.input.head : (Array.isArray(tc.input) ? tc.input : []);
      args = [arrayToList(headArr)];
    } else if (tc.input !== null && typeof tc.input === 'object' && !Array.isArray(tc.input)) {
      args = Object.values(tc.input);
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

  process.stdout.write('${OUTPUT_START_DELIMITER}' + JSON.stringify(output) + '${OUTPUT_END_DELIMITER}\\n');
})();
`;
  }

  /**
   * Injects Python solution and test cases into an isolated harness.
   */
  private buildPythonHarness(
    sourceCode: string,
    testCases: TestCasePayload[],
    problemSlug?: string
  ): string {
    const sanitizedSlug = problemSlug || '';
    const serializedCases = JSON.stringify(testCases);

    return `
# Server-Side Injected Test Harness (Python)
import sys, json, time, tracemalloc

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

# --- USER CODE START ---
${sourceCode}
# --- USER CODE END ---

slug = ${JSON.stringify(sanitizedSlug)}
test_cases = json.loads('''${serializedCases.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}''')

target_fn = None
if 'Solution' in globals() and isinstance(globals()['Solution'], type):
    try:
        inst = globals()['Solution']()
        candidates = ['twoSum', 'isAnagram', 'reverseList', 'lengthOfLongestSubstring', 'coinChange']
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
    candidates = ['twoSum', 'isAnagram', 'reverseList', 'lengthOfLongestSubstring', 'coinChange']
    for c in candidates:
        if c in globals() and callable(globals()[c]):
            target_fn = globals()[c]
            break

if not target_fn:
    for k, v in globals().items():
        if callable(v) and not k.startswith('_') and k not in ['array_to_list', 'list_to_array', 'ListNode']:
            target_fn = v
            break

if not target_fn:
    raise RuntimeError('No callable solution function or Solution class found')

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
            res = target_fn(**tc_input)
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
sys.stdout.write('${OUTPUT_START_DELIMITER}' + json.dumps(out) + '${OUTPUT_END_DELIMITER}\\n')
`;
  }
}

export const localSandboxRunner = new LocalSandboxRunner();
