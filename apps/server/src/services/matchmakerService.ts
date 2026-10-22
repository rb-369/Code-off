// ==========================================
// Code Off - Matchmaker Service & Queue Worker
// ==========================================

import { GameMode } from '@code-off/shared';
import { ProblemSeedData } from '@code-off/db';

export interface QueuePlayer {
  userId: string;
  username: string;
  socketId: string;
  mmr: number;
  trophies: number;
  mode: GameMode;
  isRanked: boolean;
  queuedAt: number; // epoch ms
  preferredProblem?: ProblemSeedData;
}

export interface QueueStatus {
  userId: string;
  waitSec: number;
  currentMmrRadius: number;
  currentTrophyRadius: number | null;
  mode: GameMode;
  isRanked: boolean;
}

export interface PrivateRoom {
  roomCode: string;
  host: QueuePlayer;
  guest?: QueuePlayer;
  mode: GameMode;
  createdAt: number;
}

export class MatchmakerService {
  private queue: Map<string, QueuePlayer> = new Map();
  private privateRooms: Map<string, PrivateRoom> = new Map();

  /**
   * Generates a 6-character uppercase alphanumeric room code (e.g. 'A7K9X2').
   */
  public generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // omit ambiguous 0, O, 1, I
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (this.privateRooms.has(code));
    return code;
  }

  /**
   * Adds a player to the matchmaking queue.
   */
  public enqueue(player: QueuePlayer): QueuePlayer {
    const entry: QueuePlayer = {
      ...player,
      queuedAt: player.queuedAt || Date.now(),
    };
    this.queue.set(player.userId, entry);
    return entry;
  }

  /**
   * Removes a player from the matchmaking queue.
   */
  public dequeue(userId: string): boolean {
    return this.queue.delete(userId);
  }

  /**
   * Removes a player from the matchmaking queue by their socket ID.
   */
  public dequeueBySocketId(socketId: string): boolean {
    for (const [userId, entry] of this.queue.entries()) {
      if (entry.socketId === socketId) {
        return this.queue.delete(userId);
      }
    }
    return false;
  }

  /**
   * Retrieves a player's entry from the queue.
   */
  public getQueueEntry(userId: string): QueuePlayer | undefined {
    return this.queue.get(userId);
  }

  /**
   * Returns current count of queued players.
   */
  public getQueueSize(): number {
    return this.queue.size;
  }

  /**
   * Computes the current search radius and wait time for a player (PRD 5.2).
   * - t = 0s: MMR ± 50, Trophies ± 150
   * - t = 10s: MMR ± 120
   * - t = 25s: MMR ± 250
   * - t = 45s: Match with closest available opponent
   */
  public getQueueStatus(userId: string, now = Date.now()): QueueStatus | null {
    const entry = this.queue.get(userId);
    if (!entry) return null;

    const waitSec = Math.max(0, (now - entry.queuedAt) / 1000);
    let mmrRadius = 50;
    let trophyRadius: number | null = 150;

    if (waitSec >= 45) {
      mmrRadius = Infinity;
      trophyRadius = null;
    } else if (waitSec >= 25) {
      mmrRadius = 250;
      trophyRadius = null;
    } else if (waitSec >= 10) {
      mmrRadius = 120;
      trophyRadius = null;
    }

    return {
      userId,
      waitSec,
      currentMmrRadius: mmrRadius,
      currentTrophyRadius: trophyRadius,
      mode: entry.mode,
      isRanked: entry.isRanked,
    };
  }

  /**
   * Evaluates if two queued players can be matched based on their queue durations (PRD 5.2).
   */
  public isMatchCompatible(a: QueuePlayer, b: QueuePlayer, now = Date.now()): boolean {
    if (a.userId === b.userId) return false;
    if (a.mode !== b.mode || a.isRanked !== b.isRanked) return false;

    const waitA = (now - a.queuedAt) / 1000;
    const waitB = (now - b.queuedAt) / 1000;
    const maxWait = Math.max(waitA, waitB);

    // t >= 45s: Pair with closest available opponent regardless of MMR
    if (maxWait >= 45) {
      return true;
    }

    const mmrDiff = Math.abs(a.mmr - b.mmr);
    const trophyDiff = Math.abs(a.trophies - b.trophies);

    if (maxWait >= 25) {
      return mmrDiff <= 250;
    }
    if (maxWait >= 10) {
      return mmrDiff <= 120;
    }
    return mmrDiff <= 50 && trophyDiff <= 150;
  }

  /**
   * Scans the queue and pairs compatible players into matches.
   * Matches are dequeued upon pairing.
   */
  public findMatches(now = Date.now()): Array<[QueuePlayer, QueuePlayer]> {
    const entries = Array.from(this.queue.values()).sort(
      (a, b) => a.queuedAt - b.queuedAt // FIFO priority
    );

    const paired = new Set<string>();
    const matches: Array<[QueuePlayer, QueuePlayer]> = [];

    for (let i = 0; i < entries.length; i++) {
      const playerA = entries[i];
      if (paired.has(playerA.userId)) continue;

      let bestOpponent: QueuePlayer | null = null;
      let minMmrDiff = Infinity;

      for (let j = i + 1; j < entries.length; j++) {
        const playerB = entries[j];
        if (paired.has(playerB.userId)) continue;

        if (this.isMatchCompatible(playerA, playerB, now)) {
          const diff = Math.abs(playerA.mmr - playerB.mmr);
          if (diff < minMmrDiff) {
            minMmrDiff = diff;
            bestOpponent = playerB;
          }
        }
      }

      if (bestOpponent) {
        paired.add(playerA.userId);
        paired.add(bestOpponent.userId);
        this.dequeue(playerA.userId);
        this.dequeue(bestOpponent.userId);
        matches.push([playerA, bestOpponent]);
      }
    }

    return matches;
  }

  // ------------------------------------------
  // Private Room Code System (6-character lobby)
  // ------------------------------------------

  /**
   * Creates a private friendly lobby with a unique 6-character room code.
   */
  public createPrivateRoom(host: QueuePlayer, mode = GameMode.CLASSIC_DUEL): { roomCode: string } {
    const roomCode = this.generateRoomCode();
    const privateRoom: PrivateRoom = {
      roomCode,
      host: { ...host, isRanked: false },
      mode,
      createdAt: Date.now(),
    };
    this.privateRooms.set(roomCode, privateRoom);
    return { roomCode };
  }

  /**
   * Joins an existing private friendly lobby by room code.
   */
  public joinPrivateRoom(
    roomCode: string,
    guest: QueuePlayer
  ): { success: true; room: PrivateRoom } | { success: false; error: string } {
    const codeUpper = roomCode.trim().toUpperCase();
    const room = this.privateRooms.get(codeUpper);

    if (!room) {
      return { success: false, error: 'Private room not found or code expired' };
    }

    if (room.host.userId === guest.userId) {
      return { success: false, error: 'Cannot join your own private room as opponent' };
    }

    if (room.guest) {
      return { success: false, error: 'Private room is already full' };
    }

    room.guest = { ...guest, isRanked: false };
    // Remove from map once filled
    this.privateRooms.delete(codeUpper);

    return { success: true, room };
  }

  /**
   * Removes a private room if host leaves or cancels.
   */
  public leavePrivateRoom(roomCode: string, userId: string): boolean {
    const codeUpper = roomCode.trim().toUpperCase();
    const room = this.privateRooms.get(codeUpper);
    if (room && room.host.userId === userId) {
      return this.privateRooms.delete(codeUpper);
    }
    return false;
  }

  public getPrivateRoom(roomCode: string): PrivateRoom | undefined {
    return this.privateRooms.get(roomCode.trim().toUpperCase());
  }

  /**
   * Clears all matchmaking state (useful for tests).
   */
  public clear(): void {
    this.queue.clear();
    this.privateRooms.clear();
  }
}

export const matchmakerService = new MatchmakerService();
