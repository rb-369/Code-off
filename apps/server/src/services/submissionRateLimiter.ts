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
  lastUpdated: number;
}

export class SubmissionRateLimiter {
  private matchUserMap = new Map<string, MatchUserState>();
  private userLastSubmitTime = new Map<string, number>();

  private cooldownMs: number;
  private maxSubmissions: number;
  private maxEntries: number;
  private entryTtlMs: number;
  private lastPruneTime: number;

  constructor(
    cooldownSec = CONFIG_SUBMISSION_COOLDOWN_SEC,
    maxSubmissions = CONFIG_MAX_SUBMISSIONS_PER_MATCH,
    maxEntries = 5000,
    entryTtlMs = 2 * 60 * 60 * 1000 // 2 hours
  ) {
    this.cooldownMs = cooldownSec * 1000;
    this.maxSubmissions = maxSubmissions;
    this.maxEntries = maxEntries;
    this.entryTtlMs = entryTtlMs;
    this.lastPruneTime = Date.now();
  }

  private getKey(matchId: string, userId: string): string {
    return `${matchId}:${userId}`;
  }

  /**
   * Prunes stale entries from internal maps to ensure memory usage remains bounded.
   */
  public prune(force = false): void {
    const now = Date.now();
    if (!force && now - this.lastPruneTime < 30000 && this.matchUserMap.size < this.maxEntries) {
      return;
    }
    this.lastPruneTime = now;

    // 1. Evict entries older than TTL if not currently in flight
    for (const [key, state] of this.matchUserMap.entries()) {
      if (!state.inFlight && now - state.lastUpdated > this.entryTtlMs) {
        this.matchUserMap.delete(key);
      }
    }

    // 2. If size still exceeds maxEntries, evict oldest entries FIFO
    if (this.matchUserMap.size >= this.maxEntries) {
      const keysToDelete = this.matchUserMap.size - Math.floor(this.maxEntries * 0.8);
      let count = 0;
      for (const [key, state] of this.matchUserMap.entries()) {
        if (!state.inFlight) {
          this.matchUserMap.delete(key);
          count++;
          if (count >= keysToDelete) break;
        }
      }
    }

    // 3. Prune userLastSubmitTime entries older than entryTtlMs
    for (const [userId, lastTime] of this.userLastSubmitTime.entries()) {
      if (now - lastTime > this.entryTtlMs) {
        this.userLastSubmitTime.delete(userId);
      }
    }
  }

  /**
   * Validates that a submission is allowed (no active cooldown, quota remaining, not in-flight)
   * without acquiring the slot or mutating the state.
   */
  public checkSubmissionAllowed(userId: string, matchId: string): void {
    const key = this.getKey(matchId, userId);
    const now = Date.now();
    const state = this.matchUserMap.get(key);

    if (state?.inFlight) {
      throw new RateLimitError(
        'CONCURRENT_SUBMISSION',
        'A submission is already currently in progress'
      );
    }

    if (state && state.submissionCount >= this.maxSubmissions) {
      throw new RateLimitError(
        'MAX_SUBMISSIONS_EXCEEDED',
        `Maximum submission limit of ${this.maxSubmissions} reached for this match.`
      );
    }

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
    this.prune();

    const key = this.getKey(matchId, userId);
    const now = Date.now();
    const state = this.matchUserMap.get(key) || {
      inFlight: false,
      submissionCount: 0,
      lastUpdated: now,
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
    state.lastUpdated = now;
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
      state.lastUpdated = Date.now();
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
export const submissionRateLimiter = rateLimiter;
