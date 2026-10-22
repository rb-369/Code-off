// ==========================================
// Code Off - Local Deterministic Sandbox Runner
// ==========================================

import { spawn } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vm from 'vm';
import { v4 as uuidv4 } from 'uuid';
import { SubmissionStatus } from '@code-off/shared';
import { ALLOWED_LANGUAGES, JUDGE_LIMITS } from '../config/judgeConfig';
import {
  buildJsHarness,
  buildPythonHarness,
  parseJudgeOutput,
  sanitizeCompilerOutput,
} from './harnessGenerator';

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
  submissionNonce?: string;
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
    const { languageId, sourceCode, testCases, problemSlug, timeoutMs, submissionNonce } = options;
    const effectiveTimeoutMs = timeoutMs || JUDGE_LIMITS.CPU_TIME_LIMIT_SEC * 1000;
    const effectiveNonce = submissionNonce || crypto.randomUUID().replace(/-/g, '');

    if (languageId === ALLOWED_LANGUAGES.JAVASCRIPT) {
      return this.executeJavaScript(sourceCode, testCases, problemSlug, effectiveTimeoutMs, effectiveNonce);
    } else if (languageId === ALLOWED_LANGUAGES.PYTHON) {
      return this.executePython(sourceCode, testCases, problemSlug, effectiveTimeoutMs, effectiveNonce);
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
    timeoutMs = 2000,
    submissionNonce?: string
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

    // 2. Generate injected test harness with scope isolation
    const harnessCode = buildJsHarness(sourceCode, testCases, problemSlug, submissionNonce);
    const tempFile = path.join(this.tempDir, `run-${uuidv4()}.cjs`);

    try {
      await fs.promises.writeFile(tempFile, harnessCode, 'utf8');

      const result = await this.runProcess(
        'node',
        ['--max-old-space-size=256', tempFile],
        timeoutMs,
        testCases.length,
        submissionNonce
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
    timeoutMs = 2000,
    submissionNonce?: string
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

    // 2. Generate injected test harness with namespace isolation
    const harnessCode = buildPythonHarness(sourceCode, testCases, problemSlug, submissionNonce);
    const tempFile = path.join(this.tempDir, `run-${uuidv4()}.py`);

    try {
      await fs.promises.writeFile(tempFile, harnessCode, 'utf8');

      const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
      const result = await this.runProcess(
        pyCmd,
        [tempFile],
        timeoutMs,
        testCases.length,
        submissionNonce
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
    totalCasesCount: number,
    submissionNonce?: string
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
        const parsed = parseJudgeOutput(stdout, submissionNonce);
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
   * Sanitizes compiler output by removing internal filesystem paths using dynamic tempDir replacement.
   */
  public sanitizeCompilerOutput(output: string): string {
    return sanitizeCompilerOutput(output, this.tempDir);
  }
}

export const localSandboxRunner = new LocalSandboxRunner();
