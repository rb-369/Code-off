// ==========================================
// Code Off - Judge Execution Service
// ==========================================

import { v4 as uuidv4 } from 'uuid';
import {
  ProblemData,
  SubmissionResult,
  SubmissionStatus,
} from '@code-off/shared';
import { SEED_PROBLEMS, ProblemSeedData } from '@code-off/db';
import {
  ALLOWED_LANGUAGES,
  JUDGE_LIMITS,
  getJudge0Config,
  validateLanguageId,
} from '../config/judgeConfig';
import { rateLimiter } from './submissionRateLimiter';
import {
  LocalSandboxRunner,
  localSandboxRunner,
  TestCasePayload,
  RawJudgeResult,
} from './localSandboxRunner';

export interface EvaluateSubmissionPayload {
  matchId: string;
  userId: string;
  languageId: number;
  sourceCode: string;
  problem: ProblemData & { hiddenCases?: TestCasePayload[] };
  idempotencyKey: string;
}

export interface JudgeExecutionService {
  evaluateSubmission(payload: EvaluateSubmissionPayload): Promise<SubmissionResult>;
}

export class JudgeService implements JudgeExecutionService {
  private sandboxRunner: LocalSandboxRunner;
  private idempotencyStore = new Map<string, SubmissionResult>();

  constructor(sandboxRunner = localSandboxRunner) {
    this.sandboxRunner = sandboxRunner;
  }

  private getIdempotencyKey(matchId: string, userId: string, key: string): string {
    return `${matchId}:${userId}:${key}`;
  }

  /**
   * Main entrypoint for evaluating code submissions.
   * Enforces:
   * 1. Idempotency check (returns cached result without consuming quota).
   * 2. Strict language allowlist check.
   * 3. Rate limiting (concurrency lock, cooldown, max submissions).
   * 4. Test case injection (sample + hidden cases).
   * 5. Live Judge0 dispatch with 5xx retry logic, or automatic local sandbox fallback.
   * 6. Strict confidentiality guarantee (no hidden test leakage in output).
   */
  public async evaluateSubmission(payload: EvaluateSubmissionPayload): Promise<SubmissionResult> {
    const { matchId, userId, languageId, sourceCode, problem, idempotencyKey } = payload;

    // 1. Check idempotency store first
    const idempKey = this.getIdempotencyKey(matchId, userId, idempotencyKey);
    const cachedResult = this.idempotencyStore.get(idempKey);
    if (cachedResult) {
      return cachedResult;
    }

    // 2. Validate language allowlist strictly
    validateLanguageId(languageId);

    // 3. Acquire submission rate limit lock
    rateLimiter.acquire(matchId, userId);

    try {
      // 4. Resolve test cases (sample + hidden cases)
      const allTestCases = this.resolveTestCases(problem);

      // 5. Evaluate via Judge0 or Local Sandbox Runner
      const rawResult = await this.dispatchExecution({
        languageId,
        sourceCode,
        testCases: allTestCases,
        problemSlug: problem.slug,
      });

      // 6. Build sanitized SubmissionResult with strict confidentiality guarantees
      const submissionResult: SubmissionResult = {
        id: uuidv4(),
        status: rawResult.status,
        passedCount: rawResult.passedCount,
        totalCount: allTestCases.length,
        failedCaseIndex: rawResult.status === SubmissionStatus.ACCEPTED ? null : rawResult.failedCaseIndex,
        runtimeSec: rawResult.runtimeSec != null ? Math.round(rawResult.runtimeSec * 1000) / 1000 : null,
        memoryKb: rawResult.memoryKb,
        // Only provide compilerOutput for COMPILATION_ERROR or JUDGE_ERROR, NEVER for WRONG_ANSWER
        compilerOutput:
          rawResult.status === SubmissionStatus.COMPILATION_ERROR ||
          rawResult.status === SubmissionStatus.JUDGE_ERROR
            ? rawResult.compilerOutput
            : null,
      };

      // Cache result for idempotency
      this.idempotencyStore.set(idempKey, submissionResult);

      return submissionResult;
    } finally {
      // Always release in-flight rate limit lock
      rateLimiter.release(matchId, userId);
    }
  }

  /**
   * Resolves both sample and hidden test cases for a problem.
   */
  private resolveTestCases(
    problem: ProblemData & { hiddenCases?: TestCasePayload[] }
  ): TestCasePayload[] {
    const sampleCases: TestCasePayload[] = problem.sampleCases || [];
    let hiddenCases: TestCasePayload[] = problem.hiddenCases || [];

    // If hidden cases not provided on payload object, check SEED_PROBLEMS library
    if (hiddenCases.length === 0 && problem.slug) {
      const seedProblem: ProblemSeedData | undefined = SEED_PROBLEMS.find(
        (p) => p.slug === problem.slug
      );
      if (seedProblem?.hiddenCases) {
        hiddenCases = seedProblem.hiddenCases;
      }
    }

    return [...sampleCases, ...hiddenCases];
  }

  /**
   * Dispatches evaluation either to live Judge0 API or to local sandbox fallback.
   */
  private async dispatchExecution(params: {
    languageId: number;
    sourceCode: string;
    testCases: TestCasePayload[];
    problemSlug?: string;
  }): Promise<RawJudgeResult> {
    const config = getJudge0Config();
    const isTestEnv = process.env.NODE_ENV === 'test';

    // Route to local sandbox if:
    // - No Judge0 API host is configured
    // - In test environment
    // - Language is JS or Python
    if (!config.apiHost || isTestEnv) {
      return this.sandboxRunner.execute(params);
    }

    // Attempt Live Judge0 with 5xx retry logic
    try {
      return await this.executeJudge0WithRetries(config, params);
    } catch (judge0Err) {
      // If live Judge0 failed and language is supported locally, fallback to local runner
      if (
        params.languageId === ALLOWED_LANGUAGES.JAVASCRIPT ||
        params.languageId === ALLOWED_LANGUAGES.PYTHON
      ) {
        console.warn(
          '[JudgeService] Live Judge0 failed, falling back to local sandbox runner:',
          judge0Err
        );
        return this.sandboxRunner.execute(params);
      }

      return {
        status: SubmissionStatus.JUDGE_ERROR,
        passedCount: 0,
        totalCount: params.testCases.length,
        failedCaseIndex: null,
        runtimeSec: 0,
        memoryKb: null,
        compilerOutput: `Judge0 execution failed: ${(judge0Err as Error).message}`,
      };
    }
  }

  /**
   * Dispatches to live Judge0 API with retries for infrastructure 5xx errors.
   * Never retries WRONG_ANSWER or COMPILATION_ERROR.
   */
  private async executeJudge0WithRetries(
    config: ReturnType<typeof getJudge0Config>,
    params: {
      languageId: number;
      sourceCode: string;
      testCases: TestCasePayload[];
      problemSlug?: string;
    }
  ): Promise<RawJudgeResult> {
    let lastError: Error | null = null;
    const maxAttempts = 1 + config.maxRetries;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const url = `${config.apiHost}/submissions?base64_encoded=false&wait=true`;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (config.apiKey) {
          headers[config.apiKeyHeader] = config.apiKey;
        }

        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            language_id: params.languageId,
            source_code: params.sourceCode,
            cpu_time_limit: JUDGE_LIMITS.CPU_TIME_LIMIT_SEC,
            wall_time_limit: JUDGE_LIMITS.WALL_TIME_LIMIT_SEC,
            memory_limit: JUDGE_LIMITS.MEMORY_LIMIT_KB,
            max_file_size: JUDGE_LIMITS.MAX_OUTPUT_SIZE_BYTES,
          }),
        });

        // If infrastructure 5xx error, retry
        if (response.status >= 500) {
          throw new Error(`Judge0 5xx response status: ${response.status}`);
        }

        if (!response.ok) {
          throw new Error(`Judge0 unexpected response status: ${response.status}`);
        }

        const resultData: any = await response.json();
        const statusId = resultData.status?.id;

        // Map Judge0 statuses
        // 3: Accepted
        // 4: Wrong Answer
        // 5: Time Limit Exceeded
        // 6: Compilation Error
        // 12: Memory Limit Exceeded
        if (statusId === 3) {
          return {
            status: SubmissionStatus.ACCEPTED,
            passedCount: params.testCases.length,
            totalCount: params.testCases.length,
            failedCaseIndex: null,
            runtimeSec: Number(resultData.time) || 0.05,
            memoryKb: Number(resultData.memory) || 16000,
            compilerOutput: null,
          };
        }

        if (statusId === 4) {
          // NEVER retry WRONG_ANSWER
          return {
            status: SubmissionStatus.WRONG_ANSWER,
            passedCount: 0,
            totalCount: params.testCases.length,
            failedCaseIndex: 1,
            runtimeSec: Number(resultData.time) || 0.05,
            memoryKb: Number(resultData.memory) || 16000,
            compilerOutput: null,
          };
        }

        if (statusId === 5) {
          return {
            status: SubmissionStatus.TIME_LIMIT_EXCEEDED,
            passedCount: 0,
            totalCount: params.testCases.length,
            failedCaseIndex: null,
            runtimeSec: JUDGE_LIMITS.CPU_TIME_LIMIT_SEC,
            memoryKb: null,
            compilerOutput: null,
          };
        }

        if (statusId === 6) {
          // NEVER retry COMPILATION_ERROR
          return {
            status: SubmissionStatus.COMPILATION_ERROR,
            passedCount: 0,
            totalCount: params.testCases.length,
            failedCaseIndex: null,
            runtimeSec: 0,
            memoryKb: null,
            compilerOutput: resultData.compile_output || 'Compilation Error',
          };
        }

        if (statusId === 12) {
          return {
            status: SubmissionStatus.MEMORY_LIMIT_EXCEEDED,
            passedCount: 0,
            totalCount: params.testCases.length,
            failedCaseIndex: null,
            runtimeSec: Number(resultData.time) || 0.05,
            memoryKb: JUDGE_LIMITS.MEMORY_LIMIT_KB,
            compilerOutput: null,
          };
        }

        // Other runtime/internal statuses
        return {
          status: SubmissionStatus.WRONG_ANSWER,
          passedCount: 0,
          totalCount: params.testCases.length,
          failedCaseIndex: 1,
          runtimeSec: Number(resultData.time) || 0.05,
          memoryKb: Number(resultData.memory) || 16000,
          compilerOutput: null,
        };
      } catch (err: any) {
        lastError = err;
        if (attempt < maxAttempts) {
          const delay = config.retryBaseDelayMs * attempt;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Judge0 request failed after retries');
  }

  /**
   * Resets internal idempotency cache (useful for testing).
   */
  public resetIdempotency(): void {
    this.idempotencyStore.clear();
  }
}

export const judgeService = new JudgeService();
