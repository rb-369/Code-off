// ==========================================
// Code Off - Socket.IO Battle Arena Handler
// ==========================================

import { Server as SocketIOServer, Socket } from 'socket.io';
import {
  SOCKET_EVENTS,
  GameMode,
  SubmissionPayload,
} from '@code-off/shared';
import { matchmakerService, QueuePlayer } from '../services/matchmakerService';
import { battleRoomManager, BattleRoom, RoomPlayer } from '../services/battleRoomManager';
import { antiCheatService } from '../services/antiCheatService';
import { SEED_PROBLEMS } from '@code-off/db';

export function setupBattleSockets(io: SocketIOServer): {
  processMatchmakerQueue: () => void;
  cleanup: () => void;
} {
  // Wire up room manager event broadcaster to Socket.IO
  battleRoomManager.onBroadcast = (room, event, payload, recipientSocketId) => {
    if (recipientSocketId) {
      io.to(recipientSocketId).emit(event, payload);
    } else {
      io.to(`match:${room.id}`).emit(event, payload);
    }
  };

  /**
   * Scans queue and initiates matches for paired players.
   */
  const processMatchmakerQueue = () => {
    const matches = matchmakerService.findMatches();
    for (const [p1, p2] of matches) {
      const room = battleRoomManager.createRoom(
        {
          userId: p1.userId,
          username: p1.username,
          socketId: p1.socketId,
          trophies: p1.trophies,
          mmr: p1.mmr,
        },
        {
          userId: p2.userId,
          username: p2.username,
          socketId: p2.socketId,
          trophies: p2.trophies,
          mmr: p2.mmr,
        },
        {
          mode: p1.mode,
          isRanked: p1.isRanked,
          problem: p1.preferredProblem || p2.preferredProblem,
        }
      );

      const s1 = io.sockets.sockets.get(p1.socketId);
      const s2 = io.sockets.sockets.get(p2.socketId);
      if (s1) s1.join(`match:${room.id}`);
      if (s2) s2.join(`match:${room.id}`);

      const sanitizedProblem = battleRoomManager.sanitizeProblem(room.problem);
      const matchStartPayload = {
        matchId: room.id,
        mode: room.mode,
        isRanked: room.isRanked,
        problem: sanitizedProblem,
        startedAt: room.startedAt,
        deadlineAt: room.deadlineAt,
        timeLimitSec: room.timeLimitSec,
        playerA: {
          userId: p1.userId,
          username: p1.username,
          trophies: p1.trophies,
          mmr: p1.mmr,
        },
        playerB: {
          userId: p2.userId,
          username: p2.username,
          trophies: p2.trophies,
          mmr: p2.mmr,
        },
      };

      io.to(`match:${room.id}`).emit(SOCKET_EVENTS.MATCH_FOUND, matchStartPayload);
      io.to(`match:${room.id}`).emit(SOCKET_EVENTS.MATCH_START, matchStartPayload);
    }
  };

  // Run matchmaker queue cycle every 1 second
  const queueInterval = setInterval(processMatchmakerQueue, 1000);

  io.on('connection', (socket: Socket) => {
    // ------------------------------------------
    // 1. Matchmaking Queue Events
    // ------------------------------------------

    socket.on(SOCKET_EVENTS.JOIN_QUEUE, (payload: any) => {
      try {
        const userId = payload?.userId || socket.id;
        const username = payload?.username || `Fighter#${socket.id.substring(0, 4)}`;
        const mmr = typeof payload?.mmr === 'number' ? payload.mmr : 1200;
        const trophies = typeof payload?.trophies === 'number' ? payload.trophies : 0;
        const mode = payload?.mode || GameMode.CLASSIC_DUEL;
        const isRanked = payload?.isRanked !== undefined ? payload.isRanked : true;
        const preferredProblem = payload?.problemSlug
          ? SEED_PROBLEMS.find((p) => p.slug === payload.problemSlug)
          : payload?.preferredProblem;

        const player: QueuePlayer = {
          userId,
          username,
          socketId: socket.id,
          mmr,
          trophies,
          mode,
          isRanked,
          queuedAt: Date.now(),
          preferredProblem,
        };

        matchmakerService.enqueue(player);
        socket.emit(SOCKET_EVENTS.QUEUE_STATUS, matchmakerService.getQueueStatus(userId));

        // Immediately check if match can be created
        processMatchmakerQueue();
      } catch (err: any) {
        socket.emit('error', { message: err?.message || 'Failed to join queue' });
      }
    });

    socket.on(SOCKET_EVENTS.LEAVE_QUEUE, (payload: any) => {
      const userId = payload?.userId;
      if (userId) {
        matchmakerService.dequeue(userId);
      }
      socket.emit(SOCKET_EVENTS.QUEUE_STATUS, null);
    });

    socket.on(SOCKET_EVENTS.QUEUE_STATUS, (payload: any) => {
      const userId = payload?.userId;
      if (userId) {
        socket.emit(SOCKET_EVENTS.QUEUE_STATUS, matchmakerService.getQueueStatus(userId));
      }
    });

    // ------------------------------------------
    // 2. Private Friendly Custom Rooms
    // ------------------------------------------

    socket.on(SOCKET_EVENTS.CREATE_PRIVATE_ROOM, (payload: any) => {
      try {
        const userId = payload?.userId || socket.id;
        const username = payload?.username || `Host#${socket.id.substring(0, 4)}`;
        const mode = payload?.mode || GameMode.CLASSIC_DUEL;

        const preferredProblem = payload?.problemSlug
          ? SEED_PROBLEMS.find((p) => p.slug === payload.problemSlug)
          : payload?.preferredProblem;

        const host: QueuePlayer = {
          userId,
          username,
          socketId: socket.id,
          mmr: payload?.mmr || 1200,
          trophies: payload?.trophies || 0,
          mode,
          isRanked: false,
          queuedAt: Date.now(),
          preferredProblem,
        };

        const { roomCode } = matchmakerService.createPrivateRoom(host, mode);
        socket.join(`private_room:${roomCode}`);
        socket.emit('private_room_created', { roomCode });
      } catch (err: any) {
        socket.emit('error', { message: err?.message || 'Failed to create private room' });
      }
    });

    socket.on(SOCKET_EVENTS.JOIN_PRIVATE_ROOM, (payload: any) => {
      try {
        const roomCode = payload?.roomCode;
        const userId = payload?.userId || socket.id;
        const username = payload?.username || `Guest#${socket.id.substring(0, 4)}`;

        if (!roomCode) {
          socket.emit('error', { message: 'Room code is required' });
          return;
        }

        const preferredProblem = payload?.problemSlug
          ? SEED_PROBLEMS.find((p) => p.slug === payload.problemSlug)
          : payload?.preferredProblem;

        const guest: QueuePlayer = {
          userId,
          username,
          socketId: socket.id,
          mmr: payload?.mmr || 1200,
          trophies: payload?.trophies || 0,
          mode: payload?.mode || GameMode.CLASSIC_DUEL,
          isRanked: false,
          queuedAt: Date.now(),
          preferredProblem,
        };

        const result = matchmakerService.joinPrivateRoom(roomCode, guest);
        if (!result.success) {
          socket.emit('error', { message: result.error });
          return;
        }

        const { host } = result.room;
        const room = battleRoomManager.createRoom(
          {
            userId: host.userId,
            username: host.username,
            socketId: host.socketId,
            trophies: host.trophies,
            mmr: host.mmr,
          },
          {
            userId: guest.userId,
            username: guest.username,
            socketId: guest.socketId,
            trophies: guest.trophies,
            mmr: guest.mmr,
          },
          {
            isRanked: false,
            mode: result.room.mode,
            problem: host.preferredProblem || guest.preferredProblem,
          }
        );

        socket.join(`match:${room.id}`);
        const hostSocket = io.sockets.sockets.get(host.socketId);
        if (hostSocket) hostSocket.join(`match:${room.id}`);

        const sanitizedProblem = battleRoomManager.sanitizeProblem(room.problem);
        const matchData = {
          matchId: room.id,
          mode: room.mode,
          isRanked: false,
          problem: sanitizedProblem,
          startedAt: room.startedAt,
          deadlineAt: room.deadlineAt,
          timeLimitSec: room.timeLimitSec,
          playerA: {
            userId: host.userId,
            username: host.username,
            trophies: host.trophies,
            mmr: host.mmr,
          },
          playerB: {
            userId: guest.userId,
            username: guest.username,
            trophies: guest.trophies,
            mmr: guest.mmr,
          },
        };

        io.to(`match:${room.id}`).emit(SOCKET_EVENTS.MATCH_FOUND, matchData);
        io.to(`match:${room.id}`).emit(SOCKET_EVENTS.MATCH_START, matchData);
      } catch (err: any) {
        socket.emit('error', { message: err?.message || 'Failed to join private room' });
      }
    });

    // ------------------------------------------
    // 3. Code Submission
    // ------------------------------------------

    socket.on(SOCKET_EVENTS.SUBMIT_CODE, async (payload: SubmissionPayload & { userId?: string }) => {
      try {
        const matchId = payload?.matchId;
        const room = battleRoomManager.getRoom(matchId);
        if (!room) {
          socket.emit('error', { message: `Match ${matchId} not found` });
          return;
        }

        // Determine player strictly by socket.id (disallow spoofing payload.userId)
        let player: RoomPlayer | null = null;
        if (socket.id === room.playerA.socketId) {
          player = room.playerA;
        } else if (socket.id === room.playerB.socketId) {
          player = room.playerB;
        }

        if (!player) {
          socket.emit('error', { message: 'Unauthorized: socket is not a participant in this match' });
          return;
        }

        const userId = player.userId;

        await battleRoomManager.submitCode(matchId, userId, {
          languageId: payload.languageId,
          sourceCode: payload.sourceCode,
          idempotencyKey: payload.idempotencyKey,
        });

        // Note: SUBMISSION_UPDATE is broadcast immediately to the submitter by battleRoomManager,
        // and match_ended is broadcast automatically by battleRoomManager.finalizeMatch via onBroadcast
      } catch (err: any) {
        socket.emit('error', { message: err?.message || 'Submission evaluation failed' });
      }
    });

    // ------------------------------------------
    // 4. Typing Indicator
    // ------------------------------------------

    socket.on(SOCKET_EVENTS.TYPING_INDICATOR, (payload: { matchId: string; isTyping: boolean }) => {
      const room = battleRoomManager.getRoom(payload?.matchId);
      if (!room) return;

      if (socket.id !== room.playerA.socketId && socket.id !== room.playerB.socketId) {
        socket.emit('error', { message: 'Unauthorized: socket is not a participant in this match' });
        return;
      }

      const player = socket.id === room.playerA.socketId ? room.playerA : room.playerB;
      const opponent = socket.id === room.playerA.socketId ? room.playerB : room.playerA;

      if (opponent.isConnected) {
        io.to(opponent.socketId).emit(SOCKET_EVENTS.OPPONENT_STATUS, {
          userId: player.userId,
          isConnected: player.isConnected,
          isTyping: !!payload.isTyping,
          passedCount: player.passedCount,
          totalCount: player.totalCount,
          strikes: antiCheatService.getStrikes(room.id, player.userId),
        });
      }
    });

    // ------------------------------------------
    // 5. Anti-Cheat Telemetry
    // ------------------------------------------

    socket.on(
      SOCKET_EVENTS.TELEMETRY_EVENT,
      async (payload: { matchId: string; eventType: string; details?: any }) => {
        try {
          const room = battleRoomManager.getRoom(payload?.matchId);
          if (!room) return;

          if (socket.id !== room.playerA.socketId && socket.id !== room.playerB.socketId) {
            socket.emit('error', { message: 'Unauthorized: socket is not a participant in this match' });
            return;
          }

          const player = socket.id === room.playerA.socketId ? room.playerA : room.playerB;

          const actionResult = antiCheatService.recordTelemetry(
            payload.matchId,
            player.userId,
            payload.eventType,
            payload.details
          );

          // Emit warning or action back to submitter
          if (actionResult.action !== 'NONE') {
            socket.emit(SOCKET_EVENTS.ANTI_CHEAT_ACTION, actionResult);
          }

          // If action triggers forfeit, end match immediately (finalizeMatch broadcasts match_ended via onBroadcast)
          if (actionResult.isForfeit) {
            await battleRoomManager.resolveForfeit(
              room,
              player.userId,
              `3 strikes anti-cheat violation: ${actionResult.message}`
            );
          }
        } catch (err: any) {
          console.error('[Socket.IO] Anti-cheat telemetry handling error:', err);
        }
      }
    );

    // ------------------------------------------
    // 6. Reconnection Engine
    // ------------------------------------------

    socket.on(
      SOCKET_EVENTS.RECONNECT_ATTEMPT,
      (payload: { matchId?: string; userId: string }) => {
        try {
          const result = battleRoomManager.handleReconnect(payload.userId, socket.id);
          if (result.success && result.room) {
            socket.join(`match:${result.room.id}`);
            socket.emit(SOCKET_EVENTS.RECONNECT_SUCCESS, result.stateSnapshot);
            socket.emit(SOCKET_EVENTS.STATE_SYNC, result.stateSnapshot);
          } else {
            socket.emit('reconnect_failed', { message: result.error });
          }
        } catch (err: any) {
          socket.emit('reconnect_failed', { message: err?.message || 'Reconnect failed' });
        }
      }
    );

    // ------------------------------------------
    // 7. Disconnection
    // ------------------------------------------

    socket.on('disconnect', () => {
      // Clean up from matchmaking queue if present
      matchmakerService.dequeueBySocketId(socket.id);

      // Handle in-game disconnect grace period
      battleRoomManager.handleDisconnect(socket.id);
    });
  });

  return {
    processMatchmakerQueue,
    cleanup: () => {
      clearInterval(queueInterval);
    },
  };
}
