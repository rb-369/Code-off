// ==========================================
// Code Off - Task 4 Integration Test Suite
// Battle Engine, Matchmaker, Clock & Sockets
// ==========================================

import { describe, it, expect, beforeEach, afterEach, afterAll, vi } from 'vitest';
import http from 'http';
import { io as ClientSocket, Socket as ClientSocketType } from 'socket.io-client';
import {
  GameMode,
  MatchStatus,
  ResultVerdict,
  SubmissionStatus,
  SOCKET_EVENTS,
  CONFIG_DRAW_WINDOW_MS,
  CONFIG_RECONNECT_GRACE_SEC,
} from '@code-off/shared';
import { SEED_PROBLEMS, ProblemSeedData } from '@code-off/db';
import {
  MatchmakerService,
  QueuePlayer,
} from '../src/services/matchmakerService';
import {
  BattleResolutionService,
  PlayerMatchProfile,
} from '../src/services/battleResolutionService';
import {
  AntiCheatService,
} from '../src/services/antiCheatService';
import {
  BattleRoomManager,
} from '../src/services/battleRoomManager';
import { JudgeService } from '../src/services/judgeService';
import { localSandboxRunner } from '../src/services/localSandboxRunner';
import { server, io, matchmakerService, battleRoomManager, antiCheatService, battleSockets } from '../src/index';

describe('Task 4: Real-Time Battle Engine, Matchmaker, and Socket.IO Arena', () => {
  const twoSumProblem: ProblemSeedData = SEED_PROBLEMS.find((p) => p.slug === 'two-sum')!;
  const anagramProblem: ProblemSeedData = SEED_PROBLEMS.find((p) => p.slug === 'valid-anagram')!;

  afterAll(() => {
    battleSockets.cleanup();
  });

  // ==========================================
  // 1. Dynamic Matchmaker Queue & Brackets (PRD 5.2)
  // ==========================================
  describe('1. Dynamic Matchmaker Queue & Brackets (PRD 5.2)', () => {
    let matchmaker: MatchmakerService;

    beforeEach(() => {
      matchmaker = new MatchmakerService();
    });

    it('enqueues, retrieves status, and dequeues players', () => {
      const p1: QueuePlayer = {
        userId: 'user-p1',
        username: 'Brawler#1',
        socketId: 'sock-1',
        mmr: 1200,
        trophies: 350,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: Date.now(),
      };

      matchmaker.enqueue(p1);
      expect(matchmaker.getQueueSize()).toBe(1);
      expect(matchmaker.getQueueEntry('user-p1')).toBeDefined();

      const status = matchmaker.getQueueStatus('user-p1');
      expect(status?.currentMmrRadius).toBe(50);
      expect(status?.currentTrophyRadius).toBe(150);

      expect(matchmaker.dequeue('user-p1')).toBe(true);
      expect(matchmaker.getQueueSize()).toBe(0);
      expect(matchmaker.getQueueStatus('user-p1')).toBeNull();
    });

    it('dequeues players by socketId via dequeueBySocketId', () => {
      const p1: QueuePlayer = {
        userId: 'user-sock-dq',
        username: 'SockDqPlayer',
        socketId: 'sock-dq-123',
        mmr: 1200,
        trophies: 300,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: Date.now(),
      };
      matchmaker.enqueue(p1);
      expect(matchmaker.getQueueSize()).toBe(1);
      expect(matchmaker.dequeueBySocketId('sock-dq-123')).toBe(true);
      expect(matchmaker.getQueueSize()).toBe(0);
      expect(matchmaker.dequeueBySocketId('nonexistent')).toBe(false);
    });

    it('pairs players within initial bracket at t=0s (MMR ±50, Trophies ±150)', () => {
      const now = 1000000;
      const p1: QueuePlayer = {
        userId: 'user-1',
        username: 'Player1',
        socketId: 'sock-1',
        mmr: 1200,
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: now,
      };

      const p2: QueuePlayer = {
        userId: 'user-2',
        username: 'Player2',
        socketId: 'sock-2',
        mmr: 1240, // diff = 40 (<= 50)
        trophies: 480, // diff = 80 (<= 150)
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: now,
      };

      matchmaker.enqueue(p1);
      matchmaker.enqueue(p2);

      const matches = matchmaker.findMatches(now);
      expect(matches).toHaveLength(1);
      expect(matches[0][0].userId).toBe('user-1');
      expect(matches[0][1].userId).toBe('user-2');
      expect(matchmaker.getQueueSize()).toBe(0);
    });

    it('rejects pairing at t=0s if MMR or trophy delta exceeds initial bracket', () => {
      const now = 1000000;
      const p1: QueuePlayer = {
        userId: 'user-1',
        username: 'Player1',
        socketId: 'sock-1',
        mmr: 1200,
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: now,
      };

      // MMR delta = 80 (> 50)
      const p2: QueuePlayer = {
        userId: 'user-2',
        username: 'Player2',
        socketId: 'sock-2',
        mmr: 1280,
        trophies: 450,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: now,
      };

      matchmaker.enqueue(p1);
      matchmaker.enqueue(p2);

      const matches = matchmaker.findMatches(now);
      expect(matches).toHaveLength(0);
      expect(matchmaker.getQueueSize()).toBe(2);
    });

    it('expands search bracket at t=10s to MMR ±120', () => {
      const startTime = 1000000;
      const p1: QueuePlayer = {
        userId: 'user-1',
        username: 'Player1',
        socketId: 'sock-1',
        mmr: 1200,
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: startTime,
      };

      const p2: QueuePlayer = {
        userId: 'user-2',
        username: 'Player2',
        socketId: 'sock-2',
        mmr: 1290, // diff = 90 (> 50, but <= 120)
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: startTime + 5000, // p2 queued 5s later
      };

      matchmaker.enqueue(p1);
      matchmaker.enqueue(p2);

      // At t=5s (maxWait = 5s): no match
      expect(matchmaker.findMatches(startTime + 5000)).toHaveLength(0);

      // At t=10s (p1 waited 10s): window expands to ±120
      const matches = matchmaker.findMatches(startTime + 10000);
      expect(matches).toHaveLength(1);
      expect(matches[0][0].userId).toBe('user-1');
      expect(matches[0][1].userId).toBe('user-2');
    });

    it('expands search bracket at t=25s to MMR ±250', () => {
      const startTime = 1000000;
      const p1: QueuePlayer = {
        userId: 'user-1',
        username: 'Player1',
        socketId: 'sock-1',
        mmr: 1200,
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: startTime,
      };

      const p2: QueuePlayer = {
        userId: 'user-2',
        username: 'Player2',
        socketId: 'sock-2',
        mmr: 1410, // diff = 210 (> 120, but <= 250)
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: startTime + 10000,
      };

      matchmaker.enqueue(p1);
      matchmaker.enqueue(p2);

      // At t=20s: no match
      expect(matchmaker.findMatches(startTime + 20000)).toHaveLength(0);

      // At t=25s: matches
      const matches = matchmaker.findMatches(startTime + 25000);
      expect(matches).toHaveLength(1);
    });

    it('matches with closest available opponent at t=45s regardless of MMR difference', () => {
      const startTime = 1000000;
      const veteran: QueuePlayer = {
        userId: 'user-veteran',
        username: 'Veteran',
        socketId: 'sock-v',
        mmr: 2100,
        trophies: 2200,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: startTime,
      };

      const novice: QueuePlayer = {
        userId: 'user-novice',
        username: 'Novice',
        socketId: 'sock-n',
        mmr: 1100, // diff = 1000
        trophies: 200,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: startTime + 40000,
      };

      matchmaker.enqueue(veteran);
      matchmaker.enqueue(novice);

      // At t=40s: no match (diff 1000 > 250)
      expect(matchmaker.findMatches(startTime + 40000)).toHaveLength(0);

      // At t=45s: matches closest available player
      const matches = matchmaker.findMatches(startTime + 45000);
      expect(matches).toHaveLength(1);
    });

    it('never cross-pairs different game modes or ranked with unranked', () => {
      const p1: QueuePlayer = {
        userId: 'user-1',
        username: 'Player1',
        socketId: 'sock-1',
        mmr: 1200,
        trophies: 400,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        queuedAt: 1000,
      };

      const p2: QueuePlayer = {
        userId: 'user-2',
        username: 'Player2',
        socketId: 'sock-2',
        mmr: 1200,
        trophies: 400,
        mode: GameMode.BLITZ_BO3, // different mode!
        isRanked: true,
        queuedAt: 1000,
      };

      matchmaker.enqueue(p1);
      matchmaker.enqueue(p2);
      expect(matchmaker.findMatches(50000)).toHaveLength(0);
    });
  });

  // ==========================================
  // 2. Private Friendly Custom Rooms (6-character code)
  // ==========================================
  describe('2. Private Custom Friendly Rooms (6-character lobby)', () => {
    let matchmaker: MatchmakerService;

    beforeEach(() => {
      matchmaker = new MatchmakerService();
    });

    it('generates 6-character room codes and registers private lobbies', () => {
      const host: QueuePlayer = {
        userId: 'host-1',
        username: 'HostMaster',
        socketId: 'sock-host',
        mmr: 1500,
        trophies: 1200,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: false,
        queuedAt: Date.now(),
      };

      const { roomCode } = matchmaker.createPrivateRoom(host);
      expect(roomCode).toHaveLength(6);
      expect(roomCode).toMatch(/^[A-Z2-9]{6}$/);

      const lobby = matchmaker.getPrivateRoom(roomCode);
      expect(lobby).toBeDefined();
      expect(lobby?.host.userId).toBe('host-1');
      expect(lobby?.host.isRanked).toBe(false);
    });

    it('pairs host and guest when guest enters valid 6-character code', () => {
      const host: QueuePlayer = {
        userId: 'host-1',
        username: 'HostMaster',
        socketId: 'sock-host',
        mmr: 1500,
        trophies: 1200,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: false,
        queuedAt: Date.now(),
      };

      const guest: QueuePlayer = {
        userId: 'guest-1',
        username: 'FriendlyGuest',
        socketId: 'sock-guest',
        mmr: 800,
        trophies: 300,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: false,
        queuedAt: Date.now(),
      };

      const { roomCode } = matchmaker.createPrivateRoom(host);
      const joinResult = matchmaker.joinPrivateRoom(roomCode, guest);

      expect(joinResult.success).toBe(true);
      if (joinResult.success) {
        expect(joinResult.room.host.userId).toBe('host-1');
        expect(joinResult.room.guest?.userId).toBe('guest-1');
        expect(joinResult.room.guest?.isRanked).toBe(false);
      }
    });

    it('rejects joining with invalid code or host joining own room', () => {
      const host: QueuePlayer = {
        userId: 'host-1',
        username: 'HostMaster',
        socketId: 'sock-host',
        mmr: 1500,
        trophies: 1200,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: false,
        queuedAt: Date.now(),
      };

      const { roomCode } = matchmaker.createPrivateRoom(host);

      // Host cannot join own room
      const selfJoin = matchmaker.joinPrivateRoom(roomCode, host);
      expect(selfJoin.success).toBe(false);

      // Non-existent code
      const invalidJoin = matchmaker.joinPrivateRoom('NONEXT', {
        userId: 'other',
        username: 'Other',
        socketId: 'sock-o',
        mmr: 1200,
        trophies: 0,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: false,
        queuedAt: Date.now(),
      });
      expect(invalidJoin.success).toBe(false);
    });
  });

  // ==========================================
  // 3. Rating Engine & Close-Match Mitigations (PRD 5.1 & 5.3)
  // ==========================================
  describe('3. Rating Engine & Close-Match Mitigations', () => {
    let resolution: BattleResolutionService;

    beforeEach(() => {
      resolution = new BattleResolutionService();
    });

    it('verifies tier base values match PRD Section 5.1', () => {
      expect(resolution.getTierBaseValues(200)).toEqual({ baseWin: 32, baseLoss: -5 }); // Bronze
      expect(resolution.getTierBaseValues(750)).toEqual({ baseWin: 30, baseLoss: -12 }); // Silver
      expect(resolution.getTierBaseValues(1250)).toEqual({ baseWin: 28, baseLoss: -20 }); // Gold
      expect(resolution.getTierBaseValues(1750)).toEqual({ baseWin: 25, baseLoss: -24 }); // Diamond
      expect(resolution.getTierBaseValues(2250)).toEqual({ baseWin: 22, baseLoss: -26 }); // Master
      expect(resolution.getTierBaseValues(3000)).toEqual({ baseWin: 18, baseLoss: -28 }); // Legend
    });

    it('enforces beginner protection: Bronze players never drop below 0 trophies', () => {
      const p1: PlayerMatchProfile = {
        userId: 'p1',
        username: 'Winner',
        trophies: 100,
        mmr: 1200,
        passedCount: 10,
        totalCount: 10,
        submissionCount: 1,
        strikes: 0,
      };

      const p2: PlayerMatchProfile = {
        userId: 'p2',
        username: 'Beginner',
        trophies: 2, // only 2 trophies!
        mmr: 1200,
        passedCount: 3,
        totalCount: 10,
        submissionCount: 2,
        strikes: 0,
      };

      const deltas = resolution.calculateRatingDeltas({
        playerA: p1,
        playerB: p2,
        verdict: ResultVerdict.PLAYER_A_WIN,
        isRanked: true,
      });

      expect(deltas.p1TrophyDelta).toBe(32);
      expect(deltas.p1NewTrophies).toBe(132);
      // p2 loss is -5, but trophies cannot drop below 0
      expect(deltas.p2NewTrophies).toBe(0);
    });

    it('applies 60% loss reduction for near-miss (< 30s after winner)', () => {
      const winTime = 100000;
      const loseTime = 115000; // 15 seconds after winner (< 30s)

      const p1: PlayerMatchProfile = {
        userId: 'p1',
        username: 'Winner',
        trophies: 1200, // Gold: baseWin = +28
        mmr: 1300,
        passedCount: 10,
        totalCount: 10,
        acceptedAt: winTime,
        submissionCount: 2,
        strikes: 0,
      };

      const p2: PlayerMatchProfile = {
        userId: 'p2',
        username: 'NearMiss',
        trophies: 1200, // Gold: baseLoss = -20
        mmr: 1300,
        passedCount: 10,
        totalCount: 10,
        acceptedAt: loseTime,
        submissionCount: 3,
        strikes: 0,
      };

      const deltas = resolution.calculateRatingDeltas({
        playerA: p1,
        playerB: p2,
        verdict: ResultVerdict.PLAYER_A_WIN,
        isRanked: true,
      });

      // Gold baseLoss is -20. With 60% reduction, loser loses 40% of 20 = -8
      expect(deltas.p2TrophyDelta).toBe(-8);
      expect(deltas.p2NewTrophies).toBe(1192);
    });

    it('applies 40% loss reduction for high test progress (>= 75% in timeout)', () => {
      const p1: PlayerMatchProfile = {
        userId: 'p1',
        username: 'Winner',
        trophies: 1200,
        mmr: 1300,
        passedCount: 9,
        totalCount: 10,
        submissionCount: 3,
        strikes: 0,
      };

      const p2: PlayerMatchProfile = {
        userId: 'p2',
        username: 'HighProgress',
        trophies: 1200, // Gold: baseLoss = -20
        mmr: 1300,
        passedCount: 8, // 8/10 = 80% (>= 75%)
        totalCount: 10,
        submissionCount: 4,
        strikes: 0,
      };

      const deltas = resolution.calculateRatingDeltas({
        playerA: p1,
        playerB: p2,
        verdict: ResultVerdict.PLAYER_A_WIN,
        isRanked: true,
        isTimeoutResolution: true,
      });

      // Gold baseLoss is -20. With 40% reduction, loser loses 60% of 20 = -12
      expect(deltas.p2TrophyDelta).toBe(-12);
      expect(deltas.p2NewTrophies).toBe(1188);
    });

    it('inflicts maximum abandonment penalty (-32) for zero activity or forfeit without protection', () => {
      const p1: PlayerMatchProfile = {
        userId: 'p1',
        username: 'Winner',
        trophies: 1200,
        mmr: 1300,
        passedCount: 10,
        totalCount: 10,
        submissionCount: 1,
        strikes: 0,
      };

      const p2: PlayerMatchProfile = {
        userId: 'p2',
        username: 'Abandoner',
        trophies: 1200,
        mmr: 1300,
        passedCount: 0, // 0 tests passed!
        totalCount: 10,
        submissionCount: 0,
        strikes: 0,
        forfeited: true,
      };

      const deltas = resolution.calculateRatingDeltas({
        playerA: p1,
        playerB: p2,
        verdict: ResultVerdict.PLAYER_A_WIN,
        isRanked: true,
      });

      expect(deltas.p2TrophyDelta).toBe(-32); // Max penalty
      expect(deltas.p2NewTrophies).toBe(1168);
    });

    it('guarantees 0 trophy delta and 0 MMR delta in private custom rooms', () => {
      const p1: PlayerMatchProfile = {
        userId: 'p1',
        username: 'Host',
        trophies: 1500,
        mmr: 1400,
        passedCount: 10,
        totalCount: 10,
        submissionCount: 1,
        strikes: 0,
      };

      const p2: PlayerMatchProfile = {
        userId: 'p2',
        username: 'Guest',
        trophies: 1100,
        mmr: 1150,
        passedCount: 2,
        totalCount: 10,
        submissionCount: 1,
        strikes: 0,
      };

      const deltas = resolution.calculateRatingDeltas({
        playerA: p1,
        playerB: p2,
        verdict: ResultVerdict.PLAYER_A_WIN,
        isRanked: false, // Private Room!
      });

      expect(deltas.p1TrophyDelta).toBe(0);
      expect(deltas.p2TrophyDelta).toBe(0);
      expect(deltas.p1MmrDelta).toBe(0);
      expect(deltas.p2MmrDelta).toBe(0);
      expect(deltas.p1NewTrophies).toBe(1500);
      expect(deltas.p2NewTrophies).toBe(1100);
    });

    it('awards modest positive adjustment to both players on official DRAW', () => {
      const p1: PlayerMatchProfile = {
        userId: 'p1',
        username: 'Player1',
        trophies: 1200,
        mmr: 1200,
        passedCount: 10,
        totalCount: 10,
        submissionCount: 2,
        strikes: 0,
      };

      const p2: PlayerMatchProfile = {
        userId: 'p2',
        username: 'Player2',
        trophies: 1200,
        mmr: 1200,
        passedCount: 10,
        totalCount: 10,
        submissionCount: 2,
        strikes: 0,
      };

      const deltas = resolution.calculateRatingDeltas({
        playerA: p1,
        playerB: p2,
        verdict: ResultVerdict.DRAW,
        isRanked: true,
      });

      expect(deltas.p1TrophyDelta).toBe(10);
      expect(deltas.p2TrophyDelta).toBe(10);
      expect(deltas.p1NewTrophies).toBe(1210);
      expect(deltas.p2NewTrophies).toBe(1210);
    });
  });

  // ==========================================
  // 4. Authoritative 500ms Draw Window Evaluator
  // ==========================================
  describe('4. Authoritative 500ms Draw Window Evaluator (PRD 4.1.2)', () => {
    let mockJudge: any;
    let roomManager: BattleRoomManager;

    beforeEach(() => {
      mockJudge = {
        evaluateSubmission: vi.fn(),
      };
      roomManager = new BattleRoomManager({
        judge: mockJudge,
        drawWindowMs: 500,
      });
    });

    afterEach(() => {
      roomManager.clear();
    });

    it('declares official DRAW if both players pass 100% within 500ms window', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // Alice submits 100% solution
      mockJudge.evaluateSubmission.mockResolvedValueOnce({
        id: 'sub-alice',
        status: SubmissionStatus.ACCEPTED,
        passedCount: twoSumProblem.hiddenCases.length,
        totalCount: twoSumProblem.hiddenCases.length,
      });

      // Bob submits 100% solution 150ms later (within 500ms window)
      mockJudge.evaluateSubmission.mockResolvedValueOnce({
        id: 'sub-bob',
        status: SubmissionStatus.ACCEPTED,
        passedCount: twoSumProblem.hiddenCases.length,
        totalCount: twoSumProblem.hiddenCases.length,
      });

      // Alice submits
      const alicePromise = roomManager.submitCode(room.id, 'alice', {
        languageId: 63,
        sourceCode: 'function twoSum() {}',
        idempotencyKey: 'key-alice',
      });

      // Bob submits 100ms later
      await new Promise((r) => setTimeout(r, 100));
      const bobPromise = roomManager.submitCode(room.id, 'bob', {
        languageId: 63,
        sourceCode: 'function twoSum() {}',
        idempotencyKey: 'key-bob',
      });

      const [aliceRes, bobRes] = await Promise.all([alicePromise, bobPromise]);

      expect(room.status).toBe(MatchStatus.COMPLETED);
      expect(room.resolution?.verdict).toBe(ResultVerdict.DRAW);
      expect(room.resolution?.reason).toContain('draw window');
    });

    it('awards victory to first solver if second solver is outside 500ms window', async () => {
      const fastRoomManager = new BattleRoomManager({
        judge: mockJudge,
        drawWindowMs: 200, // 200ms for fast test execution
      });

      const room = fastRoomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      mockJudge.evaluateSubmission.mockResolvedValueOnce({
        id: 'sub-alice',
        status: SubmissionStatus.ACCEPTED,
        passedCount: twoSumProblem.hiddenCases.length,
        totalCount: twoSumProblem.hiddenCases.length,
      });

      // Alice submits and draw timer expires
      const aliceRes = await fastRoomManager.submitCode(room.id, 'alice', {
        languageId: 63,
        sourceCode: 'function twoSum() {}',
        idempotencyKey: 'key-alice',
      });

      expect(aliceRes.matchEnded).toBe(true);
      expect(aliceRes.summary?.verdict).toBe(ResultVerdict.PLAYER_A_WIN);
      expect(aliceRes.summary?.winnerId).toBe('alice');

      fastRoomManager.clear();
    });
  });

  // ==========================================
  // 5. Buzzer-Beater Handling & Judging Grace Cutoff (No Runtime Tie-Breakers)
  // ==========================================
  describe('5. Buzzer-Beater Handling & Judging Grace Cutoff', () => {
    let roomManager: BattleRoomManager;

    beforeEach(() => {
      roomManager = new BattleRoomManager({
        judgingGraceSec: 0.1, // 100ms for fast test execution
      });
    });

    afterEach(() => {
      roomManager.clear();
    });

    it('awards win to player with higher hidden test pass count at timeout', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 1200, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 1200, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // Alice passed 8 tests, Bob passed 5 tests
      room.playerA.passedCount = 8;
      room.playerB.passedCount = 5;

      const summary = await roomManager.handleTimeout(room);

      expect(summary.verdict).toBe(ResultVerdict.PLAYER_A_WIN);
      expect(summary.winnerId).toBe('alice');
      expect(summary.reason).toContain('passed more hidden tests (8 vs 5)');
    });

    it('strictly declares DRAW when test pass count is equal; runtime is BANNED as tie-breaker', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 1200, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 1200, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // Equal test pass count
      room.playerA.passedCount = 7;
      room.playerB.passedCount = 7;

      const summary = await roomManager.handleTimeout(room);

      expect(summary.verdict).toBe(ResultVerdict.DRAW);
      expect(summary.winnerId).toBeNull();
      expect(summary.reason).toContain('Official DRAW');
    });
  });

  // ==========================================
  // 6. Server-Authoritative Clock & 60s Reconnect Grace Engine
  // ==========================================
  describe('6. Server-Authoritative Clock & 60s Reconnect Grace Engine (PRD 8.1)', () => {
    let roomManager: BattleRoomManager;

    beforeEach(() => {
      roomManager = new BattleRoomManager({
        reconnectGraceSec: 0.2, // 200ms for fast test execution
      });
    });

    afterEach(() => {
      roomManager.clear();
    });

    it('authoritative clock never pauses and remaining player continues unimpeded', () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { timeLimitSec: 900 }
      );

      const initialDeadline = room.deadlineAt;
      const initialStarted = room.startedAt;

      // Alice disconnects
      roomManager.handleDisconnect('s1');
      expect(room.playerA.isConnected).toBe(false);

      // Authoritative deadline does NOT change / shift
      expect(room.deadlineAt).toBe(initialDeadline);
      expect(room.startedAt).toBe(initialStarted);

      // Bob is still connected and match remains ACTIVE
      expect(room.playerB.isConnected).toBe(true);
      expect(room.status).toBe(MatchStatus.ACTIVE);
    });

    it('restores full match state snapshot upon successful reconnection within grace period', () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      room.playerA.lastActiveCode = 'const myCode = 42;';
      room.playerA.passedCount = 4;

      // Alice disconnects
      roomManager.handleDisconnect('s1');
      expect(room.playerA.isConnected).toBe(false);

      // Alice reconnects with new socket 's1-new'
      const reconnectResult = roomManager.handleReconnect('alice', 's1-new');

      expect(reconnectResult.success).toBe(true);
      expect(room.playerA.isConnected).toBe(true);
      expect(room.playerA.socketId).toBe('s1-new');

      // Verify restored state snapshot
      const snapshot = reconnectResult.stateSnapshot;
      expect(snapshot.matchId).toBe(room.id);
      expect(snapshot.myCode).toBe('const myCode = 42;');
      expect(snapshot.myStats.passedCount).toBe(4);
      expect(snapshot.problem.slug).toBe(twoSumProblem.slug);
      expect(snapshot.timeRemainingSec).toBeGreaterThan(0);
    });

    it('triggers FORFEITED defeat if grace timer expires without reconnect', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 1200, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 1200, mmr: 1200 }
      );

      roomManager.handleDisconnect('s1');

      // Wait 300ms for 200ms grace timer to fire
      await new Promise((r) => setTimeout(r, 300));

      expect(room.status).toBe(MatchStatus.FORFEITED);
      expect(room.resolution?.verdict).toBe(ResultVerdict.PLAYER_B_WIN);
      expect(room.resolution?.winnerId).toBe('bob');
      expect(room.resolution?.reason).toContain('reconnect grace period');
    });
  });

  // ==========================================
  // 7. Anti-Cheat 3-Strike Ledger & Telemetry (PRD Section 7)
  // ==========================================
  describe('7. Anti-Cheat 3-Strike Ledger & Telemetry', () => {
    let antiCheat: AntiCheatService;
    const matchId = 'match-ac-1';
    const userId = 'user-cheater';

    beforeEach(() => {
      antiCheat = new AntiCheatService();
    });

    afterEach(() => {
      antiCheat.clear();
    });

    it('logs WINDOW_BLUR as telemetry only and strictly issues NO STRIKES', () => {
      const res = antiCheat.recordTelemetry(matchId, userId, 'WINDOW_BLUR', { blurDurationMs: 1500 });
      expect(res.action).toBe('NONE');
      expect(res.strikeCount).toBe(0);
      expect(antiCheat.getStrikes(matchId, userId)).toBe(0);

      const logs = antiCheat.getTelemetry(matchId);
      expect(logs).toHaveLength(1);
      expect(logs[0].eventType).toBe('WINDOW_BLUR');
    });

    it('debounces EXTERNAL_PASTE_ATTEMPT to max 1 strike per 5 seconds', () => {
      const now = 1000000;

      // First paste -> Strike 1
      const strike1 = antiCheat.recordTelemetry(matchId, userId, 'EXTERNAL_PASTE_ATTEMPT', {}, now);
      expect(strike1.strikeCount).toBe(1);
      expect(strike1.action).toBe('WARNING');
      expect(strike1.debounced).toBe(false);

      // Second paste 2 seconds later -> Debounced!
      const debounced = antiCheat.recordTelemetry(matchId, userId, 'EXTERNAL_PASTE_ATTEMPT', {}, now + 2000);
      expect(debounced.strikeCount).toBe(1);
      expect(debounced.action).toBe('NONE');
      expect(debounced.debounced).toBe(true);

      // Third paste 6 seconds later -> Strike 2
      const strike2 = antiCheat.recordTelemetry(matchId, userId, 'EXTERNAL_PASTE_ATTEMPT', {}, now + 6000);
      expect(strike2.strikeCount).toBe(2);
      expect(strike2.action).toBe('FREEZE_5S');
    });

    it('triggers technical forfeit on 3rd external paste strike', () => {
      const now = 1000000;
      antiCheat.recordTelemetry(matchId, userId, 'EXTERNAL_PASTE_ATTEMPT', {}, now);
      antiCheat.recordTelemetry(matchId, userId, 'EXTERNAL_PASTE_ATTEMPT', {}, now + 6000);
      const strike3 = antiCheat.recordTelemetry(matchId, userId, 'EXTERNAL_PASTE_ATTEMPT', {}, now + 12000);

      expect(strike3.strikeCount).toBe(3);
      expect(strike3.action).toBe('FORFEIT');
      expect(strike3.isForfeit).toBe(true);
      expect(antiCheat.getStrikes(matchId, userId)).toBe(3);
    });
  });

  // ==========================================
  // 8. Live Socket.IO Event Integration
  // ==========================================
  describe('8. Live Socket.IO Event Integration', () => {
    let testServer: http.Server;
    let serverPort: number;
    let clientA: ClientSocketType;
    let clientB: ClientSocketType;

    beforeEach(async () => {
      matchmakerService.clear();
      battleRoomManager.clear();
      antiCheatService.clear();

      testServer = http.createServer();
      io.attach(testServer);

      await new Promise<void>((resolve) => {
        testServer.listen(0, () => {
          const addr = testServer.address() as any;
          serverPort = addr.port;
          resolve();
        });
      });
    });

    afterEach(async () => {
      if (clientA?.connected) clientA.disconnect();
      if (clientB?.connected) clientB.disconnect();

      await new Promise<void>((resolve) => {
        testServer.close(() => resolve());
      });
    });

    it('completes matchmaking, match start, and private room via live sockets', async () => {
      const serverUrl = `http://localhost:${serverPort}`;

      clientA = ClientSocket(serverUrl, { transports: ['websocket'] });
      clientB = ClientSocket(serverUrl, { transports: ['websocket'] });

      await new Promise<void>((resolve) => {
        let connectedCount = 0;
        const check = () => {
          connectedCount++;
          if (connectedCount === 2) resolve();
        };
        clientA.on('connect', check);
        clientB.on('connect', check);
      });

      // Track match start event
      let matchStartReceived = false;
      let receivedMatchId = '';

      clientA.on(SOCKET_EVENTS.MATCH_START, (data: any) => {
        matchStartReceived = true;
        receivedMatchId = data.matchId;
        expect(data.problem).toBeDefined();
        // Confidentiality check: zero hidden cases transmitted!
        expect(data.problem.hiddenCases).toBeUndefined();
      });

      // Join queue
      clientA.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        userId: 'socket-alice',
        username: 'SocketAlice',
        mmr: 1200,
        trophies: 100,
      });

      clientB.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        userId: 'socket-bob',
        username: 'SocketBob',
        mmr: 1220,
        trophies: 120,
      });

      // Allow queue processing
      await new Promise((r) => setTimeout(r, 600));

      expect(matchStartReceived).toBe(true);
      expect(receivedMatchId).toBeTruthy();

      // Test typing indicator
      let opponentStatusReceived = false;
      clientB.on(SOCKET_EVENTS.OPPONENT_STATUS, (status: any) => {
        if (status.isTyping) {
          opponentStatusReceived = true;
        }
      });

      clientA.emit(SOCKET_EVENTS.TYPING_INDICATOR, {
        matchId: receivedMatchId,
        isTyping: true,
      });

      await new Promise((r) => setTimeout(r, 200));
      expect(opponentStatusReceived).toBe(true);
    });

    it('wires anti-cheat warnings and technical forfeit over live socket', async () => {
      const serverUrl = `http://localhost:${serverPort}`;

      clientA = ClientSocket(serverUrl, { transports: ['websocket'] });
      await new Promise<void>((resolve) => clientA.on('connect', resolve));

      const room = battleRoomManager.createRoom(
        { userId: 'cheat-user', username: 'CheatUser', socketId: clientA.id!, trophies: 500, mmr: 1200 },
        { userId: 'fair-user', username: 'FairUser', socketId: 'sock-fair', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      let actionReceived: any = null;
      clientA.on(SOCKET_EVENTS.ANTI_CHEAT_ACTION, (act: any) => {
        actionReceived = act;
      });

      // Dispatch paste telemetry
      clientA.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId: room.id,
        eventType: 'EXTERNAL_PASTE_ATTEMPT',
      });

      await new Promise((r) => setTimeout(r, 200));
      expect(actionReceived).toBeDefined();
      expect(actionReceived.strikeCount).toBe(1);
      expect(actionReceived.action).toBe('WARNING');
    });
  });

  // ==========================================
  // 9. Review Fixes: Timers, Persistence, Socket Auth, Single match_ended & Rate Limiting
  // ==========================================
  describe('9. Review Fixes: Timers, Persistence, Socket Auth, Single match_ended & Rate Limiting', () => {
    let mockDb: any;
    let roomManager: BattleRoomManager;

    beforeEach(() => {
      mockDb = {
        match: {
          create: vi.fn().mockResolvedValue({ id: 'mock-match' }),
          findUnique: vi.fn().mockResolvedValue(null),
          update: vi.fn().mockResolvedValue({ id: 'mock-match' }),
        },
        user: {
          update: vi.fn().mockResolvedValue({ id: 'mock-user' }),
        },
        $transaction: vi.fn().mockImplementation(async (callback: any) => {
          return callback(mockDb);
        }),
      };

      roomManager = new BattleRoomManager({
        judgingGraceSec: 0.05,
        dbClient: mockDb,
      });
    });

    afterEach(() => {
      roomManager.clear();
      battleRoomManager.clear();
      matchmakerService.clear();
    });

    it('schedules deadlineTimer on room creation and cleans up on clear()', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem, timeLimitSec: 0.1 }
      );

      expect(room.deadlineTimer).not.toBeNull();
      roomManager.clear();
      expect(roomManager.getRoom(room.id)).toBeUndefined();
    });

    it('triggers handleTimeout automatically when deadlineTimer expires', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem, timeLimitSec: 0.1 }
      );

      room.playerA.passedCount = 5;
      room.playerB.passedCount = 2;

      // Wait for deadline timer (100ms) + judging grace (50ms) + margin
      await new Promise((r) => setTimeout(r, 250));

      expect(room.status).toBe(MatchStatus.COMPLETED);
      expect(room.resolution?.verdict).toBe(ResultVerdict.PLAYER_A_WIN);
      expect(room.resolution?.winnerId).toBe('alice');
      expect(room.deadlineTimer).toBeNull();
    });

    it('rejects submission and triggers handleTimeout when submitted past deadline', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem, timeLimitSec: 10 }
      );

      // Artificially simulate that deadline is in the past
      room.deadlineAt = Date.now() - 1000;

      await expect(
        roomManager.submitCode(room.id, 'alice', {
          languageId: 63,
          sourceCode: 'console.log("too late")',
          idempotencyKey: 'late-sub-1',
        })
      ).rejects.toThrow('Match deadline has expired');

      expect(room.status).toBe(MatchStatus.JUDGING);
    });

    it('persists match record to database upon creation', async () => {
      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // Allow microtask queue to run persistMatchRecord
      await new Promise((r) => setTimeout(r, 20));

      expect(mockDb.match.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            id: room.id,
            playerAId: 'alice',
            playerBId: 'bob',
            status: MatchStatus.ACTIVE,
          }),
        })
      );
    });

    it('ensures match row exists in BattleResolutionService before resolveMatchTransaction', async () => {
      const resolution = new BattleResolutionService();
      const p1: PlayerMatchProfile = {
        userId: 'u1',
        username: 'User1',
        trophies: 1000,
        mmr: 1200,
        passedCount: 10,
        totalCount: 10,
        submissionCount: 1,
        strikes: 0,
      };
      const p2: PlayerMatchProfile = {
        userId: 'u2',
        username: 'User2',
        trophies: 1000,
        mmr: 1200,
        passedCount: 5,
        totalCount: 10,
        submissionCount: 1,
        strikes: 0,
      };

      const summary = await resolution.resolveBattle({
        matchId: 'match-persist-test',
        playerA: p1,
        playerB: p2,
        problemId: 'two-sum',
        verdict: ResultVerdict.PLAYER_A_WIN,
        winnerId: 'u1',
        isRanked: true,
        dbClient: mockDb,
      });

      expect(summary.verdict).toBe(ResultVerdict.PLAYER_A_WIN);
      expect(mockDb.match.findUnique).toHaveBeenCalled();
      expect(mockDb.match.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            id: 'match-persist-test',
            playerAId: 'u1',
            playerBId: 'u2',
            problemId: 'two-sum',
            status: MatchStatus.ACTIVE,
          }),
        })
      );
    });

    it('prevents concurrent in-flight submissions for the same player', async () => {
      const slowJudge: any = {
        evaluateSubmission: vi.fn().mockImplementation(async () => {
          await new Promise((r) => setTimeout(r, 100));
          return {
            id: 'sub-1',
            status: SubmissionStatus.WRONG_ANSWER,
            passedCount: 0,
            totalCount: 10,
            runtimeMs: 50,
            memoryKb: 1000,
            errorMessage: null,
          };
        }),
      };

      const customManager = new BattleRoomManager({
        judge: slowJudge,
      });

      const room = customManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // Start first submission (in-flight)
      const sub1 = customManager.submitCode(room.id, 'alice', {
        languageId: 63,
        sourceCode: 'console.log(1)',
        idempotencyKey: 'sub-concurrent-1',
      });

      // Immediate second submission while sub1 is still in flight
      await expect(
        customManager.submitCode(room.id, 'alice', {
          languageId: 63,
          sourceCode: 'console.log(2)',
          idempotencyKey: 'sub-concurrent-2',
        })
      ).rejects.toThrow('A submission is already currently in progress');

      await sub1;
      customManager.clear();
    });

    it('enforces 5-second cooldown on consecutive submissions', async () => {
      const mockJudge: any = {
        evaluateSubmission: vi.fn().mockResolvedValue({
          id: 'sub-fast-1',
          status: SubmissionStatus.WRONG_ANSWER,
          passedCount: 0,
          totalCount: 10,
          runtimeMs: 50,
          memoryKb: 1000,
          errorMessage: null,
        }),
      };

      const customManager = new BattleRoomManager({
        judge: mockJudge,
      });

      const room = customManager.createRoom(
        { userId: 'cooldown-user', username: 'CooldownUser', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'other-user', username: 'OtherUser', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // First submission succeeds
      await customManager.submitCode(room.id, 'cooldown-user', {
        languageId: 63,
        sourceCode: 'console.log(1)',
        idempotencyKey: 'sub-cd-1',
      });

      // Immediate second submission should be blocked by cooldown
      await expect(
        customManager.submitCode(room.id, 'cooldown-user', {
          languageId: 63,
          sourceCode: 'console.log(2)',
          idempotencyKey: 'sub-cd-2',
        })
      ).rejects.toThrow(/cooldown/i);

      customManager.clear();
    });

    it('rejects unauthorized socket and spoofed userId; emits match_ended only once', async () => {
      const testServer = http.createServer();
      io.attach(testServer);

      let port: number;
      await new Promise<void>((resolve) => {
        testServer.listen(0, () => {
          port = (testServer.address() as any).port;
          resolve();
        });
      });

      const serverUrl = `http://localhost:${port!}`;
      const clientA = ClientSocket(serverUrl, { transports: ['websocket'] });
      const clientB = ClientSocket(serverUrl, { transports: ['websocket'] });
      const clientUnauthorized = ClientSocket(serverUrl, { transports: ['websocket'] });

      await new Promise<void>((resolve) => {
        let connected = 0;
        const check = () => {
          connected++;
          if (connected === 3) resolve();
        };
        clientA.on('connect', check);
        clientB.on('connect', check);
        clientUnauthorized.on('connect', check);
      });

      const room = battleRoomManager.createRoom(
        { userId: 'pA', username: 'PlayerA', socketId: clientA.id!, trophies: 500, mmr: 1200 },
        { userId: 'pB', username: 'PlayerB', socketId: clientB.id!, trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      // Join socket rooms
      const sA = io.sockets.sockets.get(clientA.id!);
      const sB = io.sockets.sockets.get(clientB.id!);
      if (sA) sA.join(`match:${room.id}`);
      if (sB) sB.join(`match:${room.id}`);

      // 1. Unauthorized socket attempting submission
      let unauthSubmitError: any = null;
      clientUnauthorized.on('error', (err: any) => {
        unauthSubmitError = err;
      });

      clientUnauthorized.emit(SOCKET_EVENTS.SUBMIT_CODE, {
        matchId: room.id,
        languageId: 63,
        sourceCode: 'console.log("hacker")',
        idempotencyKey: 'hack-1',
      });

      await new Promise((r) => setTimeout(r, 100));
      expect(unauthSubmitError?.message).toContain('Unauthorized');

      // 2. Unauthorized socket attempting telemetry
      let unauthTelemetryError: any = null;
      clientUnauthorized.off('error');
      clientUnauthorized.on('error', (err: any) => {
        unauthTelemetryError = err;
      });

      clientUnauthorized.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId: room.id,
        eventType: 'EXTERNAL_PASTE_ATTEMPT',
      });

      await new Promise((r) => setTimeout(r, 100));
      expect(unauthTelemetryError?.message).toContain('Unauthorized');

      // 3. Unauthorized socket attempting typing indicator
      let unauthTypingError: any = null;
      clientUnauthorized.off('error');
      clientUnauthorized.on('error', (err: any) => {
        unauthTypingError = err;
      });

      clientUnauthorized.emit(SOCKET_EVENTS.TYPING_INDICATOR, {
        matchId: room.id,
        isTyping: true,
      });

      await new Promise((r) => setTimeout(r, 100));
      expect(unauthTypingError?.message).toContain('Unauthorized');

      // 4. Verify match_ended is emitted exactly ONCE upon match completion
      let matchEndedCount = 0;
      clientA.on(SOCKET_EVENTS.MATCH_ENDED, () => {
        matchEndedCount++;
      });

      await battleRoomManager.resolveForfeit(room, 'pB', 'Player B surrendered');
      await new Promise((r) => setTimeout(r, 150));

      expect(matchEndedCount).toBe(1);

      clientA.disconnect();
      clientB.disconnect();
      clientUnauthorized.disconnect();
      await new Promise<void>((resolve) => testServer.close(() => resolve()));
    });
  });

  // ==========================================
  // 10. Completed Battle Room Eviction & Memory Reclaim
  // ==========================================
  describe('10. Completed Battle Room Eviction & Memory Reclaim', () => {
    let mockDb: any;

    beforeEach(() => {
      mockDb = {
        match: {
          create: vi.fn().mockResolvedValue({ id: 'm1' }),
          update: vi.fn().mockResolvedValue({ id: 'm1' }),
          findUnique: vi.fn().mockResolvedValue(null),
        },
        user: {
          update: vi.fn().mockResolvedValue({}),
        },
        $transaction: vi.fn().mockImplementation(async (callback: any) => {
          return callback(mockDb);
        }),
      };
    });

    it('schedules delayed eviction timer upon match finalization', async () => {
      const roomManager = new BattleRoomManager({
        dbClient: mockDb,
        evictionDelayMs: 50, // Short delay for test
      });

      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      expect(roomManager.getRoom(room.id)).toBeDefined();
      expect(room.evictionTimer).toBeUndefined();

      // Finalize match via forfeit
      await roomManager.resolveForfeit(room, 'bob', 'Bob forfeited');

      expect(room.status).toBe(MatchStatus.FORFEITED);
      expect(room.evictionTimer).toBeDefined();

      // Wait for 50ms eviction timer to fire
      await new Promise((r) => setTimeout(r, 80));

      // Room and user/socket mappings must now be evicted
      expect(roomManager.getRoom(room.id)).toBeUndefined();
      expect(roomManager.getRoomByUserId('alice')).toBeUndefined();
      expect(roomManager.getRoomByUserId('bob')).toBeUndefined();
      expect(roomManager.getRoomBySocketId('s1')).toBeUndefined();
      expect(roomManager.getRoomBySocketId('s2')).toBeUndefined();
    });

    it('cancels pending eviction timers on clear()', async () => {
      const roomManager = new BattleRoomManager({
        dbClient: mockDb,
        evictionDelayMs: 60000, // 1 minute
      });

      const room = roomManager.createRoom(
        { userId: 'alice', username: 'Alice', socketId: 's1', trophies: 500, mmr: 1200 },
        { userId: 'bob', username: 'Bob', socketId: 's2', trophies: 500, mmr: 1200 },
        { problem: twoSumProblem }
      );

      await roomManager.resolveForfeit(room, 'bob', 'Bob forfeited');
      expect(room.evictionTimer).toBeDefined();

      roomManager.clear();
      expect(roomManager.getRoom(room.id)).toBeUndefined();
    });
  });
});
