// ==========================================
// Code Off - Real-Time Battle Room Lifecycle Manager
// ==========================================

import { v4 as uuidv4 } from 'uuid';
import {
  GameMode,
  MatchStatus,
  ResultVerdict,
  SubmissionStatus,
  SubmissionResult,
  MatchSummary,
  ProblemData,
  SOCKET_EVENTS,
  CONFIG_DRAW_WINDOW_MS,
  CONFIG_RECONNECT_GRACE_SEC,
} from '@code-off/shared';
import { SEED_PROBLEMS, ProblemSeedData, prisma } from '@code-off/db';
import { judgeService, JudgeService } from './judgeService';
import { battleResolutionService, BattleResolutionService } from './battleResolutionService';
import { antiCheatService, AntiCheatService } from './antiCheatService';
import { rateLimiter, submissionRateLimiter, SubmissionRateLimiter } from './submissionRateLimiter';

export const EVICTION_DELAY_MS = 10 * 60 * 1000; // 10 minutes post-match grace

export interface RoomPlayer {
  userId: string;
  username: string;
  socketId: string;
  isConnected: boolean;
  trophies: number;
  mmr: number;
  passedCount: number;
  totalCount: number;
  acceptedAt?: number | null; // epoch ms when 100% passed
  submissionCount: number;
  lastActiveCode: string;
  inFlightSubmission: boolean;
  lastSubmittedAt?: number;
  forfeited?: boolean;
}

export interface BattleRoom {
  id: string;
  mode: GameMode;
  isRanked: boolean;
  status: MatchStatus;
  problem: ProblemSeedData;
  playerA: RoomPlayer;
  playerB: RoomPlayer;
  startedAt: number; // epoch ms
  deadlineAt: number; // epoch ms (authoritative server deadline)
  timeLimitSec: number;
  deadlineTimer: NodeJS.Timeout | null;
  firstAccepted: { userId: string; timestamp: number; submissionId: string } | null;
  drawTimer: NodeJS.Timeout | null;
  drawResolver: ((val: { matchEnded: boolean; summary?: MatchSummary }) => void) | null;
  judgingTimer: NodeJS.Timeout | null;
  reconnectTimers: Map<string, NodeJS.Timeout>;
  resolution: MatchSummary | null;
  isResolving: boolean;
  evictionTimer?: NodeJS.Timeout | null;
}

export interface BattleRoomManagerOptions {
  judge?: JudgeService;
  resolution?: BattleResolutionService;
  antiCheat?: AntiCheatService;
  rateLimiter?: SubmissionRateLimiter;
  drawWindowMs?: number;
  reconnectGraceSec?: number;
  judgingGraceSec?: number;
  defaultMatchDurationSec?: number;
  evictionDelayMs?: number;
  dbClient?: any;
}

export class BattleRoomManager {
  private rooms: Map<string, BattleRoom> = new Map();
  // socketId -> matchId mapping
  private socketToRoom: Map<string, string> = new Map();
  // userId -> matchId mapping
  private userToRoom: Map<string, string> = new Map();

  private judge: JudgeService;
  private resolution: BattleResolutionService;
  private antiCheat: AntiCheatService;
  private rateLimiter: SubmissionRateLimiter;

  public drawWindowMs: number;
  public reconnectGraceSec: number;
  public judgingGraceSec: number;
  public defaultMatchDurationSec: number;
  public evictionDelayMs: number;
  private dbClient?: any;

  // Optional event broadcaster callback for Socket.IO dispatching
  public onBroadcast?: (room: BattleRoom, event: string, payload: any, recipientSocketId?: string) => void;

  constructor(options: BattleRoomManagerOptions = {}) {
    this.judge = options.judge || judgeService;
    this.resolution = options.resolution || battleResolutionService;
    this.antiCheat = options.antiCheat || antiCheatService;
    this.rateLimiter = options.rateLimiter || submissionRateLimiter;
    this.drawWindowMs = options.drawWindowMs ?? CONFIG_DRAW_WINDOW_MS;
    this.reconnectGraceSec = options.reconnectGraceSec ?? CONFIG_RECONNECT_GRACE_SEC;
    this.judgingGraceSec = options.judgingGraceSec ?? 10;
    this.defaultMatchDurationSec = options.defaultMatchDurationSec ?? 900; // 15 minutes default
    this.evictionDelayMs = options.evictionDelayMs ?? EVICTION_DELAY_MS;
    this.dbClient = options.dbClient !== undefined ? options.dbClient : prisma;
  }

  /**
   * Sanitizes seed problem to public ProblemData (strictly hiding test case expectations).
   */
  public sanitizeProblem(problem: ProblemSeedData & { id?: string }): ProblemData {
    return {
      id: problem.id || problem.slug,
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty as 'EASY' | 'MEDIUM' | 'HARD',
      description: problem.description,
      timeLimitSec: problem.timeLimitSec,
      memoryLimitMb: problem.memoryLimitMb,
      starterPython: problem.starterPython,
      starterJs: problem.starterJs,
      starterCpp: problem.starterCpp,
      starterJava: problem.starterJava,
      sampleCases: problem.sampleCases,
      totalHiddenCases: problem.hiddenCases.length,
    };
  }

  /**
   * Creates and initializes a new battle room for two players.
   */
  public createRoom(
    playerAData: { userId: string; username: string; socketId: string; trophies: number; mmr: number },
    playerBData: { userId: string; username: string; socketId: string; trophies: number; mmr: number },
    options: {
      matchId?: string;
      mode?: GameMode;
      isRanked?: boolean;
      problem?: ProblemSeedData;
      timeLimitSec?: number;
    } = {}
  ): BattleRoom {
    const matchId = options.matchId || `match_${uuidv4().substring(0, 8)}`;
    const mode = options.mode || GameMode.CLASSIC_DUEL;
    const isRanked = options.isRanked !== undefined ? options.isRanked : true;
    const timeLimitSec = options.timeLimitSec || this.defaultMatchDurationSec;

    // Pick problem from options or random seed problem
    const problem = options.problem || SEED_PROBLEMS[Math.floor(Math.random() * SEED_PROBLEMS.length)];

    const now = Date.now();
    const deadlineAt = now + timeLimitSec * 1000;

    const playerA: RoomPlayer = {
      userId: playerAData.userId,
      username: playerAData.username,
      socketId: playerAData.socketId,
      isConnected: true,
      trophies: playerAData.trophies,
      mmr: playerAData.mmr,
      passedCount: 0,
      totalCount: problem.hiddenCases.length,
      submissionCount: 0,
      lastActiveCode: problem.starterJs,
      inFlightSubmission: false,
    };

    const playerB: RoomPlayer = {
      userId: playerBData.userId,
      username: playerBData.username,
      socketId: playerBData.socketId,
      isConnected: true,
      trophies: playerBData.trophies,
      mmr: playerBData.mmr,
      passedCount: 0,
      totalCount: problem.hiddenCases.length,
      submissionCount: 0,
      lastActiveCode: problem.starterJs,
      inFlightSubmission: false,
    };

    const room: BattleRoom = {
      id: matchId,
      mode,
      isRanked,
      status: MatchStatus.ACTIVE,
      problem,
      playerA,
      playerB,
      startedAt: now,
      deadlineAt,
      timeLimitSec,
      deadlineTimer: null,
      firstAccepted: null,
      drawTimer: null,
      drawResolver: null,
      judgingTimer: null,
      reconnectTimers: new Map(),
      resolution: null,
      isResolving: false,
    };

    // Schedule authoritative deadline timer
    room.deadlineTimer = setTimeout(() => {
      this.handleTimeout(room).catch((err) => {
        console.error(`[BattleRoomManager] Error handling deadline timeout for match ${room.id}:`, err);
      });
    }, timeLimitSec * 1000);

    this.rooms.set(matchId, room);
    this.socketToRoom.set(playerA.socketId, matchId);
    this.socketToRoom.set(playerB.socketId, matchId);
    this.userToRoom.set(playerA.userId, matchId);
    this.userToRoom.set(playerB.userId, matchId);

    // Persist match record asynchronously to database if client is available
    this.persistMatchRecord(room).catch(() => {});

    return room;
  }

  /**
   * Persists the Match record to the database if a dbClient or prisma is available.
   */
  public async persistMatchRecord(room: BattleRoom): Promise<void> {
    const client = this.dbClient || prisma;
    if (!client || !client.match || !client.match.create) return;
    if ((!process.env.DATABASE_URL || process.env.NODE_ENV === 'test') && client === prisma) return;

    try {
      await client.match.create({
        data: {
          id: room.id,
          playerAId: room.playerA.userId,
          playerBId: room.playerB.userId,
          problemId: (room.problem as any).id || room.problem.slug,
          mode: room.mode,
          isRanked: room.isRanked,
          status: MatchStatus.ACTIVE,
          startedAt: new Date(room.startedAt),
          deadlineAt: new Date(room.deadlineAt),
          idempotencyKey: room.id,
        },
      });
    } catch (err) {
      console.warn(`[BattleRoomManager] Failed to persist match ${room.id} to DB:`, err);
    }
  }

  public getRoom(matchId: string): BattleRoom | undefined {
    return this.rooms.get(matchId);
  }

  public getRoomBySocketId(socketId: string): BattleRoom | undefined {
    const matchId = this.socketToRoom.get(socketId);
    return matchId ? this.rooms.get(matchId) : undefined;
  }

  public getRoomByUserId(userId: string): BattleRoom | undefined {
    const matchId = this.userToRoom.get(userId);
    return matchId ? this.rooms.get(matchId) : undefined;
  }

  public getPlayer(room: BattleRoom, userId: string): RoomPlayer | undefined {
    if (room.playerA.userId === userId) return room.playerA;
    if (room.playerB.userId === userId) return room.playerB;
    return undefined;
  }

  public getOpponent(room: BattleRoom, userId: string): RoomPlayer | undefined {
    if (room.playerA.userId === userId) return room.playerB;
    if (room.playerB.userId === userId) return room.playerA;
    return undefined;
  }

  // ------------------------------------------
  // Disconnect & 60s Reconnect Grace Engine
  // ------------------------------------------

  /**
   * Handles socket disconnect: begins unpausing 60s reconnect grace period.
   * Clock continues running unimpeded! (PRD 8.1)
   */
  public handleDisconnect(socketId: string): { matchId: string; userId: string } | null {
    const matchId = this.socketToRoom.get(socketId);
    if (!matchId) return null;

    const room = this.rooms.get(matchId);
    if (!room) return null;

    // Remove socket mapping
    this.socketToRoom.delete(socketId);

    if (room.status !== MatchStatus.ACTIVE && room.status !== MatchStatus.JUDGING) {
      return null;
    }

    let disconnectedPlayer: RoomPlayer | null = null;
    let remainingPlayer: RoomPlayer | null = null;

    if (room.playerA.socketId === socketId) {
      disconnectedPlayer = room.playerA;
      remainingPlayer = room.playerB;
    } else if (room.playerB.socketId === socketId) {
      disconnectedPlayer = room.playerB;
      remainingPlayer = room.playerA;
    }

    if (!disconnectedPlayer || !remainingPlayer) return null;

    disconnectedPlayer.isConnected = false;

    // Start 60-second grace timer
    const userId = disconnectedPlayer.userId;
    if (room.reconnectTimers.has(userId)) {
      clearTimeout(room.reconnectTimers.get(userId)!);
    }

    const graceTimer = setTimeout(async () => {
      // Grace period expired without reconnect -> Technical Forfeit defeat (PRD 8.1)
      if (room.status === MatchStatus.ACTIVE || room.status === MatchStatus.JUDGING) {
        disconnectedPlayer.forfeited = true;
        await this.resolveForfeit(
          room,
          userId,
          `Disconnected player exceeded ${this.reconnectGraceSec}s reconnect grace period.`
        );
      }
    }, this.reconnectGraceSec * 1000);

    room.reconnectTimers.set(userId, graceTimer);

    // Broadcast OPPONENT_STATUS to remaining player
    if (this.onBroadcast) {
      this.onBroadcast(
        room,
        'opponent_status',
        {
          userId: disconnectedPlayer.userId,
          isConnected: false,
          remainingGraceSec: this.reconnectGraceSec,
          passedCount: disconnectedPlayer.passedCount,
          totalCount: disconnectedPlayer.totalCount,
          strikes: this.antiCheat.getStrikes(room.id, disconnectedPlayer.userId),
        },
        remainingPlayer.socketId
      );
    }

    return { matchId: room.id, userId: disconnectedPlayer.userId };
  }

  /**
   * Handles player reconnect attempt within grace period.
   * Restores full room state snapshot (PRD 8.1).
   */
  public handleReconnect(
    userId: string,
    newSocketId: string
  ): {
    success: boolean;
    room?: BattleRoom;
    stateSnapshot?: any;
    error?: string;
  } {
    const matchId = this.userToRoom.get(userId);
    if (!matchId) {
      return { success: false, error: 'No active match found for user' };
    }

    const room = this.rooms.get(matchId);
    if (!room) {
      return { success: false, error: 'Match room not found' };
    }

    if (room.status !== MatchStatus.ACTIVE && room.status !== MatchStatus.JUDGING) {
      return { success: false, error: `Match has already ended with status ${room.status}` };
    }

    const player = this.getPlayer(room, userId);
    const opponent = this.getOpponent(room, userId);
    if (!player || !opponent) {
      return { success: false, error: 'Player not recognized in match room' };
    }

    // Cancel reconnect grace timer
    if (room.reconnectTimers.has(userId)) {
      clearTimeout(room.reconnectTimers.get(userId)!);
      room.reconnectTimers.delete(userId);
    }

    // Rebind socket
    player.socketId = newSocketId;
    player.isConnected = true;
    this.socketToRoom.set(newSocketId, room.id);

    // Compute remaining server time
    const now = Date.now();
    const timeRemainingSec = Math.max(0, Math.floor((room.deadlineAt - now) / 1000));

    // Full state snapshot
    const stateSnapshot = {
      matchId: room.id,
      mode: room.mode,
      isRanked: room.isRanked,
      status: room.status,
      timeRemainingSec,
      problem: this.sanitizeProblem(room.problem),
      myCode: player.lastActiveCode,
      myStats: {
        passedCount: player.passedCount,
        totalCount: player.totalCount,
        strikes: this.antiCheat.getStrikes(room.id, player.userId),
      },
      opponentStatus: {
        userId: opponent.userId,
        username: opponent.username,
        isConnected: opponent.isConnected,
        passedCount: opponent.passedCount,
        totalCount: opponent.totalCount,
        strikes: this.antiCheat.getStrikes(room.id, opponent.userId),
      },
    };

    // Notify opponent that player reconnected
    if (this.onBroadcast && opponent.isConnected) {
      this.onBroadcast(
        room,
        'opponent_status',
        {
          userId: player.userId,
          isConnected: true,
          passedCount: player.passedCount,
          totalCount: player.totalCount,
          strikes: this.antiCheat.getStrikes(room.id, player.userId),
        },
        opponent.socketId
      );
    }

    return {
      success: true,
      room,
      stateSnapshot,
    };
  }

  // ------------------------------------------
  // Code Submission & 500ms Draw Window
  // ------------------------------------------

  /**
   * Submits code for evaluation through Judge0 and checks win/draw condition.
   */
  public async submitCode(
    matchId: string,
    userId: string,
    payload: {
      languageId: number;
      sourceCode: string;
      idempotencyKey: string;
    }
  ): Promise<{
    result: SubmissionResult;
    matchEnded: boolean;
    summary?: MatchSummary;
  }> {
    const room = this.rooms.get(matchId);
    if (!room) {
      throw new Error(`Battle room ${matchId} not found`);
    }

    if (room.status !== MatchStatus.ACTIVE && room.status !== MatchStatus.JUDGING) {
      throw new Error(`Cannot submit code: match is in ${room.status} status`);
    }

    const player = this.getPlayer(room, userId);
    const opponent = this.getOpponent(room, userId);
    if (!player || !opponent) {
      throw new Error(`User ${userId} not part of match ${matchId}`);
    }

    // Check match deadline: reject and trigger timeout if past deadline
    if (Date.now() > room.deadlineAt) {
      this.handleTimeout(room).catch((err) => {
        console.error(`[BattleRoomManager] Error handling timeout in submitCode:`, err);
      });
      throw new Error('Match deadline has expired');
    }

    // Guard against concurrent in-flight submissions
    if (player.inFlightSubmission) {
      throw new Error('A submission is already currently in progress');
    }

    // Rate limiter cooldown check (5s cooldown)
    const now = Date.now();
    if (player.lastSubmittedAt && now - player.lastSubmittedAt < 5000) {
      const remainingSec = Math.ceil((5000 - (now - player.lastSubmittedAt)) / 1000);
      throw new Error(`Submission cooldown active. Please wait ${remainingSec}s before submitting again.`);
    }

    // Rate limiter cooldown and quota check
    this.rateLimiter.checkSubmissionAllowed(userId, matchId);
    player.lastSubmittedAt = now;

    // Save active code buffer for reconnect recovery
    player.lastActiveCode = payload.sourceCode;
    player.inFlightSubmission = true;

    let evalResult: SubmissionResult;
    try {
      evalResult = await this.judge.evaluateSubmission({
        matchId: room.id,
        userId,
        languageId: payload.languageId,
        sourceCode: payload.sourceCode,
        problem: {
          id: (room.problem as any).id || room.problem.slug,
          ...room.problem,
        },
        idempotencyKey: payload.idempotencyKey,
      });
    } finally {
      player.inFlightSubmission = false;
    }

    player.submissionCount++;
    player.passedCount = Math.max(player.passedCount, evalResult.passedCount);
    player.totalCount = evalResult.totalCount;

    // Broadcast test progress to opponent HUD
    if (this.onBroadcast && opponent.isConnected) {
      this.onBroadcast(
        room,
        'opponent_status',
        {
          userId: player.userId,
          isConnected: player.isConnected,
          passedCount: player.passedCount,
          totalCount: player.totalCount,
          strikes: this.antiCheat.getStrikes(room.id, player.userId),
          isTyping: false,
        },
        opponent.socketId
      );
    }

    // Broadcast submission result immediately to the submitter before draw window wait
    if (this.onBroadcast) {
      this.onBroadcast(
        room,
        SOCKET_EVENTS.SUBMISSION_UPDATE,
        evalResult,
        player.socketId
      );
    }

    // Check if 100% tests passed (ACCEPTED)
    if (evalResult.status === SubmissionStatus.ACCEPTED) {
      const serverTimestamp = Date.now();
      player.acceptedAt = serverTimestamp;

      // Draw window evaluation (PRD Section 4.1.2)
      return this.handleAcceptedSubmission(room, player, opponent, evalResult, serverTimestamp);
    }

    return {
      result: evalResult,
      matchEnded: false,
    };
  }

  /**
   * Handles 100% accepted submission and coordinates the 500ms draw window.
   */
  private async handleAcceptedSubmission(
    room: BattleRoom,
    player: RoomPlayer,
    opponent: RoomPlayer,
    evalResult: SubmissionResult,
    acceptedAt: number
  ): Promise<{
    result: SubmissionResult;
    matchEnded: boolean;
    summary?: MatchSummary;
  }> {
    if (room.isResolving || room.resolution) {
      return { result: evalResult, matchEnded: true, summary: room.resolution || undefined };
    }

    // Case 1: Opponent has ALREADY passed 100%
    if (room.firstAccepted && room.firstAccepted.userId === opponent.userId) {
      const diffMs = Math.abs(acceptedAt - room.firstAccepted.timestamp);

      // Cancel pending draw timer
      if (room.drawTimer) {
        clearTimeout(room.drawTimer);
        room.drawTimer = null;
      }

      if (diffMs <= this.drawWindowMs) {
        // Official DRAW: Both passed within 500ms
        const summary = await this.finalizeMatch(
          room,
          ResultVerdict.DRAW,
          null,
          `Both players passed 100% within ${diffMs}ms (<= ${this.drawWindowMs}ms draw window).`
        );
        return { result: evalResult, matchEnded: true, summary };
      } else {
        // Opponent was earlier by > 500ms -> Opponent wins
        const verdict = opponent === room.playerA ? ResultVerdict.PLAYER_A_WIN : ResultVerdict.PLAYER_B_WIN;
        const summary = await this.finalizeMatch(
          room,
          verdict,
          opponent.userId,
          `Opponent accepted ${diffMs}ms earlier (> ${this.drawWindowMs}ms draw window).`
        );
        return { result: evalResult, matchEnded: true, summary };
      }
    }

    // Case 2: This is the FIRST 100% accepted solution
    room.firstAccepted = {
      userId: player.userId,
      timestamp: acceptedAt,
      submissionId: evalResult.id,
    };

    // If opponent has no in-flight submission and we are in synchronous/immediate mode,
    // we arm the draw window timer.
    const waitForOpponent = new Promise<{ matchEnded: boolean; summary?: MatchSummary }>((resolve) => {
      room.drawResolver = resolve;
      room.drawTimer = setTimeout(async () => {
        // If draw window expired and opponent did not submit an accepted solution within 500ms:
        if (!room.isResolving && !room.resolution) {
          const verdict = player === room.playerA ? ResultVerdict.PLAYER_A_WIN : ResultVerdict.PLAYER_B_WIN;
          const summary = await this.finalizeMatch(
            room,
            verdict,
            player.userId,
            `First accepted solution. 500ms draw window elapsed without rival acceptance.`
          );
          if (room.drawResolver) {
            room.drawResolver({ matchEnded: true, summary });
            room.drawResolver = null;
          }
        } else if (room.drawResolver) {
          room.drawResolver({ matchEnded: true, summary: room.resolution || undefined });
          room.drawResolver = null;
        }
      }, this.drawWindowMs);
    });

    // If opponent is NOT actively running an in-flight submission, wait for draw window
    const resolvedState = await waitForOpponent;
    return {
      result: evalResult,
      matchEnded: resolvedState.matchEnded,
      summary: resolvedState.summary,
    };
  }

  // ------------------------------------------
  // Deadline & Buzzer-Beater / Judging Grace
  // ------------------------------------------

  /**
   * Called when server match clock hits 00:00.
   * Transitions status to JUDGING, allows in-flight submissions to finish, then compares test pass count.
   */
  public async handleTimeout(room: BattleRoom): Promise<MatchSummary> {
    if (room.isResolving || room.resolution) {
      return room.resolution!;
    }

    room.status = MatchStatus.JUDGING;

    // Dispatches JUDGING status notification
    if (this.onBroadcast) {
      this.onBroadcast(room, 'match_judging', {
        matchId: room.id,
        status: MatchStatus.JUDGING,
        graceSec: this.judgingGraceSec,
      });
    }

    // Wait for in-flight submissions or judging grace expiration
    return new Promise<MatchSummary>((resolve) => {
      room.judgingTimer = setTimeout(async () => {
        if (!room.isResolving && !room.resolution) {
          const p1Count = room.playerA.passedCount;
          const p2Count = room.playerB.passedCount;

          let verdict = ResultVerdict.DRAW;
          let winnerId: string | null = null;
          let reason = `Match timeout: hidden test pass count equal (${p1Count}/${room.playerA.totalCount}). Official DRAW.`;

          if (p1Count > p2Count) {
            verdict = ResultVerdict.PLAYER_A_WIN;
            winnerId = room.playerA.userId;
            reason = `Match timeout: Player A passed more hidden tests (${p1Count} vs ${p2Count}).`;
          } else if (p2Count > p1Count) {
            verdict = ResultVerdict.PLAYER_B_WIN;
            winnerId = room.playerB.userId;
            reason = `Match timeout: Player B passed more hidden tests (${p2Count} vs ${p1Count}).`;
          }

          const summary = await this.finalizeMatch(room, verdict, winnerId, reason, true);
          resolve(summary);
        } else {
          resolve(room.resolution!);
        }
      }, this.judgingGraceSec * 1000);
    });
  }

  // ------------------------------------------
  // Anti-Cheat & Technical Forfeits
  // ------------------------------------------

  /**
   * Resolves a technical forfeit defeat (anti-cheat 3 strikes or disconnect grace expiration).
   */
  public async resolveForfeit(
    room: BattleRoom,
    forfeitingUserId: string,
    reason: string
  ): Promise<MatchSummary> {
    const forfeitingPlayer = this.getPlayer(room, forfeitingUserId);
    const winningPlayer = this.getOpponent(room, forfeitingUserId);

    if (!forfeitingPlayer || !winningPlayer) {
      throw new Error('Player not found in room');
    }

    forfeitingPlayer.forfeited = true;
    const verdict = winningPlayer === room.playerA ? ResultVerdict.PLAYER_A_WIN : ResultVerdict.PLAYER_B_WIN;

    return this.finalizeMatch(
      room,
      verdict,
      winningPlayer.userId,
      reason,
      false,
      MatchStatus.FORFEITED
    );
  }

  // ------------------------------------------
  // Authoritative Match Finalization
  // ------------------------------------------

  private async finalizeMatch(
    room: BattleRoom,
    verdict: ResultVerdict,
    winnerId: string | null,
    reason?: string,
    isTimeoutResolution = false,
    status = MatchStatus.COMPLETED
  ): Promise<MatchSummary> {
    if (room.resolution) return room.resolution;
    room.isResolving = true;
    room.status = status;

    // Clear active timers
    if (room.deadlineTimer) {
      clearTimeout(room.deadlineTimer);
      room.deadlineTimer = null;
    }
    if (room.drawTimer) {
      clearTimeout(room.drawTimer);
      room.drawTimer = null;
    }
    if (room.judgingTimer) {
      clearTimeout(room.judgingTimer);
      room.judgingTimer = null;
    }
    for (const timer of room.reconnectTimers.values()) {
      clearTimeout(timer);
    }
    room.reconnectTimers.clear();

    const summary = await this.resolution.resolveBattle({
      matchId: room.id,
      playerA: {
        userId: room.playerA.userId,
        username: room.playerA.username,
        trophies: room.playerA.trophies,
        mmr: room.playerA.mmr,
        passedCount: room.playerA.passedCount,
        totalCount: room.playerA.totalCount,
        acceptedAt: room.playerA.acceptedAt,
        submissionCount: room.playerA.submissionCount,
        strikes: this.antiCheat.getStrikes(room.id, room.playerA.userId),
        forfeited: room.playerA.forfeited,
      },
      playerB: {
        userId: room.playerB.userId,
        username: room.playerB.username,
        trophies: room.playerB.trophies,
        mmr: room.playerB.mmr,
        passedCount: room.playerB.passedCount,
        totalCount: room.playerB.totalCount,
        acceptedAt: room.playerB.acceptedAt,
        submissionCount: room.playerB.submissionCount,
        strikes: this.antiCheat.getStrikes(room.id, room.playerB.userId),
        forfeited: room.playerB.forfeited,
      },
      problemId: (room.problem as any).id || room.problem.slug,
      verdict,
      winnerId,
      isRanked: room.isRanked,
      status,
      reason,
      isTimeoutResolution,
      dbClient: this.dbClient,
    });

    room.resolution = summary;
    room.isResolving = false;

    if (room.drawResolver) {
      room.drawResolver({ matchEnded: true, summary });
      room.drawResolver = null;
    }

    // Broadcast MATCH_ENDED event
    if (this.onBroadcast) {
      this.onBroadcast(room, 'match_ended', summary);
    }

    // Schedule delayed room eviction after post-match grace (10 minutes)
    if (this.evictionDelayMs > 0) {
      if (room.evictionTimer) {
        clearTimeout(room.evictionTimer);
      }
      room.evictionTimer = setTimeout(() => {
        this.evictRoom(room.id);
      }, this.evictionDelayMs);
    }

    return summary;
  }

  /**
   * Cleans up room, user mappings, and socket mappings after post-match grace.
   */
  public evictRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    if (room.evictionTimer) {
      clearTimeout(room.evictionTimer);
      room.evictionTimer = null;
    }

    if (this.userToRoom.get(room.playerA.userId) === roomId) {
      this.userToRoom.delete(room.playerA.userId);
    }
    if (this.userToRoom.get(room.playerB.userId) === roomId) {
      this.userToRoom.delete(room.playerB.userId);
    }

    if (this.socketToRoom.get(room.playerA.socketId) === roomId) {
      this.socketToRoom.delete(room.playerA.socketId);
    }
    if (this.socketToRoom.get(room.playerB.socketId) === roomId) {
      this.socketToRoom.delete(room.playerB.socketId);
    }

    this.rooms.delete(roomId);
    return true;
  }

  /**
   * Cancels a pending eviction timer for a room (useful for testing).
   */
  public cancelEviction(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || !room.evictionTimer) return false;
    clearTimeout(room.evictionTimer);
    room.evictionTimer = null;
    return true;
  }

  /**
   * Resets all room state (for tests).
   */
  public clear(): void {
    for (const room of this.rooms.values()) {
      if (room.deadlineTimer) clearTimeout(room.deadlineTimer);
      if (room.drawTimer) clearTimeout(room.drawTimer);
      if (room.judgingTimer) clearTimeout(room.judgingTimer);
      if (room.evictionTimer) clearTimeout(room.evictionTimer);
      for (const t of room.reconnectTimers.values()) clearTimeout(t);
    }
    this.rooms.clear();
    this.socketToRoom.clear();
    this.userToRoom.clear();
    this.rateLimiter.reset();
  }
}

export const battleRoomManager = new BattleRoomManager();
