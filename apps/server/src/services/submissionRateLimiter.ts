// ==========================================
// Code Off - Submission Quota & Rate Limiter
// ==========================================

import {
  CONFIG_SUBMISSION_COOLDOWN_SEC,
  CONFIG_MAX_SUBMISSIONS_PER_MATCH,
} from '@code-off/shared';

export type RateLimitErrorCode =
  | 'CONCURRENT_SUBMISSION'
  | 'COOLDOWN_ACTIVE'
  | 'MAX_SUBMISSIONS_EXCEEDED';

export class RateLimitError extends Error {
  code: RateLimitErrorCode;
  retryAfterSec?: number;

  constructor(code: RateLimitErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.name = 'RateLimitError';
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

interface MatchUserState {
  inFlight: boolean;
  submissionCount: number;
}

export class SubmissionRateLimiter {
  private matchUserMap = new Map<string, MatchUserState>();
  private userLastSubmitTime = new Map<string, number>();

  private cooldownMs: number;
  private maxSubmissions: number;

  constructor(
    cooldownSec = CONFIG_SUBMISSION_COOLDOWN_SEC,
    maxSubmissions = CONFIG_MAX_SUBMISSIONS_PER_MATCH
  ) {
    this.cooldownMs = cooldownSec * 1000;
    this.maxSubmissions = maxSubmissions;
  }

  private getKey(matchId: string, userId: string): string {
    return `${matchId}:${userId}`;
  }

  /**
   * Attempts to acquire an execution slot for the user in the match.
   * Enforces:
   * 1. Max 1 in-flight submission per user per match
   * 2. Max 15 submissions per player per match
   * 3. 5-second cooldown between successive submissions per user
   * Throws RateLimitError if any check fails.
   */
  public acquire(matchId: string, userId: string): void {
    const key = this.getKey(matchId, userId);
    const state = this.matchUserMap.get(key) || {
      inFlight: false,
      submissionCount: 0,
    };

    // 1. Concurrent submission check
    if (state.inFlight) {
      throw new RateLimitError(
        'CONCURRENT_SUBMISSION',
        'A submission is already being evaluated. Please wait for the current result.'
      );
    }

    // 2. Max submissions per match check
    if (state.submissionCount >= this.maxSubmissions) {
      throw new RateLimitError(
        'MAX_SUBMISSIONS_EXCEEDED',
        `Maximum submission limit of ${this.maxSubmissions} reached for this match.`
      );
    }

    // 3. Cooldown check
    const now = Date.now();
    const lastTime = this.userLastSubmitTime.get(userId) || 0;
    const elapsed = now - lastTime;
    if (lastTime > 0 && elapsed < this.cooldownMs) {
      const remainingMs = this.cooldownMs - elapsed;
      const retryAfterSec = Math.ceil(remainingMs / 1000);
      throw new RateLimitError(
        'COOLDOWN_ACTIVE',
        `Submission cooldown active. Please wait ${retryAfterSec}s before submitting again.`,
        retryAfterSec
      );
    }

    // Acquire lock and record submission
    state.inFlight = true;
    state.submissionCount += 1;
    this.matchUserMap.set(key, state);
    this.userLastSubmitTime.set(userId, now);
  }

  /**
   * Releases in-flight lock for the user in the match upon evaluation completion.
   */
  public release(matchId: string, userId: string): void {
    const key = this.getKey(matchId, userId);
    const state = this.matchUserMap.get(key);
    if (state) {
      state.inFlight = false;
      this.matchUserMap.set(key, state);
    }
  }

  /**
   * Returns whether a submission is currently in-flight.
   */
  public getInFlight(matchId: string, userId: string): boolean {
    const key = this.getKey(matchId, userId);
    return this.matchUserMap.get(key)?.inFlight || false;
  }

  /**
   * Returns current count of submissions made by user in this match.
   */
  public getSubmissionCount(matchId: string, userId: string): number {
    const key = this.getKey(matchId, userId);
    return this.matchUserMap.get(key)?.submissionCount || 0;
  }

  /**
   * Returns remaining submissions allowed for this match.
   */
  public getRemainingSubmissions(matchId: string, userId: string): number {
    return Math.max(0, this.maxSubmissions - this.getSubmissionCount(matchId, userId));
  }

  /**
   * Returns remaining cooldown in milliseconds (0 if cooldown has expired).
   */
  public getCooldownRemainingMs(userId: string): number {
    const lastTime = this.userLastSubmitTime.get(userId) || 0;
    const elapsed = Date.now() - lastTime;
    return Math.max(0, this.cooldownMs - elapsed);
  }

  /**
   * Resets rate limiter state (useful for test isolation or match teardown).
   */
  public reset(matchId?: string, userId?: string): void {
    if (matchId && userId) {
      const key = this.getKey(matchId, userId);
      this.matchUserMap.delete(key);
      this.userLastSubmitTime.delete(userId);
    } else {
      this.matchUserMap.clear();
      this.userLastSubmitTime.clear();
    }
  }
}

export const rateLimiter = new SubmissionRateLimiter();
