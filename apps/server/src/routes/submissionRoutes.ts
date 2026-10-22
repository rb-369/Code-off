// ==========================================
// Code Off - Submission Routes
// ==========================================

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma, SEED_PROBLEMS } from '@code-off/db';
import { UnsupportedLanguageError } from '../config/judgeConfig';
import { RateLimitError } from '../services/submissionRateLimiter';
import { judgeService } from '../services/judgeService';

export const submissionRequestSchema = z.object({
  matchId: z.string().min(1, 'matchId is required'),
  userId: z.string().optional(),
  languageId: z.number().int({ message: 'languageId must be an integer' }),
  sourceCode: z.string().min(1, 'sourceCode cannot be empty'),
  idempotencyKey: z.string().min(1, 'idempotencyKey is required'),
  problem: z
    .object({
      id: z.string().optional(),
      slug: z.string(),
      title: z.string().optional(),
      difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
      description: z.string().optional(),
      timeLimitSec: z.number().optional(),
      memoryLimitMb: z.number().optional(),
      starterPython: z.string().optional(),
      starterJs: z.string().optional(),
      starterCpp: z.string().optional(),
      starterJava: z.string().optional(),
      sampleCases: z.array(z.any()).optional(),
      hiddenCases: z.array(z.any()).optional(),
    })
    .passthrough()
    .optional(),
});

export const submissionRouter = Router();

submissionRouter.post('/submissions', async (req: Request, res: Response) => {
  // 1. Zod payload validation
  const parseResult = submissionRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Invalid submission payload',
      issues: parseResult.error.issues,
    });
  }

  const { matchId, languageId, sourceCode, idempotencyKey } = parseResult.data;
  const userId =
    parseResult.data.userId ||
    (req.headers['x-user-id'] as string) ||
    'player-1';

  try {
    // 2. Resolve problem
    let problem: any = parseResult.data.problem;

    if (!problem && process.env.DATABASE_URL) {
      // Try database lookup first
      try {
        const match = await (prisma as any).match.findUnique({
          where: { id: matchId },
          include: { problem: true },
        });
        if (match?.problem) {
          problem = match.problem;
        }
      } catch {
        // Database not accessible in detached offline mode
      }
    }

    // Fallback: check SEED_PROBLEMS
    if (!problem) {
      const seedMatch = SEED_PROBLEMS.find((p) => p.slug === matchId);
      problem = seedMatch || SEED_PROBLEMS[0]; // defaults to two-sum
    }

    // 3. Evaluate submission through JudgeService
    const result = await judgeService.evaluateSubmission({
      matchId,
      userId,
      languageId,
      sourceCode,
      problem,
      idempotencyKey,
    });

    return res.status(200).json(result);
  } catch (err: any) {
    if (err instanceof UnsupportedLanguageError) {
      return res.status(400).json({
        error: 'UNSUPPORTED_LANGUAGE',
        message: err.message,
        languageId: err.languageId,
      });
    }

    if (err instanceof RateLimitError) {
      return res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        code: err.code,
        message: err.message,
        retryAfterSec: err.retryAfterSec,
      });
    }

    console.error('[SubmissionRoute] Unexpected error during evaluation:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: err?.message || 'Internal evaluation error',
    });
  }
});

export default submissionRouter;
