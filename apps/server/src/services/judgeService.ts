// ==========================================
// Code Off - Judge Execution Service
// ==========================================

import * as crypto from 'crypto';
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
import {
  buildHarness,
  parseJudgeOutput,
  sanitizeCompilerOutput,
} from './harnessGenerator';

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

interface CachedIdempotencyItem {
  result: SubmissionResult;
  timestamp: number;
}

export class JudgeService implements JudgeExecutionService {
  private sandboxRunner: LocalSandboxRunner;
  private idempotencyStore = new Map<string, CachedIdempotencyItem>();
  private readonly maxIdempotencyEntries = 2000;
  private readonly idempotencyTtlMs = 60 * 60 * 1000; // 1 hour

  constructor(sandboxRunner = localSandboxRunner) {
    this.sandboxRunner = sandboxRunner;
  }

  private getIdempotencyKey(matchId: string, userId: string, key: string): string {
    return `${matchId}:${userId}:${key}`;
  }

  /**
   * Prunes expired or excess idempotency entries to prevent memory leaks.
   */
  private pruneIdempotency(): void {
    const now = Date.now();
    for (const [key, item] of this.idempotencyStore.entries()) {
      if (now - item.timestamp > this.idempotencyTtlMs) {
        this.idempotencyStore.delete(key);
      }
    }

    if (this.idempotencyStore.size >= this.maxIdempotencyEntries) {
      const keysToDelete = this.idempotencyStore.size - Math.floor(this.maxIdempotencyEntries * 0.8);
      let count = 0;
      for (const key of this.idempotencyStore.keys()) {
        this.idempotencyStore.delete(key);
        count++;
        if (count >= keysToDelete) break;
      }
    }
  }

  /**
   * Main entrypoint for evaluating code submissions.
   * Enforces:
   * 1. Idempotency check with TTL eviction.
   * 2. Strict language allowlist check.
   * 3. Rate limiting (concurrency lock, cooldown, max submissions).
   * 4. Test case injection (sample + hidden cases).
   * 5. Live Judge0 dispatch with test harness injection & delimited stdout parsing.
   * 6. Strict confidentiality guarantee (no hidden test leakage in output).
   */
  public async evaluateSubmission(payload: EvaluateSubmissionPayload): Promise<SubmissionResult> {
    const { matchId, userId, languageId, sourceCode, problem, idempotencyKey } = payload;

    // 1. Check idempotency store first (with TTL check)
    const idempKey = this.getIdempotencyKey(matchId, userId, idempotencyKey);
    const cachedItem = this.idempotencyStore.get(idempKey);
    if (cachedItem) {
      if (Date.now() - cachedItem.timestamp < this.idempotencyTtlMs) {
        return cachedItem.result;
      } else {
        this.idempotencyStore.delete(idempKey);
      }
    }

    // 2. Validate language allowlist strictly
    validateLanguageId(languageId);

    // 3. Acquire submission rate limit lock
    rateLimiter.acquire(matchId, userId);

    try {
      // 4. Resolve test cases (sample + hidden cases)
      const allTestCases = this.resolveTestCases(problem);

      // Cryptographically random nonce per submission to prevent stdout delimiter spoofing
      const submissionNonce = crypto.randomUUID().replace(/-/g, '');

      // 5. Evaluate via Judge0 or Local Sandbox Runner
      const rawResult = await this.dispatchExecution({
        languageId,
        sourceCode,
        testCases: allTestCases,
        problemSlug: problem.slug,
        submissionNonce,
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

      // Cache result for idempotency with TTL management
      this.pruneIdempotency();
      this.idempotencyStore.set(idempKey, {
        result: submissionResult,
        timestamp: Date.now(),
      });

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
    submissionNonce: string;
  }): Promise<RawJudgeResult> {
    const config = getJudge0Config();
    const isTestEnv = process.env.NODE_ENV === 'test';
    const isProdEnv = process.env.NODE_ENV === 'production';

    // Route to local sandbox if:
    // - No Judge0 API host is configured
    // - In test environment
    if (!config.apiHost || isTestEnv) {
      if (isProdEnv) {
        return {
          status: SubmissionStatus.JUDGE_ERROR,
          passedCount: 0,
          totalCount: params.testCases.length,
          failedCaseIndex: null,
          runtimeSec: 0,
          memoryKb: null,
          compilerOutput: 'Judge infrastructure unavailable: Local sandbox execution is disabled in production environment.',
        };
      }
      return this.sandboxRunner.execute(params);
    }

    // Attempt Live Judge0 with 5xx retry logic
    try {
      return await this.executeJudge0WithRetries(config, params);
    } catch (judge0Err) {
      // In production, do NOT fall back to local host child processes!
      if (isProdEnv) {
        return {
          status: SubmissionStatus.JUDGE_ERROR,
          passedCount: 0,
          totalCount: params.testCases.length,
          failedCaseIndex: null,
          runtimeSec: 0,
          memoryKb: null,
          compilerOutput: `Judge infrastructure outage: ${(judge0Err as Error).message}`,
        };
      }

      // If live Judge0 failed and language is supported locally, fallback to local runner (non-production only)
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
   * Generates a wrapped executable script (harness) including test cases and delimited JSON output.
   * Never retries WRONG_ANSWER or COMPILATION_ERROR.
   */
  public async executeJudge0WithRetries(
    config: ReturnType<typeof getJudge0Config>,
    params: {
      languageId: number;
      sourceCode: string;
      testCases: TestCasePayload[];
      problemSlug?: string;
      submissionNonce: string;
    }
  ): Promise<RawJudgeResult> {
    let lastError: Error | null = null;
    const maxAttempts = 1 + config.maxRetries;

    // Generate wrapped executable script (harness) containing test cases and delimited output
    const harnessCode = buildHarness(
      params.languageId,
      params.sourceCode,
      params.testCases,
      params.problemSlug,
      params.submissionNonce
    );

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
            source_code: harnessCode, // NEVER send bare user code to Judge0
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

        // 1. Check Compilation Error (status 6)
        if (statusId === 6) {
          return {
            status: SubmissionStatus.COMPILATION_ERROR,
            passedCount: 0,
            totalCount: params.testCases.length,
            failedCaseIndex: null,
            runtimeSec: 0,
            memoryKb: null,
            compilerOutput: sanitizeCompilerOutput(resultData.compile_output || 'Compilation Error'),
          };
        }

        // 2. Check Time Limit Exceeded (status 5)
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

        // 3. Check Memory Limit Exceeded (status 12)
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

        // 4. Parse delimited test result JSON from Judge0's stdout
        if (resultData.stdout) {
          const parsed = parseJudgeOutput(resultData.stdout, params.submissionNonce);
          if (parsed) {
            return {
              ...parsed,
              runtimeSec: Number(resultData.time) || parsed.runtimeSec,
              memoryKb: Number(resultData.memory) || parsed.memoryKb,
            };
          }
        }

        // 5. If Judge0 status is 3 (Accepted)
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

        // 6. Default to WRONG_ANSWER for status 4 or runtime error without parsed output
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
