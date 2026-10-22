# Task 1 Brief: Workspace & Monorepo Scaffolding

## Objective
Establish an npm workspace monorepo layout that houses the shared types, the real-time backend server, and the Next.js frontend with the Neo-Brutalist Field Guide design foundation.

## Requirements
1. **Root Configuration**:
   - `package.json` with npm workspaces (`"workspaces": ["packages/*", "apps/*"]`)
   - Root scripts: `"dev"`, `"build"`, `"test"`, `"lint"`
   - Root `.gitignore` already exists. Ensure typescript configs are well-structured.

2. **`packages/shared`**:
   - `package.json` named `@code-off/shared`
   - `tsconfig.json`
   - `src/index.ts` exporting:
     - Enums: `AccountType`, `GameMode`, `MatchStatus`, `ResultVerdict`, `SubmissionStatus` (matching PRD Section 9.1).
     - Constants:
       - `CONFIG_DRAW_WINDOW_MS = 500`
       - `CONFIG_RECONNECT_GRACE_SEC = 60`
       - `CONFIG_MAX_STRIKES = 3`
       - `CONFIG_SUBMISSION_COOLDOWN_SEC = 5`
       - `CONFIG_MAX_SUBMISSIONS_PER_MATCH = 15`
     - Socket Event Names:
       - `SOCKET_EVENTS = { JOIN_QUEUE: 'join_queue', LEAVE_QUEUE: 'leave_queue', QUEUE_STATUS: 'queue_status', MATCH_FOUND: 'match_found', MATCH_START: 'match_start', SUBMIT_CODE: 'submit_code', SUBMISSION_UPDATE: 'submission_update', MATCH_ENDED: 'match_ended', RECONNECT_ATTEMPT: 'reconnect_attempt', TELEMETRY_EVENT: 'telemetry_event', OPPONENT_STATUS: 'opponent_status' }`
     - Type contracts:
       - `UserSession`: `{ id: string; username: string; accountType: AccountType; trophies: number; mmr: number }`
       - `ProblemData`: `{ id: string; slug: string; title: string; difficulty: 'EASY' | 'MEDIUM' | 'HARD'; description: string; timeLimitSec: number; memoryLimitMb: number; starterPython: string; starterJs: string; starterCpp: string; starterJava: string; sampleCases: Array<{ input: any; expected: any }>; totalHiddenCases?: number }`
       - `SubmissionPayload`: `{ matchId: string; languageId: number; sourceCode: string; idempotencyKey: string }`
       - `SubmissionResult`: `{ id: string; status: SubmissionStatus; passedCount: number; totalCount: number; failedCaseIndex?: number | null; runtimeSec?: number | null; memoryKb?: number | null; compilerOutput?: string | null }`
       - `OpponentTelemetry`: `{ userId: string; isTyping: boolean; testRunStatus?: string; passedCount: number; totalCount: number; strikes: number; isConnected: boolean }`
       - `MatchSummary`: `{ matchId: string; verdict: ResultVerdict; winnerId?: string | null; p1TrophyDelta: number; p2TrophyDelta: number; p1NewTrophies: number; p2NewTrophies: number; p1NewMmr: number; p2NewMmr: number; endedAt: string; reason?: string }`

3. **`apps/server`**:
   - `package.json`: Express, Socket.IO, cors, dotenv, zod, uuid, tsx, typescript, `@code-off/shared`.
   - `tsconfig.json`
   - `src/index.ts`: Basic Express server with CORS and Socket.IO initialization, exposing `GET /health` responding with `{ status: "ok", timestamp: string }`.

4. **`apps/web`**:
   - `package.json`: Next.js 14+ (or compatible latest), React, React DOM, Tailwind CSS, PostCSS, Autoprefixer, `@code-off/shared`, Lucide or Phosphor icons.
   - `tailwind.config.js` and `postcss.config.js`
   - `apps/web/src/app/globals.css` incorporating the full Neo-Brutalist Field Guide tokens:
     - Colors: `--canvas-parchment: #FAF7EE`, `--canvas-powder: #BAE6FD`, `--brutal-black: #000000`, `--brutal-lime: #DFFF4F`, `--brutal-pink: #FFB7D5`, `--brutal-mint: #BBF7D0`
     - Utilities: `.brutal-border`, `.brutal-border-thick`, `.brutal-shadow`, `.brutal-shadow-sm`, `.brutal-shadow-lg`, `.brutal-btn`, `.brutal-btn-yellow`, `.brutal-btn-pink`, `.brutal-btn-blue`, `.brutal-btn-white`, `.brutal-btn-black`, `.brutal-highlight`, `.brutal-badge`, `.brutal-input`, `.brutal-progress`
   - `apps/web/src/app/layout.tsx`: HTML layout with `#FAF7EE` background, font setup.
   - `apps/web/src/app/page.tsx`: Diagnostic Field Guide landing page preview with Neo-Brutalist navigation, status badge, and system readiness dashboard.

5. **Verification**:
   - Install all workspace dependencies.
   - Compile shared package and verify TypeScript typecheck passes in shared, server, and web.
