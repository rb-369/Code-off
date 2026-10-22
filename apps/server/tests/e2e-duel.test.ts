// ==========================================
// Code Off - Task 6 End-to-End Duel Validation
// Multi-Client Socket.IO Battle Integration Suite
// ==========================================

import { describe, it, expect, beforeEach, afterEach, afterAll } from 'vitest';
import http from 'http';
import { io as ClientSocket, Socket as ClientSocketType } from 'socket.io-client';
import {
  GameMode,
  MatchStatus,
  ResultVerdict,
  SubmissionStatus,
  SOCKET_EVENTS,
} from '@code-off/shared';
import { SEED_PROBLEMS, ProblemSeedData } from '@code-off/db';
import {
  app,
  io,
  matchmakerService,
  battleRoomManager,
  antiCheatService,
  battleSockets,
  ALLOWED_LANGUAGES,
} from '../src/index';

describe('Task 6: End-to-End Multi-Client Duel Validation & System Polish', () => {
  let testServer: http.Server;
  let serverPort: number;
  const activeClients: ClientSocketType[] = [];

  const twoSumProblem: ProblemSeedData = SEED_PROBLEMS.find((p) => p.slug === 'two-sum')!;

  // Correct JavaScript Two Sum solution
  const correctTwoSumJs = `
function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (map.has(diff)) {
      return [map.get(diff), i];
    }
    map.set(nums[i], i);
  }
  return [];
}
`;

  beforeEach(async () => {
    matchmakerService.clear();
    battleRoomManager.clear();
    antiCheatService.clear();

    testServer = http.createServer(app);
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
    for (const client of activeClients) {
      if (client.connected) {
        client.disconnect();
      }
    }
    activeClients.length = 0;

    await new Promise<void>((resolve) => {
      testServer.close(() => resolve());
    });
  });

  afterAll(() => {
    battleSockets.cleanup();
  });

  /**
   * Helper to instantiate and connect a headless Socket.IO client.
   */
  async function connectClient(): Promise<ClientSocketType> {
    const client = ClientSocket(`http://localhost:${serverPort}`, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    activeClients.push(client);

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Socket connection timed out')), 4000);
      client.on('connect', () => {
        clearTimeout(timer);
        resolve();
      });
      client.on('connect_error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    return client;
  }

  /**
   * Helper to wait for a specific socket event with a timeout.
   */
  function waitForEvent<T = any>(
    socket: ClientSocketType,
    eventName: string,
    timeoutMs = 6000
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timeout waiting for event '${eventName}' after ${timeoutMs}ms`));
      }, timeoutMs);

      socket.once(eventName, (data: T) => {
        clearTimeout(timer);
        resolve(data);
      });
    });
  }

  // ==========================================
  // Scenario 1: Standard 1v1 Victory Flow
  // ==========================================
  describe('Scenario 1: Standard 1v1 Victory Flow (PRD 4.1 & 5.1)', () => {
    it('executes full duel: matchmaking -> typing -> JS accepted solution -> authoritatively ranked victory', async () => {
      const client1 = await connectClient();
      const client2 = await connectClient();

      const p1User = {
        userId: 'user-bitbrawler-1001',
        username: 'BitBrawler#1001',
        mmr: 1200,
        trophies: 350,
      };

      const p2User = {
        userId: 'user-codeninja-2002',
        username: 'CodeNinja#2002',
        mmr: 1200,
        trophies: 350,
      };

      // Set up match start listeners
      const matchStartPromise1 = waitForEvent(client1, SOCKET_EVENTS.MATCH_START);
      const matchStartPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_START);

      // 1. Both emit JOIN_QUEUE with preferred problem Two Sum
      client1.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p1User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      client2.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p2User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      const [matchStart1, matchStart2] = await Promise.all([matchStartPromise1, matchStartPromise2]);

      // Verify MATCH_START payload
      expect(matchStart1.matchId).toBeDefined();
      expect(matchStart1.matchId).toBe(matchStart2.matchId);
      const matchId = matchStart1.matchId;

      expect(matchStart1.playerA.userId).toBe(p1User.userId);
      expect(matchStart1.playerA.username).toBe(p1User.username);
      expect(matchStart1.playerB.userId).toBe(p2User.userId);
      expect(matchStart1.playerB.username).toBe(p2User.username);

      // Verify public problem statement: confidential hidden test cases are stripped
      expect(matchStart1.problem.slug).toBe('two-sum');
      expect(matchStart1.problem.title).toBe('Two Sum');
      expect(matchStart1.problem.sampleCases).toBeDefined();
      expect(matchStart1.problem.sampleCases.length).toBeGreaterThan(0);
      expect((matchStart1.problem as any).hiddenCases).toBeUndefined();

      // 2. Client 1 emits TYPING_INDICATOR; Client 2 receives OPPONENT_STATUS with isTyping: true
      const typingPromise = waitForEvent(client2, SOCKET_EVENTS.OPPONENT_STATUS);
      client1.emit(SOCKET_EVENTS.TYPING_INDICATOR, {
        matchId,
        isTyping: true,
      });

      const typingStatus = await typingPromise;
      expect(typingStatus.userId).toBe(p1User.userId);
      expect(typingStatus.isTyping).toBe(true);

      // 3. Client 1 submits correct JavaScript solution for Two Sum
      // Track event order: SUBMISSION_UPDATE must arrive before MATCH_ENDED
      const receivedEvents: { event: string; timestamp: number; payload: any }[] = [];

      client1.on(SOCKET_EVENTS.SUBMISSION_UPDATE, (payload) => {
        receivedEvents.push({ event: SOCKET_EVENTS.SUBMISSION_UPDATE, timestamp: Date.now(), payload });
      });

      client1.on(SOCKET_EVENTS.MATCH_ENDED, (payload) => {
        receivedEvents.push({ event: SOCKET_EVENTS.MATCH_ENDED, timestamp: Date.now(), payload });
      });

      const matchEndedPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_ENDED);

      client1.emit(SOCKET_EVENTS.SUBMIT_CODE, {
        matchId,
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: correctTwoSumJs,
        idempotencyKey: `sub-e2e-win-${Date.now()}`,
      });

      // Await match termination on Client 2
      const matchSummary2 = await matchEndedPromise2;

      // Allow event buffer to settle
      await new Promise((r) => setTimeout(r, 100));

      // 4. Verify SUBMISSION_UPDATE followed by MATCH_ENDED
      const subUpdateEvent = receivedEvents.find((e) => e.event === SOCKET_EVENTS.SUBMISSION_UPDATE);
      const matchEndEvent = receivedEvents.find((e) => e.event === SOCKET_EVENTS.MATCH_ENDED);

      expect(subUpdateEvent).toBeDefined();
      expect(matchEndEvent).toBeDefined();
      expect(subUpdateEvent!.timestamp).toBeLessThanOrEqual(matchEndEvent!.timestamp);

      // Verify submission evaluation: 100% test cases passed (ACCEPTED)
      const subResult = subUpdateEvent!.payload;
      expect(subResult.status).toBe(SubmissionStatus.ACCEPTED);
      expect(subResult.passedCount).toBe(twoSumProblem.sampleCases.length + twoSumProblem.hiddenCases.length);
      expect(subResult.totalCount).toBe(subResult.passedCount);
      expect(subResult.failedCaseIndex).toBeNull();
      expect(subResult.compilerOutput).toBeNull();

      // 5. Verify authoritative match resolution summary
      const summary1 = matchEndEvent!.payload;
      expect(summary1.matchId).toBe(matchId);
      expect(summary1.winnerId).toBe(p1User.userId);
      expect(summary1.verdict).toBe(ResultVerdict.PLAYER_A_WIN);

      // Authoritative trophy delta with rank tier protection:
      // Novice/Bronze tier (< 500 trophies): win = +32, loss = -5 (instead of standard -15/-20)
      expect(summary1.p1TrophyDelta).toBe(32);
      expect(summary1.p2TrophyDelta).toBe(-5);
      expect(summary1.p1NewTrophies).toBe(p1User.trophies + 32);
      expect(summary1.p2NewTrophies).toBe(p2User.trophies - 5);
      expect(summary1.p1NewMmr).toBeGreaterThan(p1User.mmr);
      expect(summary1.p2NewMmr).toBeLessThan(p2User.mmr);

      // Client 2 received identical authoritative summary
      expect(matchSummary2.winnerId).toBe(p1User.userId);
      expect(matchSummary2.verdict).toBe(ResultVerdict.PLAYER_A_WIN);
      expect(matchSummary2.p1TrophyDelta).toBe(32);
      expect(matchSummary2.p2TrophyDelta).toBe(-5);
    });
  });

  // ==========================================
  // Scenario 2: Configurable 500ms Draw Window Flow
  // ==========================================
  describe('Scenario 2: Configurable 500ms Draw Window Flow (PRD 4.1.2)', () => {
    it('declares official DRAW when both players submit accepted solutions within 300ms', async () => {
      const client1 = await connectClient();
      const client2 = await connectClient();

      const p1User = {
        userId: 'user-draw-p1',
        username: 'DrawPlayerOne',
        mmr: 1300,
        trophies: 600,
      };

      const p2User = {
        userId: 'user-draw-p2',
        username: 'DrawPlayerTwo',
        mmr: 1300,
        trophies: 600,
      };

      const startPromise1 = waitForEvent(client1, SOCKET_EVENTS.MATCH_START);
      const startPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_START);

      client1.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p1User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      client2.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p2User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      const [start1] = await Promise.all([startPromise1, startPromise2]);
      const matchId = start1.matchId;

      const p1SubUpdatePromise = waitForEvent(client1, SOCKET_EVENTS.SUBMISSION_UPDATE);
      const p2SubUpdatePromise = waitForEvent(client2, SOCKET_EVENTS.SUBMISSION_UPDATE);
      const matchEndPromise1 = waitForEvent(client1, SOCKET_EVENTS.MATCH_ENDED);
      const matchEndPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_ENDED);

      // Client 1 submits accepted solution
      client1.emit(SOCKET_EVENTS.SUBMIT_CODE, {
        matchId,
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: correctTwoSumJs,
        idempotencyKey: `draw-sub-1-${Date.now()}`,
      });

      // Client 2 submits accepted solution within 100ms (< 300ms, well within 500ms draw window)
      await new Promise((r) => setTimeout(r, 100));

      client2.emit(SOCKET_EVENTS.SUBMIT_CODE, {
        matchId,
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: correctTwoSumJs,
        idempotencyKey: `draw-sub-2-${Date.now()}`,
      });

      const [subResult1, subResult2, summary1, summary2] = await Promise.all([
        p1SubUpdatePromise,
        p2SubUpdatePromise,
        matchEndPromise1,
        matchEndPromise2,
      ]);

      // Both submissions were accepted
      expect(subResult1.status).toBe(SubmissionStatus.ACCEPTED);
      expect(subResult2.status).toBe(SubmissionStatus.ACCEPTED);

      // Server activates 500ms draw window and resolves with DRAW verdict
      expect(summary1.verdict).toBe(ResultVerdict.DRAW);
      expect(summary1.winnerId).toBeNull();
      expect(summary2.verdict).toBe(ResultVerdict.DRAW);
      expect(summary2.winnerId).toBeNull();

      // In a draw, neither player loses trophies; both receive positive adjustment (+10)
      expect(summary1.p1TrophyDelta).toBeGreaterThanOrEqual(0);
      expect(summary1.p2TrophyDelta).toBeGreaterThanOrEqual(0);
      expect(summary1.p1TrophyDelta).toBe(10);
      expect(summary1.p2TrophyDelta).toBe(10);
      expect(summary1.p1NewTrophies).toBe(p1User.trophies + 10);
      expect(summary1.p2NewTrophies).toBe(p2User.trophies + 10);
    });
  });

  // ==========================================
  // Scenario 3: Authoritative Clock & Reconnection Flow
  // ==========================================
  describe('Scenario 3: Authoritative Clock & Reconnection Flow (PRD 8.1)', () => {
    it('maintains unpausing server match clock during disconnect and restores complete state on reconnect', async () => {
      const client1 = await connectClient();
      const client2 = await connectClient();

      const p1User = {
        userId: 'user-recon-p1',
        username: 'StableHero',
        mmr: 1200,
        trophies: 400,
      };

      const p2User = {
        userId: 'user-recon-p2',
        username: 'LaggyOpponent',
        mmr: 1200,
        trophies: 400,
      };

      const startPromise1 = waitForEvent(client1, SOCKET_EVENTS.MATCH_START);
      const startPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_START);

      client1.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p1User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      client2.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p2User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      const [startData] = await Promise.all([startPromise1, startPromise2]);
      const matchId = startData.matchId;
      const initialDeadlineAt = startData.deadlineAt;

      // 1. Client 2 disconnects abruptly
      const oppStatusPromise = waitForEvent(client1, SOCKET_EVENTS.OPPONENT_STATUS);
      client2.disconnect();

      // Client 1 receives OPPONENT_STATUS indicating opponent is disconnected
      const oppDisconnectStatus = await oppStatusPromise;
      expect(oppDisconnectStatus.userId).toBe(p2User.userId);
      expect(oppDisconnectStatus.isConnected).toBe(false);
      expect(oppDisconnectStatus.remainingGraceSec).toBe(60);

      // 2. Authoritative unpausing clock verification:
      // Wait 300ms and verify deadline has NOT paused or shifted
      await new Promise((r) => setTimeout(r, 300));
      const activeRoom = battleRoomManager.getRoom(matchId);
      expect(activeRoom).toBeDefined();
      expect(activeRoom!.deadlineAt).toBe(initialDeadlineAt);
      expect(activeRoom!.status).toBe(MatchStatus.ACTIVE);

      // 3. Client 2 reconnects via RECONNECT_ATTEMPT within 60s grace period
      const client2Reconnect = await connectClient();

      const reconnectSuccessPromise = waitForEvent(client2Reconnect, SOCKET_EVENTS.RECONNECT_SUCCESS);
      const stateSyncPromise = waitForEvent(client2Reconnect, SOCKET_EVENTS.STATE_SYNC);
      const client1NotifiedPromise = waitForEvent(client1, SOCKET_EVENTS.OPPONENT_STATUS);

      client2Reconnect.emit(SOCKET_EVENTS.RECONNECT_ATTEMPT, {
        userId: p2User.userId,
      });

      const [snapshot, stateSync, oppReconnectedStatus] = await Promise.all([
        reconnectSuccessPromise,
        stateSyncPromise,
        client1NotifiedPromise,
      ]);

      // Complete state synchronization payload checks
      expect(snapshot.matchId).toBe(matchId);
      expect(snapshot.status).toBe(MatchStatus.ACTIVE);
      expect(snapshot.problem.slug).toBe('two-sum');
      expect(snapshot.timeRemainingSec).toBeGreaterThan(0);
      expect(snapshot.timeRemainingSec).toBeLessThanOrEqual(startData.timeLimitSec);
      expect(snapshot.opponentStatus.userId).toBe(p1User.userId);
      expect(snapshot.opponentStatus.isConnected).toBe(true);
      expect(stateSync.matchId).toBe(matchId);

      // Client 1 notified that opponent reconnected
      expect(oppReconnectedStatus.userId).toBe(p2User.userId);
      expect(oppReconnectedStatus.isConnected).toBe(true);

      // 4. Verify battle proceeds unimpeded after reconnection
      const typingPromise = waitForEvent(client1, SOCKET_EVENTS.OPPONENT_STATUS);
      client2Reconnect.emit(SOCKET_EVENTS.TYPING_INDICATOR, {
        matchId,
        isTyping: true,
      });

      const typingStatus = await typingPromise;
      expect(typingStatus.userId).toBe(p2User.userId);
      expect(typingStatus.isTyping).toBe(true);

      // Client 2 submits correct solution and wins the match
      const p2MatchEndPromise = waitForEvent(client2Reconnect, SOCKET_EVENTS.MATCH_ENDED);
      client2Reconnect.emit(SOCKET_EVENTS.SUBMIT_CODE, {
        matchId,
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: correctTwoSumJs,
        idempotencyKey: `recon-win-${Date.now()}`,
      });

      const finalSummary = await p2MatchEndPromise;
      expect(finalSummary.winnerId).toBe(p2User.userId);
      expect(finalSummary.verdict).toBe(ResultVerdict.PLAYER_B_WIN);
    }, 15000);
  });

  // ==========================================
  // Scenario 4: Anti-Cheat Telemetry & Strike Escalation
  // ==========================================
  describe('Scenario 4: Anti-Cheat Telemetry & Strike Escalation (PRD 7.1)', () => {
    it('logs WINDOW_BLUR with 0 strikes; escalates 3 debounced EXTERNAL_PASTE_ATTEMPTs to technical forfeit defeat', async () => {
      // Set short debounce time (120ms) for high-speed deterministic test verification
      antiCheatService.setPasteDebounceMs(120);

      const client1 = await connectClient();
      const client2 = await connectClient();

      const p1User = {
        userId: 'user-cheater-p1',
        username: 'ScriptKiddie',
        mmr: 1200,
        trophies: 500,
      };

      const p2User = {
        userId: 'user-fair-p2',
        username: 'HonestCoder',
        mmr: 1200,
        trophies: 500,
      };

      const startPromise1 = waitForEvent(client1, SOCKET_EVENTS.MATCH_START);
      const startPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_START);

      client1.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p1User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      client2.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        ...p2User,
        mode: GameMode.CLASSIC_DUEL,
        isRanked: true,
        problemSlug: 'two-sum',
      });

      const [startData] = await Promise.all([startPromise1, startPromise2]);
      const matchId = startData.matchId;

      // 1. Emit WINDOW_BLUR: Telemetry is logged with zero strikes
      client1.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId,
        eventType: 'WINDOW_BLUR',
        details: { unfocusedAt: Date.now() },
      });

      await new Promise((r) => setTimeout(r, 60));

      const logs = antiCheatService.getTelemetry(matchId);
      expect(logs.some((l) => l.eventType === 'WINDOW_BLUR')).toBe(true);
      expect(antiCheatService.getStrikes(matchId, p1User.userId)).toBe(0);

      // 2. Strike 1: First external paste attempt
      const strike1Promise = waitForEvent(client1, SOCKET_EVENTS.ANTI_CHEAT_ACTION);
      client1.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId,
        eventType: 'EXTERNAL_PASTE_ATTEMPT',
        details: { pasteLength: 250 },
      });

      const strike1Action = await strike1Promise;
      expect(strike1Action.strikeCount).toBe(1);
      expect(strike1Action.action).toBe('WARNING');
      expect(antiCheatService.getStrikes(matchId, p1User.userId)).toBe(1);

      // Verify rapid paste within debounce window is ignored
      client1.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId,
        eventType: 'EXTERNAL_PASTE_ATTEMPT',
        details: { pasteLength: 100 },
      });
      await new Promise((r) => setTimeout(r, 50));
      expect(antiCheatService.getStrikes(matchId, p1User.userId)).toBe(1);

      // 3. Strike 2: After debounce window elapses
      await new Promise((r) => setTimeout(r, 80)); // Total > 120ms debounce

      const strike2Promise = waitForEvent(client1, SOCKET_EVENTS.ANTI_CHEAT_ACTION);
      client1.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId,
        eventType: 'EXTERNAL_PASTE_ATTEMPT',
        details: { pasteLength: 300 },
      });

      const strike2Action = await strike2Promise;
      expect(strike2Action.strikeCount).toBe(2);
      expect(strike2Action.action).toBe('FREEZE_5S');
      expect(antiCheatService.getStrikes(matchId, p1User.userId)).toBe(2);

      // 4. Strike 3: After debounce window elapses -> Technical Forfeit Defeat
      await new Promise((r) => setTimeout(r, 130));

      const strike3Promise = waitForEvent(client1, SOCKET_EVENTS.ANTI_CHEAT_ACTION);
      const matchEndPromise1 = waitForEvent(client1, SOCKET_EVENTS.MATCH_ENDED);
      const matchEndPromise2 = waitForEvent(client2, SOCKET_EVENTS.MATCH_ENDED);

      client1.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
        matchId,
        eventType: 'EXTERNAL_PASTE_ATTEMPT',
        details: { pasteLength: 500 },
      });

      const [strike3Action, matchEnd1, matchEnd2] = await Promise.all([
        strike3Promise,
        matchEndPromise1,
        matchEndPromise2,
      ]);

      expect(strike3Action.strikeCount).toBe(3);
      expect(strike3Action.action).toBe('FORFEIT');
      expect(strike3Action.isForfeit).toBe(true);
      expect(antiCheatService.getStrikes(matchId, p1User.userId)).toBe(3);

      // Technical forfeit resolution checks
      expect(matchEnd1.winnerId).toBe(p2User.userId);
      expect(matchEnd1.verdict).toBe(ResultVerdict.PLAYER_B_WIN);
      expect(matchEnd1.reason?.toLowerCase()).toContain('forfeit');
      expect(battleRoomManager.getRoom(matchId)?.status).toBe(MatchStatus.FORFEITED);

      expect(matchEnd2.winnerId).toBe(p2User.userId);
      expect(matchEnd2.verdict).toBe(ResultVerdict.PLAYER_B_WIN);
      expect(matchEnd2.reason?.toLowerCase()).toContain('forfeit');
    });
  });

  // ==========================================
  // Scenario 5: Private Friendly Lobby Flow
  // ==========================================
  describe('Scenario 5: Private Friendly Lobby Flow (PRD 5.2 & 5.3)', () => {
    it('creates and joins friendly custom match with room code; enforces 0 rating change', async () => {
      const hostClient = await connectClient();
      const guestClient = await connectClient();

      const hostUser = {
        userId: 'user-host-1',
        username: 'LobbyHost',
        trophies: 800,
        mmr: 1400,
        problemSlug: 'two-sum',
      };

      const guestUser = {
        userId: 'user-guest-2',
        username: 'LobbyGuest',
        trophies: 850,
        mmr: 1420,
      };

      const roomCreatedPromise = waitForEvent(hostClient, 'private_room_created');
      hostClient.emit(SOCKET_EVENTS.CREATE_PRIVATE_ROOM, hostUser);

      const { roomCode } = await roomCreatedPromise;
      expect(roomCode).toBeDefined();
      expect(roomCode.length).toBe(6);

      const hostStartPromise = waitForEvent(hostClient, SOCKET_EVENTS.MATCH_START);
      const guestStartPromise = waitForEvent(guestClient, SOCKET_EVENTS.MATCH_START);

      guestClient.emit(SOCKET_EVENTS.JOIN_PRIVATE_ROOM, {
        ...guestUser,
        roomCode,
      });

      const [hostStart] = await Promise.all([hostStartPromise, guestStartPromise]);
      expect(hostStart.isRanked).toBe(false);

      // Host submits solution and wins
      const matchEndedPromise = waitForEvent(hostClient, SOCKET_EVENTS.MATCH_ENDED);
      hostClient.emit(SOCKET_EVENTS.SUBMIT_CODE, {
        matchId: hostStart.matchId,
        languageId: ALLOWED_LANGUAGES.JAVASCRIPT,
        sourceCode: correctTwoSumJs,
        idempotencyKey: `friendly-sub-${Date.now()}`,
      });

      const summary = await matchEndedPromise;
      expect(summary.winnerId).toBe(hostUser.userId);
      // Friendly room guarantee: ZERO trophy and rating impact (PRD 5.2 / 5.3)
      expect(summary.p1TrophyDelta).toBe(0);
      expect(summary.p2TrophyDelta).toBe(0);
      expect(summary.p1NewTrophies).toBe(hostUser.trophies);
      expect(summary.p2NewTrophies).toBe(guestUser.trophies);
      expect(summary.p1NewMmr).toBe(hostUser.mmr);
      expect(summary.p2NewMmr).toBe(guestUser.mmr);
    });
  });
});
