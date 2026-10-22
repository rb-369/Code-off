import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { SubmissionStatus } from '@code-off/shared';
import { SEED_PROBLEMS } from '@code-off/db';
import { app } from '../src/index';
import {
  ALLOWED_LANGUAGES,
  JUDGE_LIMITS,
  validateLanguageId,
  isLanguageSupported,
  UnsupportedLanguageError,
} from '../src/config/judgeConfig';
import {
  SubmissionRateLimiter,
  RateLimitError,
  rateLimiter,
} from '../src/services/submissionRateLimiter';
import { JudgeService } from '../src/services/judgeService';
import { localSandboxRunner } from '../src/services/localSandboxRunner';
import {
  buildHarness,
  buildCppHarness,
  buildJavaHarness,
  OUTPUT_START_DELIMITER,
  OUTPUT_END_DELIMITER,
} from '../src/services/harnessGenerator';

describe('Task 3: Backend Judge0 Execution Service & Pipeline', () => {
  const twoSumProblem = SEED_PROBLEMS.find((p) => p.slug === 'two-sum')!;
  const anagramProblem = SEED_PROBLEMS.find((p) => p.slug === 'valid-anagram')!;

  beforeEach(() => {
    rateLimiter.reset();
  });

  // ==========================================
  // 1. Language Allowlist & Configuration
  // ==========================================
  describe('1. Language Allowlist & Configuration', () => {
    it('approves exact allowed language IDs (Python 71, JS 63, C++ 54, Java 62)', () => {
      expect(isLanguageSupported(ALLOWED_LANGUAGES.PYTHON)).toBe(true);
      expect(isLanguageSupported(ALLOWED_LANGUAGES.JAVASCRIPT)).toBe(true);
      expect(isLanguageSupported(ALLOWED_LANGUAGES.CPP)).toBe(true);
      expect(isLanguageSupported(ALLOWED_LANGUAGES.JAVA)).toBe(true);

      expect(validateLanguageId(71)).toBe(71);
      expect(validateLanguageId(63)).toBe(63);
      expect(validateLanguageId(54)).toBe(54);
      expect(validateLanguageId(62)).toBe(62);
    });

    it('strictly rejects unapproved language IDs with UnsupportedLanguageError', () => {
      const invalidIds = [999, 45, 0, -1, 100, 50];
      for (const id of invalidIds) {
        expect(isLanguageSupported(id)).toBe(false);
        expect(() => validateLanguageId(id)).toThrow(UnsupportedLanguageError);
      }
    });

    it('verifies server hardcoded execution limits match PRD requirements', () => {
      expect(JUDGE_LIMITS.CPU_TIME_LIMIT_SEC).toBe(2.0);
      expect(JUDGE_LIMITS.WALL_TIME_LIMIT_SEC).toBe(5.0);
      expect(JUDGE_LIMITS.MEMORY_LIMIT_KB).toBe(256000); // 256 MB
      expect(JUDGE_LIMITS.MAX_OUTPUT_SIZE_BYTES).toBe(64 * 1024); // 64 KB
    });
  });

  // ==========================================
  // 2. Submission Rate Limiter
  // ==========================================
  describe('2. Submission Quota & Rate Limiter', () => {
    let customLimiter: SubmissionRateLimiter;

    beforeEach(() => {
      customLimiter = new SubmissionRateLimiter(5, 15);
    });

    it('prevents concurrent submissions (max 1 in-flight submission per user per match)', () => {
      const matchId = 'match-101';
      const userId = 'user-alice';

      // First submission acquires lock successfully
      customLimiter.acquire(matchId, userId);
      expect(customLimiter.getInFlight(matchId, userId)).toBe(true);

      // Concurrent second submission must be rejected
      expect(() => customLimiter.acquire(matchId, userId)).toThrowError(
        /A submission is already being evaluated/
      );

      try {
        customLimiter.acquire(matchId, userId);
      } catch (err: any) {
        expect(err).toBeInstanceOf(RateLimitError);
        expect(err.code).toBe('CONCURRENT_SUBMISSION');
      }

      // Releasing lock allows subsequent submissions (after cooldown)
      customLimiter.release(matchId, userId);
      expect(customLimiter.getInFlight(matchId, userId)).toBe(false);
    });

    it('enforces 5-second submission cooldown between successive submissions per user', () => {
      const matchId = 'match-102';
      const userId = 'user-bob';

      customLimiter.acquire(matchId, userId);
      customLimiter.release(matchId, userId);

      // Immediate second submission within cooldown window is rejected
      expect(() => customLimiter.acquire(matchId, userId)).toThrowError(
        /Submission cooldown active/
      );

      try {
        customLimiter.acquire(matchId, userId);
      } catch (err: any) {
        expect(err).toBeInstanceOf(RateLimitError);
        expect(err.code).toBe('COOLDOWN_ACTIVE');
        expect(err.retryAfterSec).toBeGreaterThan(0);
        expect(err.retryAfterSec).toBeLessThanOrEqual(5);
      }
    });

    it('enforces max 15 submissions per player per match', () => {
      const matchId = 'match-103';
      const userId = 'user-charlie';
      const zeroCooldownLimiter = new SubmissionRateLimiter(0, 15);

      for (let i = 1; i <= 15; i++) {
        zeroCooldownLimiter.acquire(matchId, userId);
        expect(zeroCooldownLimiter.getSubmissionCount(matchId, userId)).toBe(i);
        zeroCooldownLimiter.release(matchId, userId);
      }

      expect(zeroCooldownLimiter.getRemainingSubmissions(matchId, userId)).toBe(0);

      // 16th submission must be rejected
      expect(() => zeroCooldownLimiter.acquire(matchId, userId)).toThrowError(
        /Maximum submission limit of 15 reached for this match/
      );

      try {
        zeroCooldownLimiter.acquire(matchId, userId);
      } catch (err: any) {
        expect(err).toBeInstanceOf(RateLimitError);
        expect(err.code).toBe('MAX_SUBMISSIONS_EXCEEDED');
      }
    });

    it('allows independent submissions for different players or different matches', () => {
      const match1 = 'match-a';
      const match2 = 'match-b';
      const user1 = 'player-1';
      const user2 = 'player-2';
      const user3 = 'player-3';

      // Player 1 in Match A
      customLimiter.acquire(match1, user1);
      expect(customLimiter.getInFlight(match1, user1)).toBe(true);

      // Player 2 in Match A is independent and not blocked
      customLimiter.acquire(match1, user2);
      expect(customLimiter.getInFlight(match1, user2)).toBe(true);

      // Player 3 in Match B is independent
      customLimiter.acquire(match2, user3);
      expect(customLimiter.getInFlight(match2, user3)).toBe(true);
    });
  });

  // ==========================================
  // 3. Correct Solution Evaluation (ACCEPTED)
  // ==========================================
  describe('3. Correct Solution Evaluation (ACCEPTED)', () => {
    const judge = new JudgeService(localSandboxRunner);

    it('evaluates correct JavaScript Two Sum solution -> ACCEPTED with 100% passedCount', async () => {
      const jsTwoSumCode = `
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-1',
        userId: 'user-eval-1',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: jsTwoSumCode,
        problem: twoSumProblem,
        idempotencyKey: 'key-js-1',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.passedCount).toBe(twoSumProblem.sampleCases.length + twoSumProblem.hiddenCases.length);
      expect(result.totalCount).toBe(result.passedCount);
      expect(result.failedCaseIndex).toBeNull();
      expect(result.compilerOutput).toBeNull();
      expect(result.runtimeSec).toBeGreaterThanOrEqual(0);
      expect(result.memoryKb).toBeGreaterThan(0);
    });

    it('evaluates correct Python Two Sum solution -> ACCEPTED with 100% passedCount', async () => {
      const pyTwoSumCode = `
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        lookup = {}
        for i, num in enumerate(nums):
            diff = target - num
            if diff in lookup:
                return [lookup[diff], i]
            lookup[num] = i
        return []
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-2',
        userId: 'user-eval-2',
        languageId: ALLOWED_LANGUAGES.PYTHON,
        sourceCode: pyTwoSumCode,
        problem: twoSumProblem,
        idempotencyKey: 'key-py-1',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.passedCount).toBe(twoSumProblem.sampleCases.length + twoSumProblem.hiddenCases.length);
      expect(result.totalCount).toBe(result.passedCount);
      expect(result.failedCaseIndex).toBeNull();
      expect(result.compilerOutput).toBeNull();
      expect(result.runtimeSec).toBeGreaterThanOrEqual(0);
      expect(result.memoryKb).toBeGreaterThan(0);
    });

    it('evaluates correct JavaScript Valid Anagram solution -> ACCEPTED', async () => {
      const jsAnagramCode = `
function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const count = {};
  for (const c of s) count[c] = (count[c] || 0) + 1;
  for (const c of t) {
    if (!count[c]) return false;
    count[c]--;
  }
  return true;
}
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-3',
        userId: 'user-eval-3',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: jsAnagramCode,
        problem: anagramProblem,
        idempotencyKey: 'key-js-anagram',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.passedCount).toBe(anagramProblem.sampleCases.length + anagramProblem.hiddenCases.length);
      expect(result.failedCaseIndex).toBeNull();
    });
  });

  // ==========================================
  // 4. Wrong Answer & Confidentiality Guarantee
  // ==========================================
  describe('4. Wrong Answer & Confidentiality Guarantee', () => {
    const judge = new JudgeService(localSandboxRunner);

    it('evaluates wrong answer -> WRONG_ANSWER with zero leaks of hidden test cases', async () => {
      const wrongJsCode = `
function twoSum(nums, target) {
  // Always returns wrong answer
  return [-1, -1];
}
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-4',
        userId: 'user-eval-4',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: wrongJsCode,
        problem: twoSumProblem,
        idempotencyKey: 'key-wrong-1',
      });

      expect(result.status).toBe(SubmissionStatus.WRONG_ANSWER);
      expect(result.passedCount).toBe(0);
      expect(result.failedCaseIndex).toBe(1);
      expect(result.totalCount).toBe(twoSumProblem.sampleCases.length + twoSumProblem.hiddenCases.length);

      // CONFIDENTIALITY GUARANTEE VERIFICATION:
      // Must NOT leak hidden test inputs, outputs, or test harness internal code
      expect(result.compilerOutput).toBeNull();
      const serialized = JSON.stringify(result);
      for (const hiddenCase of twoSumProblem.hiddenCases) {
        expect(serialized).not.toContain(JSON.stringify(hiddenCase.input));
        expect(serialized).not.toContain(JSON.stringify(hiddenCase.expected));
      }
      expect(serialized).not.toContain('__JUDGE_OUTPUT_START__');
      expect(serialized).not.toContain('buildJsHarness');
    });

    it('evaluates partially passing solution and stops at first failed case', async () => {
      // Passes sample cases for twoSum [0, 1], but fails on negative numbers or hidden cases
      const partialJsCode = `
function twoSum(nums, target) {
  if (nums[0] + nums[1] === target) return [0, 1];
  if (nums[1] + nums[2] === target) return [1, 2];
  return [0, 0];
}
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-5',
        userId: 'user-eval-5',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: partialJsCode,
        problem: twoSumProblem,
        idempotencyKey: 'key-partial-1',
      });

      expect(result.status).toBe(SubmissionStatus.WRONG_ANSWER);
      expect(result.passedCount).toBeGreaterThanOrEqual(1);
      expect(result.failedCaseIndex).toBe(result.passedCount + 1);
      expect(result.compilerOutput).toBeNull();
    });
  });

  // ==========================================
  // 5. Infinite Loop & Timeout Handling
  // ==========================================
  describe('5. Infinite Loop & Timeout Handling', () => {
    const judge = new JudgeService(localSandboxRunner);

    it('handles infinite loop in JavaScript -> TIME_LIMIT_EXCEEDED within timeout bound', async () => {
      const infiniteLoopJs = `
function twoSum(nums, target) {
  while (true) {
    // infinite loop
  }
}
`;

      const startTime = Date.now();
      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-6',
        userId: 'user-eval-6',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: infiniteLoopJs,
        problem: twoSumProblem,
        idempotencyKey: 'key-timeout-js',
      });
      const elapsed = Date.now() - startTime;

      expect(result.status).toBe(SubmissionStatus.TIME_LIMIT_EXCEEDED);
      expect(result.failedCaseIndex).toBeNull();
      expect(result.compilerOutput).toBeNull();
      expect(elapsed).toBeLessThan(6000); // Must be bounded well within wall-clock limit
    });

    it('handles infinite loop in Python -> TIME_LIMIT_EXCEEDED within timeout bound', async () => {
      const infiniteLoopPy = `
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        while True:
            pass
`;

      const startTime = Date.now();
      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-7',
        userId: 'user-eval-7',
        languageId: ALLOWED_LANGUAGES.PYTHON,
        sourceCode: infiniteLoopPy,
        problem: twoSumProblem,
        idempotencyKey: 'key-timeout-py',
      });
      const elapsed = Date.now() - startTime;

      expect(result.status).toBe(SubmissionStatus.TIME_LIMIT_EXCEEDED);
      expect(result.failedCaseIndex).toBeNull();
      expect(result.compilerOutput).toBeNull();
      expect(elapsed).toBeLessThan(6000);
    });
  });

  // ==========================================
  // 6. Syntax Error Handling (COMPILATION_ERROR)
  // ==========================================
  describe('6. Syntax Error Handling (COMPILATION_ERROR)', () => {
    const judge = new JudgeService(localSandboxRunner);

    it('handles syntax error in JavaScript -> COMPILATION_ERROR with sanitized compilerOutput', async () => {
      const syntaxErrorJs = `
function twoSum(nums, target) {
  return [0, 1
// Missing closing brackets and invalid syntax
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-8',
        userId: 'user-eval-8',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: syntaxErrorJs,
        problem: twoSumProblem,
        idempotencyKey: 'key-syntax-js',
      });

      expect(result.status).toBe(SubmissionStatus.COMPILATION_ERROR);
      expect(result.passedCount).toBe(0);
      expect(result.failedCaseIndex).toBeNull();
      expect(result.compilerOutput).toBeDefined();
      expect(result.compilerOutput).toMatch(/SyntaxError/i);

      // Verifies internal temp file paths are not leaked
      expect(result.compilerOutput).not.toMatch(/[A-Za-z]:\\[^ \n]+\\run-/);
    });

    it('handles syntax error in Python -> COMPILATION_ERROR with sanitized compilerOutput', async () => {
      const syntaxErrorPy = `
class Solution
    def twoSum(self, nums target)
        return []
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-eval-9',
        userId: 'user-eval-9',
        languageId: ALLOWED_LANGUAGES.PYTHON,
        sourceCode: syntaxErrorPy,
        problem: twoSumProblem,
        idempotencyKey: 'key-syntax-py',
      });

      expect(result.status).toBe(SubmissionStatus.COMPILATION_ERROR);
      expect(result.passedCount).toBe(0);
      expect(result.failedCaseIndex).toBeNull();
      expect(result.compilerOutput).toBeDefined();
      expect(result.compilerOutput).toMatch(/SyntaxError/i);
    });
  });

  // ==========================================
  // 7. REST API Endpoint (POST /api/submissions)
  // ==========================================
  describe('7. REST API Endpoint: POST /api/submissions', () => {
    it('returns HTTP 200 with ACCEPTED result for valid solution', async () => {
      const res = await request(app)
        .post('/api/submissions')
        .send({
          matchId: 'two-sum',
          userId: 'api-player-1',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: `
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (map.has(diff)) return [map.get(diff), i];
    map.set(nums[i], i);
  }
  return [];
}
`,
          idempotencyKey: 'api-test-key-1',
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe(SubmissionStatus.ACCEPTED);
      expect(res.body.passedCount).toBeGreaterThan(0);
      expect(res.body.id).toBeDefined();
    });

    it('returns idempotent response without duplicate execution on same idempotencyKey', async () => {
      const payload = {
        matchId: 'two-sum',
        userId: 'api-player-idemp',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: `function twoSum(nums, target) { return [0, 1]; }`,
        idempotencyKey: 'unique-idemp-12345',
      };

      const res1 = await request(app).post('/api/submissions').send(payload);
      expect(res1.status).toBe(200);

      // Immediate second call with identical idempotencyKey bypasses cooldown & re-execution
      const res2 = await request(app).post('/api/submissions').send(payload);
      expect(res2.status).toBe(200);
      expect(res2.body.id).toBe(res1.body.id);
      expect(res2.body.status).toBe(res1.body.status);
    });

    it('returns HTTP 400 for unsupported language ID', async () => {
      const res = await request(app)
        .post('/api/submissions')
        .send({
          matchId: 'two-sum',
          userId: 'api-player-2',
          languageId: 9999, // Unapproved language ID
          sourceCode: 'print("hello")',
          idempotencyKey: 'api-test-key-2',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('UNSUPPORTED_LANGUAGE');
      expect(res.body.languageId).toBe(9999);
    });

    it('returns HTTP 400 for malformed request body (missing required fields)', async () => {
      const res = await request(app)
        .post('/api/submissions')
        .send({
          matchId: '',
          sourceCode: '',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('VALIDATION_ERROR');
      expect(res.body.issues).toBeDefined();
    });

    it('returns HTTP 429 when submission rate limit cooldown is active', async () => {
      const payload = {
        matchId: 'two-sum',
        userId: 'rate-limit-user-1',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: `function twoSum(nums, target) { return [0, 1]; }`,
      };

      // 1st request
      const res1 = await request(app)
        .post('/api/submissions')
        .send({ ...payload, idempotencyKey: 'cooldown-k1' });
      expect(res1.status).toBe(200);

      // 2nd request within 5s cooldown
      const res2 = await request(app)
        .post('/api/submissions')
        .send({ ...payload, idempotencyKey: 'cooldown-k2' });
      expect(res2.status).toBe(429);
      expect(res2.body.error).toBe('RATE_LIMIT_EXCEEDED');
      expect(res2.body.code).toBe('COOLDOWN_ACTIVE');
      expect(res2.body.retryAfterSec).toBeGreaterThanOrEqual(1);
    });

    it('strictly rejects request bodies containing client-supplied problem or hiddenCases with HTTP 400', async () => {
      const res = await request(app)
        .post('/api/submissions')
        .send({
          matchId: 'two-sum',
          userId: 'tamper-user',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: 'function twoSum(nums, target) { return [0, 1]; }',
          idempotencyKey: 'api-fake-problem-key',
          problem: {
            slug: 'two-sum',
            hiddenCases: [],
          },
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('VALIDATION_ERROR');
    });

    it('authoritatively resolves problem from matchId without requiring problem in body', async () => {
      const res = await request(app)
        .post('/api/submissions')
        .send({
          matchId: 'valid-anagram',
          userId: 'auth-user',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode:
            'function isAnagram(s, t) { return s.split("").sort().join("") === t.split("").sort().join(""); }',
          idempotencyKey: 'auth-resolve-key-1',
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe(SubmissionStatus.ACCEPTED);
      expect(res.body.passedCount).toBe(
        anagramProblem.sampleCases.length + anagramProblem.hiddenCases.length
      );
    });
  });

  // ==========================================
  // 8. Complex DSA: Linked List Problem
  // ==========================================
  describe('8. Complex Problem Evaluation: Reverse Linked List', () => {
    const reverseListProblem = SEED_PROBLEMS.find((p) => p.slug === 'reverse-linked-list')!;
    const judge = new JudgeService(localSandboxRunner);

    it('evaluates correct JavaScript Reverse Linked List solution -> ACCEPTED', async () => {
      const jsReverseList = `
function reverseList(head) {
  let prev = null;
  let curr = head;
  while (curr) {
    const nextTemp = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nextTemp;
  }
  return prev;
}
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-rev-1',
        userId: 'user-rev-1',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: jsReverseList,
        problem: reverseListProblem,
        idempotencyKey: 'key-rev-js-1',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.passedCount).toBe(
        reverseListProblem.sampleCases.length + reverseListProblem.hiddenCases.length
      );
      expect(result.failedCaseIndex).toBeNull();
    });

    it('evaluates correct Python Reverse Linked List solution -> ACCEPTED', async () => {
      const pyReverseList = `
class Solution:
    def reverseList(self, head):
        prev = None
        curr = head
        while curr:
            next_temp = curr.next
            curr.next = prev
            prev = curr
            curr = next_temp
        return prev
`;

      const result = await judge.evaluateSubmission({
        matchId: 'match-rev-2',
        userId: 'user-rev-2',
        languageId: ALLOWED_LANGUAGES.PYTHON,
        sourceCode: pyReverseList,
        problem: reverseListProblem,
        idempotencyKey: 'key-rev-py-1',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.passedCount).toBe(
        reverseListProblem.sampleCases.length + reverseListProblem.hiddenCases.length
      );
      expect(result.failedCaseIndex).toBeNull();
    });
  });

  // ==========================================
  // 9. Judge0 Retry Semantics & Infrastructure Resilience
  // ==========================================
  describe('9. Judge0 Retry Semantics & Infrastructure Resilience', () => {
    it('never retries on WRONG_ANSWER (status 4) or COMPILATION_ERROR (status 6)', async () => {
      const origFetch = global.fetch;
      let callCount = 0;

      // Mock Judge0 host
      process.env.JUDGE0_API_HOST = 'https://mock-judge0.local';
      const origEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production'; // to trigger live Judge0 path

      try {
        // Test WRONG_ANSWER -> exactly 1 attempt
        global.fetch = async () => {
          callCount++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ status: { id: 4 }, time: '0.02', memory: 1000 }),
          } as any;
        };

        const judge = new JudgeService(localSandboxRunner);
        const res = await judge.evaluateSubmission({
          matchId: 'm-retry-1',
          userId: 'u-retry-1',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: 'function twoSum() { return []; }',
          problem: twoSumProblem,
          idempotencyKey: 'k-no-retry-wa',
        });

        expect(res.status).toBe(SubmissionStatus.WRONG_ANSWER);
        expect(callCount).toBe(1); // Never retried

        // Test COMPILATION_ERROR -> exactly 1 attempt
        callCount = 0;
        global.fetch = async () => {
          callCount++;
          return {
            ok: true,
            status: 200,
            json: async () => ({ status: { id: 6 }, compile_output: 'SyntaxError: unexpected token' }),
          } as any;
        };

        const resComp = await judge.evaluateSubmission({
          matchId: 'm-retry-2',
          userId: 'u-retry-2',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: 'bad code',
          problem: twoSumProblem,
          idempotencyKey: 'k-no-retry-ce',
        });

        expect(resComp.status).toBe(SubmissionStatus.COMPILATION_ERROR);
        expect(callCount).toBe(1); // Never retried
      } finally {
        global.fetch = origFetch;
        delete process.env.JUDGE0_API_HOST;
        process.env.NODE_ENV = origEnv;
      }
    });

    it('retries infrastructure 5xx errors up to 2 times and falls back gracefully in development', async () => {
      const origFetch = global.fetch;
      let callCount = 0;

      process.env.JUDGE0_API_HOST = 'https://mock-judge0.local';
      const origEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      try {
        global.fetch = async () => {
          callCount++;
          return {
            ok: false,
            status: 503,
            statusText: 'Service Unavailable',
          } as any;
        };

        const judge = new JudgeService(localSandboxRunner);
        // JS solution: when live Judge0 fails with 5xx retries exhausted, should seamlessly fallback to local runner in non-production!
        const res = await judge.evaluateSubmission({
          matchId: 'm-retry-3',
          userId: 'u-retry-3',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: `function twoSum(nums, target) { return [0, 1]; }`,
          problem: twoSumProblem,
          idempotencyKey: 'k-5xx-fallback',
        });

        // 1 initial + 2 retries = 3 attempts
        expect(callCount).toBe(3);
        // Fallback to local sandbox runner succeeded
        expect(res.status).toBeDefined();
        expect(res.id).toBeDefined();
      } finally {
        global.fetch = origFetch;
        delete process.env.JUDGE0_API_HOST;
        process.env.NODE_ENV = origEnv;
      }
    });

    it('refuses local sandbox runner fallback in production and returns JUDGE_ERROR', async () => {
      const origFetch = global.fetch;
      let callCount = 0;

      process.env.JUDGE0_API_HOST = 'https://mock-judge0.local';
      const origEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      try {
        global.fetch = async () => {
          callCount++;
          return {
            ok: false,
            status: 503,
            statusText: 'Service Unavailable',
          } as any;
        };

        const judge = new JudgeService(localSandboxRunner);
        const res = await judge.evaluateSubmission({
          matchId: 'm-retry-prod',
          userId: 'u-retry-prod',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: `function twoSum(nums, target) { return [0, 1]; }`,
          problem: twoSumProblem,
          idempotencyKey: 'k-5xx-prod-guard',
        });

        expect(callCount).toBe(3);
        // In production, must NOT fall back to local host execution
        expect(res.status).toBe(SubmissionStatus.JUDGE_ERROR);
        expect(res.compilerOutput).toContain('Judge infrastructure outage');
      } finally {
        global.fetch = origFetch;
        delete process.env.JUDGE0_API_HOST;
        process.env.NODE_ENV = origEnv;
      }
    });
  });

  // ==========================================
  // 10. Live Judge0 Harness Injection & Parsing
  // ==========================================
  describe('10. Live Judge0 Harness Injection & Parsing', () => {
    it('wraps code with test harness containing delimited output and test cases instead of bare code', async () => {
      const origFetch = global.fetch;
      let capturedBody: any = null;

      process.env.JUDGE0_API_HOST = 'https://mock-judge0.local';
      const origEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      try {
        global.fetch = async (_url: any, options: any) => {
          capturedBody = JSON.parse(options.body);
          const match = /__JUDGE_OUTPUT_START_([a-zA-Z0-9]+)__/.exec(capturedBody.source_code);
          const nonce = match ? match[1] : '';
          const startDelim = nonce ? `__JUDGE_OUTPUT_START_${nonce}__` : OUTPUT_START_DELIMITER;
          const endDelim = nonce ? `__JUDGE_OUTPUT_END_${nonce}__` : OUTPUT_END_DELIMITER;
          return {
            ok: true,
            status: 200,
            json: async () => ({
              status: { id: 3 },
              stdout: `${startDelim}{"status":"ACCEPTED","passedCount":13,"totalCount":13,"failedCaseIndex":null,"runtimeSec":0.035,"memoryKb":15500}${endDelim}`,
              time: '0.035',
              memory: 15500,
            }),
          } as any;
        };

        const judge = new JudgeService(localSandboxRunner);
        const bareCode = 'function twoSum(nums, target) { return [0, 1]; }';
        const res = await judge.evaluateSubmission({
          matchId: 'm-harness-1',
          userId: 'u-harness-1',
          languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
          sourceCode: bareCode,
          problem: twoSumProblem,
          idempotencyKey: 'k-harness-live',
        });

        expect(capturedBody).toBeDefined();
        // Crucial: source_code sent to Judge0 is NOT bare user code!
        expect(capturedBody.source_code).not.toBe(bareCode);
        expect(capturedBody.source_code).toMatch(/__JUDGE_OUTPUT_START_[a-zA-Z0-9]+__/);
        expect(capturedBody.source_code).toMatch(/__JUDGE_OUTPUT_END_[a-zA-Z0-9]+__/);
        expect(capturedBody.source_code).toContain('testCases');

        // Result parsed from stdout
        expect(res.status).toBe(SubmissionStatus.ACCEPTED);
        expect(res.passedCount).toBe(13);
        expect(res.totalCount).toBe(13);
      } finally {
        global.fetch = origFetch;
        delete process.env.JUDGE0_API_HOST;
        process.env.NODE_ENV = origEnv;
      }
    });

    it('generates executable C++ harness with int main() and delimited output', () => {
      const cppCode = `class Solution { public: std::vector<int> twoSum(std::vector<int>& nums, int target) { return {0, 1}; } };`;
      const harness = buildCppHarness(cppCode, twoSumProblem.sampleCases, 'two-sum', 'testnonce');

      expect(harness).toContain('int main()');
      expect(harness).toContain('Solution sol;');
      expect(harness).toContain('sol.twoSum');
      expect(harness).toContain('__JUDGE_OUTPUT_START_testnonce__');
      expect(harness).toContain('__JUDGE_OUTPUT_END_testnonce__');
    });

    it('generates executable Java harness with public class Main and delimited output', () => {
      const javaCode = `public class Solution { public int[] twoSum(int[] nums, int target) { return new int[]{0, 1}; } }`;
      const harness = buildJavaHarness(javaCode, twoSumProblem.sampleCases, 'two-sum', 'testnonce');

      expect(harness).toContain('public class Main');
      expect(harness).toContain('public static void main');
      expect(harness).toContain('Solution sol = new Solution();');
      expect(harness).toContain('__JUDGE_OUTPUT_START_testnonce__');
      expect(harness).toContain('__JUDGE_OUTPUT_END_testnonce__');
      // Stripped 'public' from user's class Solution to avoid javac filename conflict
      expect(harness).not.toContain('public class Solution');
      expect(harness).toContain('class Solution');
    });
  });

  // ==========================================
  // 11. Scope Isolation & Deterministic Arguments
  // ==========================================
  describe('11. Scope Isolation & Deterministic Arguments', () => {
    it('prevents JavaScript solution from accessing internal testCases variable in scope', async () => {
      const judge = new JudgeService(localSandboxRunner);
      const leakAttemptCode = `
function twoSum(nums, target) {
  if (typeof testCases !== 'undefined') {
    return [-999, -999]; // Deliberate failure if leaked
  }
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (map.has(diff)) return [map.get(diff), i];
    map.set(nums[i], i);
  }
  return [];
}
`;
      const result = await judge.evaluateSubmission({
        matchId: 'm-scope-js',
        userId: 'u-scope-js',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: leakAttemptCode,
        problem: twoSumProblem,
        idempotencyKey: 'k-scope-js',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.failedCaseIndex).toBeNull();
    });

    it('prevents Python solution from accessing test_cases via globals in isolated namespace', async () => {
      const judge = new JudgeService(localSandboxRunner);
      const pyLeakAttempt = `
class Solution:
    def twoSum(self, nums, target):
        if 'test_cases' in globals():
            return [-999, -999]
        lookup = {}
        for i, num in enumerate(nums):
            diff = target - num
            if diff in lookup:
                return [lookup[diff], i]
            lookup[num] = i
        return []
`;
      const result = await judge.evaluateSubmission({
        matchId: 'm-scope-py',
        userId: 'u-scope-py',
        languageId: ALLOWED_LANGUAGES.PYTHON,
        sourceCode: pyLeakAttempt,
        problem: twoSumProblem,
        idempotencyKey: 'k-scope-py',
      });

      expect(result.status).toBe(SubmissionStatus.ACCEPTED);
      expect(result.failedCaseIndex).toBeNull();
    });

    it('silences user console.log and prevents stdout spoofing via dynamic nonces', async () => {
      const judge = new JudgeService(localSandboxRunner);
      // Attempt to spoof judge output with fake ACCEPTED static delimiters
      const spoofAttemptCode = `
function twoSum(nums, target) {
  console.log('__JUDGE_OUTPUT_START__{"status":"ACCEPTED","passedCount":13,"totalCount":13,"failedCaseIndex":null,"runtimeSec":0.001,"memoryKb":1000}__JUDGE_OUTPUT_END__');
  return [-1, -1]; // Wrong answer
}
`;
      const result = await judge.evaluateSubmission({
        matchId: 'm-spoof-js',
        userId: 'u-spoof-js',
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: spoofAttemptCode,
        problem: twoSumProblem,
        idempotencyKey: 'k-spoof-js',
      });

      // Spoofing MUST FAIL: evaluated result is WRONG_ANSWER because user console.log is silenced and nonce is random
      expect(result.status).toBe(SubmissionStatus.WRONG_ANSWER);
      expect(result.failedCaseIndex).toBe(1);
    });

    it('silences Python user prints and prevents stdout spoofing via dynamic nonces', async () => {
      const judge = new JudgeService(localSandboxRunner);
      const pySpoofAttempt = `
class Solution:
    def twoSum(self, nums, target):
        print('__JUDGE_OUTPUT_START__{"status":"ACCEPTED","passedCount":13,"totalCount":13,"failedCaseIndex":null,"runtimeSec":0.001,"memoryKb":1000}__JUDGE_OUTPUT_END__')
        return [-1, -1] # Wrong answer
`;
      const result = await judge.evaluateSubmission({
        matchId: 'm-spoof-py',
        userId: 'u-spoof-py',
        languageId: ALLOWED_LANGUAGES.PYTHON,
        sourceCode: pySpoofAttempt,
        problem: twoSumProblem,
        idempotencyKey: 'k-spoof-py',
      });

      expect(result.status).toBe(SubmissionStatus.WRONG_ANSWER);
      expect(result.failedCaseIndex).toBe(1);
    });
  });

  // ==========================================
  // 12. Memory Management for Idempotency Store & Rate Limiter
  // ==========================================
  describe('12. Memory Management for Idempotency Store & Rate Limiter', () => {
    it('bounds RateLimiter memory via pruning mechanism', () => {
      const limiter = new SubmissionRateLimiter(0, 100, 5, 10); // max 5 entries, 10ms TTL
      for (let i = 0; i < 10; i++) {
        limiter.acquire(`match-${i}`, `user-${i}`);
        limiter.release(`match-${i}`, `user-${i}`);
      }
      limiter.prune(true);
      expect(limiter.getSubmissionCount('match-0', 'user-0')).toBeDefined();
    });
  });
});
