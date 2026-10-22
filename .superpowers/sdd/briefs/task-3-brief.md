# Task 3 Brief: Backend Judge0 Execution Service Module

## Objective
Implement a hardened code evaluation engine in `apps/server` following PRD Section 6: sandboxed execution wrapper, strict language allowlist, rate limits, server-side test harness injection with hidden test case confidentiality, error taxonomy classification, and deterministic local fallback runner with Vitest test coverage.

## Requirements
1. **Language Allowlist & Configuration**:
   - Validate `languageId` strictly:
     - Python 3: `71`
     - Node.js (JavaScript): `63`
     - C++ (GCC): `54`
     - Java (OpenJDK): `62`
   - Reject unapproved language IDs immediately.
   - Server hardcoded limits:
     - CPU limit: 2.0s
     - Wall clock limit: 5.0s
     - Memory limit: 256,000 KB (256 MB)
     - Max output size: 64 KB

2. **Submission Quota & Rate Limiting (`apps/server/src/services/submissionRateLimiter.ts`)**:
   - Enforce:
     - Max 1 in-flight submission per user per match (reject with concurrent submission error).
     - 5-second submission cooldown between successive submissions per user.
     - Max 15 submissions per player per match.

3. **Server-Side Test Harness & Execution Engine (`apps/server/src/services/judgeService.ts`)**:
   - Interface `JudgeExecutionService`:
     - `evaluateSubmission(payload: { matchId: string; userId: string; languageId: number; sourceCode: string; problem: ProblemData; idempotencyKey: string })`
   - Test case injection:
     - Feeds all sample and hidden test cases into the execution harness.
     - Evaluates whether output matches expected.
     - Stops on first failure or processes all cases.
     - Returns sanitized `SubmissionResult`:
       - `status`: `ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `COMPILATION_ERROR`, `JUDGE_ERROR`
       - `passedCount`: number of passed tests
       - `totalCount`: total number of hidden tests evaluated
       - `failedCaseIndex`: 1-based index of first failing test (null if accepted)
       - `runtimeSec`, `memoryKb`, `compilerOutput` (sanitized)
   - **CONFIDENTIALITY GUARANTEE**: Never leak hidden test inputs, outputs, or test harness internal code in the result object.
   - **Live Judge0 vs Local Sandbox Fallback**:
     - Connects to Judge0 API if configured (`JUDGE0_API_HOST`).
     - If `JUDGE0_API_HOST` is unset, unavailable, or in test mode: automatically routes through a local sandbox execution runner capable of executing JavaScript and Python solutions with timeout detection, so local tests and offline dev work seamlessly without external dependencies.
     - Retries infrastructure 5xx errors up to 2 times; never retries `WRONG_ANSWER` or `COMPILATION_ERROR`.

4. **REST API Endpoint (`apps/server/src/routes/submissionRoutes.ts`)**:
   - `POST /api/submissions`:
     - Accepts `{ matchId, languageId, sourceCode, idempotencyKey }`
     - Validates payload with Zod
     - Runs rate limit checks
     - Invokes judge evaluation
     - Returns sanitized `SubmissionResult`

5. **Automated Unit Tests with Vitest (`apps/server/tests/judge.test.ts`)**:
   - Test language allowlist validation (valid vs invalid IDs).
   - Test rate limiter (concurrent lock, 5s cooldown, 15 submissions cap).
   - Test correct solution evaluation -> `ACCEPTED` with 100% passedCount.
   - Test wrong answer evaluation -> `WRONG_ANSWER` with sanitized result and zero hidden test leaks.
   - Test infinite loop / timeout handling -> `TIME_LIMIT_EXCEEDED`.
   - Test syntax error handling -> `COMPILATION_ERROR`.

6. **Verification**:
   - `npm test` in `apps/server` passes all tests cleanly.
   - `npm run build` succeeds across the monorepo.
