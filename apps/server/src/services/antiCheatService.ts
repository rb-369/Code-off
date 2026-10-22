// ==========================================
// Code Off - Anti-Cheat 3-Strike Ledger & Telemetry
// ==========================================

import { CONFIG_MAX_STRIKES } from '@code-off/shared';

export type AntiCheatActionType = 'NONE' | 'WARNING' | 'FREEZE_5S' | 'FORFEIT';

export interface AntiCheatActionResult {
  strikeCount: number;
  action: AntiCheatActionType;
  message: string;
  debounced: boolean;
  isForfeit: boolean;
}

export interface TelemetryRecord {
  id: string;
  matchId: string;
  userId: string;
  eventType: string;
  details?: Record<string, any>;
  timestamp: number;
}

export class AntiCheatService {
  // matchId -> userId -> strike count
  private strikes: Map<string, Map<string, number>> = new Map();
  // matchId -> userId -> last paste timestamp ms (for 5s debouncing)
  private lastPasteTimestamp: Map<string, Map<string, number>> = new Map();
  // matchId -> list of telemetry events
  private telemetryLogs: Map<string, TelemetryRecord[]> = new Map();

  private pasteDebounceMs = 5000; // 5 seconds debounce per PRD Section 7.1

  public setPasteDebounceMs(ms: number): void {
    this.pasteDebounceMs = ms;
  }

  public getPasteDebounceMs(): number {
    return this.pasteDebounceMs;
  }

  /**
   * Retrieves strike count for a given user in a match.
   */
  public getStrikes(matchId: string, userId: string): number {
    return this.strikes.get(matchId)?.get(userId) ?? 0;
  }

  /**
   * Retrieves all telemetry events for a match.
   */
  public getTelemetry(matchId: string): TelemetryRecord[] {
    return this.telemetryLogs.get(matchId) ?? [];
  }

  /**
   * Records a client telemetry event and evaluates server-authoritative anti-cheat actions.
   *
   * Rules:
   * 1. WINDOW_BLUR / Focus loss: Logged as telemetry only. NEVER results in a strike.
   * 2. EXTERNAL_PASTE_ATTEMPT: Debounced to at most 1 event per 5 seconds.
   *    - Strike 1: Warning notification.
   *    - Strike 2: Warning + 5-second editor input freeze.
   *    - Strike 3: Technical match forfeit defeat.
   */
  public recordTelemetry(
    matchId: string,
    userId: string,
    eventType: string,
    details?: Record<string, any>,
    now = Date.now()
  ): AntiCheatActionResult {
    // 1. Log event
    if (!this.telemetryLogs.has(matchId)) {
      this.telemetryLogs.set(matchId, []);
    }
    this.telemetryLogs.get(matchId)!.push({
      id: `${matchId}-${userId}-${now}-${Math.random().toString(36).substring(2, 7)}`,
      matchId,
      userId,
      eventType,
      details,
      timestamp: now,
    });

    const currentStrikes = this.getStrikes(matchId, userId);

    // 2. Rule: Window Blur / Tab Switch is non-punitive (PRD Section 7.1)
    if (eventType === 'WINDOW_BLUR' || eventType === 'VISIBILITY_HIDDEN') {
      return {
        strikeCount: currentStrikes,
        action: 'NONE',
        message: 'Window blur focus telemetry recorded. No strike issued.',
        debounced: false,
        isForfeit: false,
      };
    }

    // 3. Rule: External Clipboard Paste
    if (eventType === 'EXTERNAL_PASTE_ATTEMPT') {
      if (!this.lastPasteTimestamp.has(matchId)) {
        this.lastPasteTimestamp.set(matchId, new Map());
      }
      const userLastPaste = this.lastPasteTimestamp.get(matchId)!.get(userId) ?? 0;

      // Debounce check: within 5000ms, ignore duplicate pastes
      if (now - userLastPaste < this.pasteDebounceMs) {
        return {
          strikeCount: currentStrikes,
          action: 'NONE',
          message: 'External paste attempt debounced (< 5s since prior attempt).',
          debounced: true,
          isForfeit: false,
        };
      }

      // Record new paste timestamp
      this.lastPasteTimestamp.get(matchId)!.set(userId, now);

      // Increment strikes
      if (!this.strikes.has(matchId)) {
        this.strikes.set(matchId, new Map());
      }
      const newStrikes = currentStrikes + 1;
      this.strikes.get(matchId)!.set(userId, newStrikes);

      if (newStrikes === 1) {
        return {
          strikeCount: 1,
          action: 'WARNING',
          message: 'Anti-cheat Warning: External paste detected. Strike 1 of 3.',
          debounced: false,
          isForfeit: false,
        };
      }

      if (newStrikes === 2) {
        return {
          strikeCount: 2,
          action: 'FREEZE_5S',
          message: 'Anti-cheat Violation: External paste detected. Strike 2 of 3. Editor frozen for 5 seconds.',
          debounced: false,
          isForfeit: false,
        };
      }

      // Strike >= 3: Technical match forfeit defeat
      return {
        strikeCount: newStrikes,
        action: 'FORFEIT',
        message: `Anti-cheat Disqualification: 3rd strike issued for external pasting. Technical forfeit match defeat.`,
        debounced: false,
        isForfeit: true,
      };
    }

    // Default for arbitrary telemetry (typing burst, reconnect, etc.)
    return {
      strikeCount: currentStrikes,
      action: 'NONE',
      message: `Telemetry '${eventType}' acknowledged.`,
      debounced: false,
      isForfeit: false,
    };
  }

  /**
   * Resets anti-cheat state for a match (on completion or test reset).
   */
  public resetMatch(matchId: string): void {
    this.strikes.delete(matchId);
    this.lastPasteTimestamp.delete(matchId);
    this.telemetryLogs.delete(matchId);
  }

  public clear(): void {
    this.strikes.clear();
    this.lastPasteTimestamp.clear();
    this.telemetryLogs.clear();
    this.pasteDebounceMs = 5000;
  }
}

export const antiCheatService = new AntiCheatService();
