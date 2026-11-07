// ==========================================
// Code Off - Shared Monorepo Types & Contracts
// ==========================================

// ------------------------------------------
// 1. Enums (matching PRD Section 9.1)
// ------------------------------------------

export enum AccountType {
  GUEST = 'GUEST',
  REGISTERED = 'REGISTERED',
}

export enum GameMode {
  CLASSIC_DUEL = 'CLASSIC_DUEL',
  BLITZ_BO3 = 'BLITZ_BO3',
  GAUNTLET_RACE = 'GAUNTLET_RACE',
}

export enum MatchStatus {
  PREPARING = 'PREPARING',
  ACTIVE = 'ACTIVE',
  JUDGING = 'JUDGING',
  RECONNECTING = 'RECONNECTING',
  COMPLETED = 'COMPLETED',
  FORFEITED = 'FORFEITED',
  VOID_SYSTEM_OUTAGE = 'VOID_SYSTEM_OUTAGE',
}

export enum ResultVerdict {
  PLAYER_A_WIN = 'PLAYER_A_WIN',
  PLAYER_B_WIN = 'PLAYER_B_WIN',
  DRAW = 'DRAW',
  NO_CONTEST = 'NO_CONTEST',
}

export enum SubmissionStatus {
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  ACCEPTED = 'ACCEPTED',
  WRONG_ANSWER = 'WRONG_ANSWER',
  TIME_LIMIT_EXCEEDED = 'TIME_LIMIT_EXCEEDED',
  MEMORY_LIMIT_EXCEEDED = 'MEMORY_LIMIT_EXCEEDED',
  COMPILATION_ERROR = 'COMPILATION_ERROR',
  JUDGE_ERROR = 'JUDGE_ERROR',
}

// ------------------------------------------
// 2. Constants
// ------------------------------------------

export const CONFIG_DRAW_WINDOW_MS = 500;
export const CONFIG_RECONNECT_GRACE_SEC = 60;
export const CONFIG_MAX_STRIKES = 3;
export const CONFIG_SUBMISSION_COOLDOWN_SEC = 5;
export const CONFIG_MAX_SUBMISSIONS_PER_MATCH = 15;

// ------------------------------------------
// 3. Socket Event Names
// ------------------------------------------

export const SOCKET_EVENTS = {
  JOIN_QUEUE: 'join_queue',
  LEAVE_QUEUE: 'leave_queue',
  QUEUE_STATUS: 'queue_status',
  MATCH_FOUND: 'match_found',
  MATCH_START: 'match_start',
  SUBMIT_CODE: 'submit_code',
  SUBMISSION_UPDATE: 'submission_update',
  MATCH_ENDED: 'match_ended',
  RECONNECT_ATTEMPT: 'reconnect_attempt',
  RECONNECT_SUCCESS: 'reconnect_success',
  TELEMETRY_EVENT: 'telemetry_event',
  OPPONENT_STATUS: 'opponent_status',
  CREATE_PRIVATE_ROOM: 'create_private_room',
  JOIN_PRIVATE_ROOM: 'join_private_room',
  TYPING_INDICATOR: 'typing_indicator',
  ANTI_CHEAT_ACTION: 'anti_cheat_action',
  STATE_SYNC: 'state_sync',
} as const;

export type SocketEventName = typeof SOCKET_EVENTS[keyof typeof SOCKET_EVENTS];

// ------------------------------------------
// 4. Type Contracts
// ------------------------------------------

export interface UserSession {
  id: string;
  username: string;
  email?: string | null;
  avatarUrl?: string | null;
  oauthProvider?: string | null;
  accountType: AccountType;
  trophies: number;
  mmr: number;
}

export interface AuthResponse {
  user: UserSession;
  token: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  username?: string;
}

export interface LoginPayload {
  emailOrUsername: string;
  password: string;
}

export interface OAuthPayload {
  provider: 'github' | 'google';
  email?: string;
  username?: string;
  avatarUrl?: string;
  oauthId?: string;
  code?: string;
}

export interface TestCase {
  input: any;
  expected: any;
}

export interface ProblemData {
  id: string;
  slug: string;
  title: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  description: string;
  timeLimitSec: number;
  memoryLimitMb: number;
  starterPython: string;
  starterJs: string;
  starterCpp: string;
  starterJava: string;
  sampleCases: Array<{ input: any; expected: any }>;
  totalHiddenCases?: number;
}

export interface SubmissionPayload {
  matchId: string;
  languageId: number;
  sourceCode: string;
  idempotencyKey: string;
}

export interface SubmissionResult {
  id: string;
  status: SubmissionStatus;
  passedCount: number;
  totalCount: number;
  failedCaseIndex?: number | null;
  runtimeSec?: number | null;
  memoryKb?: number | null;
  compilerOutput?: string | null;
}

export interface OpponentTelemetry {
  userId: string;
  isTyping: boolean;
  testRunStatus?: string;
  passedCount: number;
  totalCount: number;
  strikes: number;
  isConnected: boolean;
}

export interface MatchSummary {
  matchId: string;
  verdict: ResultVerdict;
  winnerId?: string | null;
  p1TrophyDelta: number;
  p2TrophyDelta: number;
  p1NewTrophies: number;
  p2NewTrophies: number;
  p1NewMmr: number;
  p2NewMmr: number;
  endedAt: string;
  reason?: string;
}
