// ==========================================
// Code Off - useBattleSocket Hook
// Connects to Socket.IO backend on port 4000
// ==========================================

import { useEffect, useState, useRef, useCallback } from 'react';
import io from 'socket.io-client';

type ClientSocket = ReturnType<typeof io>;
import {
  SOCKET_EVENTS,
  GameMode,
  ProblemData,
  SubmissionResult,
  OpponentTelemetry,
  MatchSummary,
  UserSession,
  AccountType,
  SubmissionStatus,
  ResultVerdict,
  RegisterPayload,
  LoginPayload,
  OAuthPayload,
  AuthResponse,
} from '@code-off/shared';
import { soundManager } from './soundManager';

const rawSocketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';
const SOCKET_URL = rawSocketUrl.replace(/\/$/, '');

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';
const API_URL = rawApiUrl.replace(/\/$/, '');

export interface ActiveMatchState {
  matchId: string;
  mode: GameMode;
  isRanked: boolean;
  problem: ProblemData;
  startedAt: number;
  deadlineAt: number;
  timeLimitSec: number;
  playerA: { userId: string; username: string; trophies: number; mmr: number };
  playerB: { userId: string; username: string; trophies: number; mmr: number };
  isPractice?: boolean;
}

export interface QueueStatusState {
  status: 'IDLE' | 'QUEUED' | 'MATCHED';
  queueSize: number;
  searchBracket?: string;
  elapsedSec: number;
}

const DEFAULT_PRACTICE_PROBLEM: ProblemData = {
  id: 'prob-two-sum-01',
  slug: 'two-sum',
  title: 'Two Sum',
  difficulty: 'EASY',
  timeLimitSec: 2.0,
  memoryLimitMb: 256,
  description: `### Problem Statement
Given an array of integers \`nums\` and an integer \`target\`, return the indices of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.
You can return the answer in any order.

### Constraints
- \`2 <= nums.length <= 10^4\`
- \`-10^9 <= nums[i] <= 10^9\`
- \`-10^9 <= target <= 10^9\`
- Only one valid answer exists.

### Input / Output
- **Input**: \`nums = [2,7,11,15], target = 9\`
- **Output**: \`[0,1]\` (Because nums[0] + nums[1] == 9, we return [0, 1])`,
  starterPython: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        # Return indices of the two numbers that sum up to target
        seen = {}
        for i, n in enumerate(nums):
            diff = target - n
            if diff in seen:
                return [seen[diff], i]
            seen[n] = i
        return []
`,
  starterJs: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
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
`,
  starterCpp: `#include <vector>
#include <unordered_map>

class Solution {
public:
    std::vector<int> twoSum(std::vector<int>& nums, int target) {
        std::unordered_map<int, int> map;
        for (int i = 0; i < nums.size(); ++i) {
            int complement = target - nums[i];
            if (map.find(complement) != map.end()) {
                return {map[complement], i};
            }
            map[nums[i]] = i;
        }
        return {};
    }
};
`,
  starterJava: `import java.util.HashMap;
import java.util.Map;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[0];
    }
}
`,
  sampleCases: [
    { input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
    { input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] },
    { input: { nums: [3, 3], target: 6 }, expected: [0, 1] },
  ],
  totalHiddenCases: 9,
};

const DEFAULT_USER: UserSession = {
  id: 'usr_guest',
  username: 'Operator#0001',
  accountType: AccountType.GUEST,
  trophies: 1240,
  mmr: 1200,
};

export function useBattleSocket() {
  const [socket, setSocket] = useState<ClientSocket | null>(null);
  const [connected, setConnected] = useState<boolean>(false);

  // User & Auth state
  const [user, setUser] = useState<UserSession>(DEFAULT_USER);
  const [token, setToken] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const openAuthModal = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  // Matchmaking queue state
  const [queueStatus, setQueueStatus] = useState<QueueStatusState>({
    status: 'IDLE',
    queueSize: 0,
    elapsedSec: 0,
  });

  // In-match states
  const [activeMatch, setActiveMatch] = useState<ActiveMatchState | null>(null);
  const [latestSubmission, setLatestSubmission] = useState<SubmissionResult | null>(null);
  const [opponentTelemetry, setOpponentTelemetry] = useState<OpponentTelemetry>({
    userId: 'opponent',
    isTyping: false,
    passedCount: 0,
    totalCount: 12,
    strikes: 0,
    isConnected: true,
  });
  const [myStrikes, setMyStrikes] = useState<number>(0);
  const [matchSummary, setMatchSummary] = useState<MatchSummary | null>(null);
  const [antiCheatAlert, setAntiCheatAlert] = useState<{
    action: string;
    message: string;
    strikes: number;
  } | null>(null);
  const [privateRoomCode, setPrivateRoomCode] = useState<string | null>(null);
  const [socketError, setSocketError] = useState<{ message: string; timestamp: number } | null>(null);

  // Practice bot loop timer ref
  const practiceIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const activeMatchRef = useRef<ActiveMatchState | null>(null);
  const lastTypingStateRef = useRef<boolean>(false);

  useEffect(() => {
    activeMatchRef.current = activeMatch;
  }, [activeMatch]);

  // Hydrate user and session from localStorage and verify with backend
  useEffect(() => {
    setIsMounted(true);
    const existingToken = typeof window !== 'undefined' ? localStorage.getItem('code_off_token') : null;
    
    const loadGuestUser = () => {
      try {
        const savedUser = localStorage.getItem('code_off_user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed && parsed.id && parsed.username) {
            setUser(parsed);
            return;
          }
        }
      } catch {}

      const randomId = 'usr_' + Math.random().toString(36).substring(2, 9);
      const initial: UserSession = {
        id: randomId,
        username: `Operator#${randomId.substring(4, 8).toUpperCase()}`,
        accountType: AccountType.GUEST,
        trophies: 1240,
        mmr: 1200,
      };
      try {
        localStorage.setItem('code_off_user', JSON.stringify(initial));
      } catch {}
      setUser(initial);
    };

    if (existingToken) {
      setToken(existingToken);
      fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${existingToken}` },
      })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error('Token expired');
        })
        .then((data) => {
          if (data?.user) {
            setUser(data.user);
            try {
              localStorage.setItem('code_off_user', JSON.stringify(data.user));
            } catch {}
          }
        })
        .catch(() => {
          // Token expired or server unreachable, fallback to guest
          try {
            localStorage.removeItem('code_off_token');
          } catch {}
          setToken(null);
          loadGuestUser();
        });
    } else {
      loadGuestUser();
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || 'Registration failed' };
      }
      setUser(data.user);
      setToken(data.token);
      try {
        localStorage.setItem('code_off_token', data.token);
        localStorage.setItem('code_off_user', JSON.stringify(data.user));
      } catch {}
      return { success: true };
    } catch {
      return { success: false, error: 'Could not connect to authentication server' };
    }
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || 'Invalid credentials' };
      }
      setUser(data.user);
      setToken(data.token);
      try {
        localStorage.setItem('code_off_token', data.token);
        localStorage.setItem('code_off_user', JSON.stringify(data.user));
      } catch {}
      return { success: true };
    } catch {
      return { success: false, error: 'Could not connect to authentication server' };
    }
  }, []);

  const loginWithOAuth = useCallback(async (payload: OAuthPayload) => {
    try {
      const res = await fetch(`${API_URL}/api/auth/oauth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || 'OAuth sign-in failed' };
      }
      setUser(data.user);
      setToken(data.token);
      try {
        localStorage.setItem('code_off_token', data.token);
        localStorage.setItem('code_off_user', JSON.stringify(data.user));
      } catch {}
      return { success: true };
    } catch {
      return { success: false, error: 'OAuth connection failed' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, { method: 'POST' });
    } catch {}
    try {
      localStorage.removeItem('code_off_token');
    } catch {}
    setToken(null);
    const randomId = 'usr_' + Math.random().toString(36).substring(2, 9);
    const guestUser: UserSession = {
      id: randomId,
      username: `Operator#${randomId.substring(4, 8).toUpperCase()}`,
      accountType: AccountType.GUEST,
      trophies: 1240,
      mmr: 1200,
    };
    setUser(guestUser);
    try {
      localStorage.setItem('code_off_user', JSON.stringify(guestUser));
    } catch {}
  }, []);

  // Keep user in localStorage
  useEffect(() => {
    if (isMounted) {
      try {
        localStorage.setItem('code_off_user', JSON.stringify(user));
      } catch {}
    }
  }, [user, isMounted]);

  // Connect socket on mount
  useEffect(() => {
    const s = io(SOCKET_URL, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    s.on('connect', () => {
      setConnected(true);
      // Auto-rebind active match if reconnecting after a disconnect
      if (activeMatchRef.current && !activeMatchRef.current.isPractice) {
        s.emit(SOCKET_EVENTS.RECONNECT_ATTEMPT, {
          matchId: activeMatchRef.current.matchId,
          userId: user.id,
        });
      }
    });

    s.on('disconnect', () => {
      setConnected(false);
    });

    s.on(SOCKET_EVENTS.RECONNECT_SUCCESS, (snapshot: any) => {
      if (snapshot && activeMatchRef.current) {
        setActiveMatch((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            deadlineAt: Date.now() + (snapshot.timeRemainingSec || prev.timeLimitSec) * 1000,
          };
        });
        if (snapshot.opponentStatus) {
          setOpponentTelemetry((prev) => ({
            ...prev,
            ...snapshot.opponentStatus,
          }));
        }
        if (snapshot.myStats?.strikes !== undefined) {
          setMyStrikes(snapshot.myStats.strikes);
        }
      }
    });

    s.on(SOCKET_EVENTS.STATE_SYNC, (snapshot: any) => {
      if (snapshot && activeMatchRef.current) {
        if (snapshot.opponentStatus) {
          setOpponentTelemetry((prev) => ({
            ...prev,
            ...snapshot.opponentStatus,
          }));
        }
      }
    });

    s.on('reconnect_failed', (data: any) => {
      console.warn('[BattleSocket] Reconnect failed:', data?.message);
    });

    s.on(SOCKET_EVENTS.QUEUE_STATUS, (data: any) => {
      if (!data) {
        setQueueStatus({ status: 'IDLE', queueSize: 0, elapsedSec: 0 });
      } else {
        setQueueStatus({
          status: 'QUEUED',
          queueSize: data.queueSize || 1,
          searchBracket: data.searchBracket || 'MMR ±50',
          elapsedSec: data.elapsedSec || 0,
        });
      }
    });

    s.on(SOCKET_EVENTS.MATCH_START, (matchData: any) => {
      soundManager.playMatchStart();
      setQueueStatus({ status: 'MATCHED', queueSize: 0, elapsedSec: 0 });
      setActiveMatch(matchData);
      setLatestSubmission(null);
      setMyStrikes(0);
      setMatchSummary(null);
      setAntiCheatAlert(null);
      setSocketError(null);
      lastTypingStateRef.current = false;

      const opp = matchData.playerA.userId === user.id ? matchData.playerB : matchData.playerA;
      setOpponentTelemetry({
        userId: opp.userId,
        isTyping: false,
        passedCount: 0,
        totalCount: (matchData.problem?.sampleCases?.length || 3) + (matchData.problem?.totalHiddenCases || 9),
        strikes: 0,
        isConnected: true,
      });
    });

    s.on(SOCKET_EVENTS.SUBMISSION_UPDATE, (result: SubmissionResult) => {
      setLatestSubmission(result);
    });

    s.on(SOCKET_EVENTS.OPPONENT_STATUS, (opp: any) => {
      setOpponentTelemetry((prev) => ({
        ...prev,
        ...opp,
      }));
    });

    s.on(SOCKET_EVENTS.ANTI_CHEAT_ACTION, (actionResult: any) => {
      soundManager.playBuzzer();
      setMyStrikes(actionResult.strikes);
      setAntiCheatAlert(actionResult);
    });

    s.on(SOCKET_EVENTS.MATCH_ENDED, (summary: MatchSummary) => {
      setMatchSummary(summary);
      lastTypingStateRef.current = false;

      // Authoritative rating synchronization
      const isPlayerA = activeMatchRef.current?.playerA.userId === user.id;
      const newTrophies = isPlayerA ? summary.p1NewTrophies : summary.p2NewTrophies;
      const newMmr = isPlayerA ? summary.p1NewMmr : summary.p2NewMmr;
      if (typeof newTrophies === 'number' && typeof newMmr === 'number') {
        setUser((u) => ({ ...u, trophies: newTrophies, mmr: newMmr }));
      }

      if (summary.winnerId === user.id) {
        soundManager.playVictoryFanfare();
      } else if (summary.winnerId && summary.winnerId !== user.id) {
        soundManager.playBuzzer();
      }
    });

    s.on('private_room_created', ({ roomCode }: { roomCode: string }) => {
      setPrivateRoomCode(roomCode);
    });

    // Authoritative error event listener (submission failure, queue rejection, etc.)
    s.on('error', (err: any) => {
      const errorMsg = typeof err === 'string' ? err : err?.message || 'Server evaluation error encountered';
      setSocketError({ message: errorMsg, timestamp: Date.now() });
      soundManager.playBuzzer();
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [user.id]);

  // Queue elapsed timer updater
  useEffect(() => {
    if (queueStatus.status !== 'QUEUED') return;
    const interval = setInterval(() => {
      setQueueStatus((prev) => {
        if (prev.status !== 'QUEUED') return prev;
        const newSec = prev.elapsedSec + 1;
        let bracket = 'MMR ±50 (0-10s)';
        if (newSec > 25) bracket = 'MMR ±250 (25-45s)';
        else if (newSec > 10) bracket = 'MMR ±120 (10-25s)';

        return {
          ...prev,
          elapsedSec: newSec,
          searchBracket: bracket,
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [queueStatus.status]);

  // ------------------------------------------
  // User Actions
  // ------------------------------------------

  const updateUsername = useCallback((newUsername: string) => {
    setUser((prev) => ({
      ...prev,
      username: newUsername.trim() || prev.username,
    }));
  }, []);

  const startPracticeMatch = useCallback(
    (mode: GameMode = GameMode.CLASSIC_DUEL, isRanked: boolean = true) => {
      if (practiceIntervalRef.current) clearInterval(practiceIntervalRef.current);

      soundManager.playMatchStart();
      const matchId = 'practice_' + Math.random().toString(36).substring(2, 8);
      const totalTests = 12;

      const mockMatch: ActiveMatchState = {
        matchId,
        mode,
        isRanked,
        problem: DEFAULT_PRACTICE_PROBLEM,
        startedAt: Date.now(),
        deadlineAt: Date.now() + 15 * 60 * 1000,
        timeLimitSec: 900,
        playerA: {
          userId: user.id,
          username: user.username,
          trophies: user.trophies,
          mmr: user.mmr,
        },
        playerB: {
          userId: 'bot_synth',
          username: 'CYBER_VIPER [BOT]',
          trophies: 1210,
          mmr: 1195,
        },
        isPractice: true,
      };

      setActiveMatch(mockMatch);
      setLatestSubmission(null);
      setMyStrikes(0);
      setMatchSummary(null);
      setAntiCheatAlert(null);
      setQueueStatus({ status: 'IDLE', queueSize: 0, elapsedSec: 0 });

      setOpponentTelemetry({
        userId: 'bot_synth',
        isTyping: true,
        passedCount: 0,
        totalCount: totalTests,
        strikes: 0,
        isConnected: true,
      });

      // Simulate opponent progress over time
      let botProgress = 0;
      practiceIntervalRef.current = setInterval(() => {
        botProgress += Math.floor(Math.random() * 3);
        const capped = Math.min(botProgress, totalTests - 1);
        setOpponentTelemetry((prev) => ({
          ...prev,
          isTyping: Math.random() > 0.3,
          passedCount: capped,
        }));
      }, 5000);
    },
    [user]
  );

  const joinQueue = useCallback(
    (mode: GameMode = GameMode.CLASSIC_DUEL, isRanked: boolean = true) => {
      if (!socket || !connected) {
        // If not connected, offer immediate practice sandbox match
        startPracticeMatch(mode, isRanked);
        return;
      }
      socket.emit(SOCKET_EVENTS.JOIN_QUEUE, {
        userId: user.id,
        username: user.username,
        trophies: user.trophies,
        mmr: user.mmr,
        mode,
        isRanked,
      });
      setQueueStatus({
        status: 'QUEUED',
        queueSize: 1,
        searchBracket: 'MMR ±50 (0-10s)',
        elapsedSec: 0,
      });
    },
    [socket, connected, user, startPracticeMatch]
  );

  const leaveQueue = useCallback(() => {
    if (socket) {
      socket.emit(SOCKET_EVENTS.LEAVE_QUEUE, { userId: user.id });
    }
    setQueueStatus({ status: 'IDLE', queueSize: 0, elapsedSec: 0 });
  }, [socket, user.id]);

  const createPrivateRoom = useCallback(
    (mode: GameMode = GameMode.CLASSIC_DUEL) => {
      if (!socket || !connected) {
        setPrivateRoomCode('ROOM42');
        return;
      }
      socket.emit(SOCKET_EVENTS.CREATE_PRIVATE_ROOM, {
        userId: user.id,
        username: user.username,
        mode,
        trophies: user.trophies,
        mmr: user.mmr,
      });
    },
    [socket, connected, user]
  );

  const joinPrivateRoom = useCallback(
    (roomCode: string, mode: GameMode = GameMode.CLASSIC_DUEL) => {
      if (!socket || !connected) {
        startPracticeMatch(mode, false);
        return;
      }
      socket.emit(SOCKET_EVENTS.JOIN_PRIVATE_ROOM, {
        roomCode: roomCode.trim().toUpperCase(),
        userId: user.id,
        username: user.username,
        trophies: user.trophies,
        mmr: user.mmr,
        mode,
      });
    },
    [socket, connected, user, startPracticeMatch]
  );

  const submitCode = useCallback(
    (languageId: number, sourceCode: string) => {
      soundManager.playSubmitChime();

      if (activeMatch?.isPractice) {
        // In practice mode, simulate execution
        setTimeout(() => {
          const totalCount = 12;
          const passedCount = 12; // Complete solution
          const res: SubmissionResult = {
            id: 'sub_sim_' + Date.now(),
            status: SubmissionStatus.ACCEPTED,
            passedCount,
            totalCount,
            runtimeSec: 0.082,
            memoryKb: 34100,
          };
          setLatestSubmission(res);

          // Trigger simulated victory after 600ms
          setTimeout(() => {
            const summary: MatchSummary = {
              matchId: activeMatch.matchId,
              verdict: ResultVerdict.PLAYER_A_WIN,
              winnerId: user.id,
              p1TrophyDelta: 30,
              p2TrophyDelta: -15,
              p1NewTrophies: user.trophies + 30,
              p2NewTrophies: 1185,
              p1NewMmr: user.mmr + 18,
              p2NewMmr: 1182,
              endedAt: new Date().toISOString(),
              reason: 'Solved all 12/12 test cases first',
            };
            setMatchSummary(summary);
            setUser((u) => ({ ...u, trophies: u.trophies + 30, mmr: u.mmr + 18 }));
            soundManager.playVictoryFanfare();
          }, 800);
        }, 1200);
        return;
      }

      if (socket && activeMatch) {
        socket.emit(SOCKET_EVENTS.SUBMIT_CODE, {
          matchId: activeMatch.matchId,
          languageId,
          sourceCode,
          idempotencyKey: `${activeMatch.matchId}:${user.id}:${Date.now()}`,
        });
      }
    },
    [socket, activeMatch, user]
  );

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      if (socket && activeMatch && !activeMatch.isPractice) {
        if (lastTypingStateRef.current !== isTyping) {
          lastTypingStateRef.current = isTyping;
          socket.emit(SOCKET_EVENTS.TYPING_INDICATOR, {
            matchId: activeMatch.matchId,
            isTyping,
          });
        }
      }
    },
    [socket, activeMatch]
  );

  const clearSocketError = useCallback(() => {
    setSocketError(null);
  }, []);

  const sendTelemetry = useCallback(
    (eventType: string, details?: any) => {
      if (activeMatch?.isPractice) {
        if (eventType === 'EXTERNAL_PASTE_ATTEMPT') {
          soundManager.playBuzzer();
          setMyStrikes((s) => {
            const next = Math.min(3, s + 1);
            setAntiCheatAlert({
              action: 'STRIKE_RECORDED',
              message: `External paste attempt flagged: Strike ${next}/3 recorded`,
              strikes: next,
            });
            return next;
          });
        }
        return;
      }

      if (socket && activeMatch) {
        socket.emit(SOCKET_EVENTS.TELEMETRY_EVENT, {
          matchId: activeMatch.matchId,
          eventType,
          details,
        });
      }
    },
    [socket, activeMatch]
  );

  const leaveMatch = useCallback(() => {
    if (practiceIntervalRef.current) clearInterval(practiceIntervalRef.current);
    setActiveMatch(null);
    setMatchSummary(null);
    setLatestSubmission(null);
    setAntiCheatAlert(null);
    setSocketError(null);
    lastTypingStateRef.current = false;
  }, []);

  return {
    socket,
    connected,
    isMounted,
    user,
    token,
    isAuthenticated: user.accountType === AccountType.REGISTERED,
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    loginWithOAuth,
    logout,
    updateUsername,
    queueStatus,
    activeMatch,
    latestSubmission,
    opponentTelemetry,
    myStrikes,
    matchSummary,
    antiCheatAlert,
    socketError,
    clearSocketError,
    privateRoomCode,
    setPrivateRoomCode,
    joinQueue,
    leaveQueue,
    createPrivateRoom,
    joinPrivateRoom,
    submitCode,
    sendTyping,
    sendTelemetry,
    startPracticeMatch,
    leaveMatch,
  };
}
