// ==========================================
// Code Off - Submission Routes
// ==========================================

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma, SEED_PROBLEMS } from '@code-off/db';
import { UnsupportedLanguageError } from '../config/judgeConfig';
import { RateLimitError } from '../services/submissionRateLimiter';
import { judgeService } from '../services/judgeService';

// Strictly accept only matchId, languageId, sourceCode, idempotencyKey, and optional userId
// Untrusted clients must NEVER send problem or hiddenCases
export const submissionRequestSchema = z
  .object({
    matchId: z.string().min(1, 'matchId is required'),
    userId: z.string().optional(),
    languageId: z.number().int({ message: 'languageId must be an integer' }),
    sourceCode: z.string().min(1, 'sourceCode cannot be empty'),
    idempotencyKey: z.string().min(1, 'idempotencyKey is required'),
  })
  .strict();

export const submissionRouter = Router();

submissionRouter.post('/submissions', async (req: Request, res: Response) => {
  // 1. Strict Zod payload validation (rejects any client-supplied problem or extra fields)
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
    // 2. Authoritatively resolve problem on the server
    let problem: any = null;

    if (process.env.DATABASE_URL && process.env.NODE_ENV !== 'test') {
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

    // Direct match slug lookup
    if (!problem) {
      const seedMatch = SEED_PROBLEMS.find((p) => p.slug === matchId);
      if (seedMatch) {
        problem = seedMatch;
      }
    }

    // Substring match in matchId (e.g. match-two-sum-1)
    if (!problem) {
      const contained = SEED_PROBLEMS.find((p) => matchId.includes(p.slug));
      if (contained) {
        problem = contained;
      }
    }

    // Final authoritative fallback: default to first seed problem (two-sum)
    if (!problem) {
      problem = SEED_PROBLEMS[0];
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
