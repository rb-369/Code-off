# Task 1 Report: Workspace & Monorepo Scaffolding

- **Task**: Task 1 - Workspace & Monorepo Scaffolding
- **Milestone**: 1 (Foundations & Matchmaking Core)
- **Status**: Completed Successfully
- **Date**: 2026-10-22

---

## 1. Executive Summary

Task 1 establishes the monorepo architecture for **Code Off** (1v1 real-time competitive coding platform) using npm workspaces. The monorepo incorporates shared TypeScript type contracts, an Express/Socket.IO backend server, and a Next.js 14 frontend styled with the tactile Neo-Brutalist Hardware & Technical Field Guide design system.

---

## 2. Monorepo Workspaces & Architecture

```
code-off/
├── package.json               # Root monorepo configuration with npm workspaces
├── package-lock.json
├── .gitignore
├── packages/
│   └── shared/                # @code-off/shared: Canonical types & constants
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           └── index.ts       # Enums, Timing Constants, Sockets, Interfaces
└── apps/
    ├── server/                # @code-off/server: Express & Socket.IO backend
    │   ├── package.json
    │   ├── tsconfig.json
    │   └── src/
    │       └── index.ts       # Health endpoint & Socket.IO gateway
    └── web/                   # @code-off/web: Next.js 14 & Neo-Brutalist UI
        ├── package.json
        ├── tsconfig.json
        ├── next.config.mjs
        ├── postcss.config.js
        ├── tailwind.config.js
        └── src/app/
            ├── globals.css    # Neo-Brutalist Field Guide design tokens & classes
            ├── layout.tsx     # Parchment canvas base layout
            └── page.tsx       # System readiness & telemetry matrix preview
```

---

## 3. Detailed Deliverables & Specifications

### 3.1 `@code-off/shared`
- **Enums (PRD 9.1)**:
  - `AccountType`: `GUEST`, `REGISTERED`
  - `GameMode`: `CLASSIC_DUEL`, `BLITZ_BO3`, `GAUNTLET_RACE`
  - `MatchStatus`: `PREPARING`, `ACTIVE`, `JUDGING`, `RECONNECTING`, `COMPLETED`, `FORFEITED`, `VOID_SYSTEM_OUTAGE`
  - `ResultVerdict`: `PLAYER_A_WIN`, `PLAYER_B_WIN`, `DRAW`, `NO_CONTEST`
  - `SubmissionStatus`: `QUEUED`, `RUNNING`, `ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `COMPILATION_ERROR`, `JUDGE_ERROR`
- **Timing & Policy Constants**:
  - `CONFIG_DRAW_WINDOW_MS = 500`
  - `CONFIG_RECONNECT_GRACE_SEC = 60`
  - `CONFIG_MAX_STRIKES = 3`
  - `CONFIG_SUBMISSION_COOLDOWN_SEC = 5`
  - `CONFIG_MAX_SUBMISSIONS_PER_MATCH = 15`
- **Socket Events**:
  - `JOIN_QUEUE`, `LEAVE_QUEUE`, `QUEUE_STATUS`, `MATCH_FOUND`, `MATCH_START`, `SUBMIT_CODE`, `SUBMISSION_UPDATE`, `MATCH_ENDED`, `RECONNECT_ATTEMPT`, `TELEMETRY_EVENT`, `OPPONENT_STATUS`
- **Type Contracts**:
  - `UserSession`, `TestCase`, `ProblemData`, `SubmissionPayload`, `SubmissionResult`, `OpponentTelemetry`, `MatchSummary`

### 3.2 `@code-off/server`
- Express HTTP server with CORS enabled.
- Socket.IO gateway initialized and bound to the HTTP server instance.
- Health check route: `GET /health` returning `{ status: "ok", timestamp: string }`.
- Integrates `@code-off/shared` for type safety on socket events.
- Dev server powered by `tsx watch` for hot-reload execution.

### 3.3 `@code-off/web`
- Next.js 14 (App Router) configured with Tailwind CSS and Lucide React icons.
- Configured `transpilePackages: ['@code-off/shared']` in `next.config.mjs`.
- **Neo-Brutalist Hardware & Technical Field Guide Design System**:
  - Tokens: `--canvas-parchment: #FAF7EE`, `--canvas-powder: #BAE6FD`, `--brutal-lime: #DFFF4F`, `--brutal-pink: #FFB7D5`, `--brutal-mint: #BBF7D0`, `--brutal-black: #000000`, `--brutal-white: #FFFFFF`.
  - Zero-blur geometric shadows: `.brutal-shadow` (`4px 4px 0px #000`), `.brutal-shadow-sm` (`2px 2px 0px #000`), `.brutal-shadow-lg` (`6px 6px 0px #000`).
  - Tactile physical button depressions: `.brutal-btn` with active depression (`translate(2px, 2px)`).
  - Component classes: `.brutal-border`, `.brutal-border-thick`, `.brutal-highlight`, `.brutal-badge`, `.brutal-input`, `.brutal-progress`, `.brutal-progress-fill`.
  - Diagnostic landing page displaying the system readiness matrix, live module status, timing policy cards, and duel pipeline breakdown.

---

## 4. Verification Evidence

| Command | Target | Result | Notes |
|---------|--------|--------|-------|
| `npm install` | Root monorepo | **PASSED** | 248 packages installed; workspaces linked cleanly |
| `npm run build` | `@code-off/shared` | **PASSED** | Generated `dist/index.js` and `dist/index.d.ts` via `tsc` |
| `npm run typecheck` | `@code-off/server` | **PASSED** | 0 TypeScript errors |
| `npm run typecheck` | `@code-off/web` | **PASSED** | 0 TypeScript errors |
| `npm run build` | `@code-off/web` | **PASSED** | Optimized production Next.js build created successfully (4/4 pages prerendered) |
| `npm run build` | Root (all workspaces) | **PASSED** | Built shared, server, and web in sequence |
| `npm run typecheck` | Root (all workspaces) | **PASSED** | Clean typecheck across all 3 workspaces |

---

## 5. Conclusion
Task 1 is 100% complete and fully verified. The monorepo is clean, type-safe, and ready for Task 2 (Prisma Schema & Problem Database Seeds).
