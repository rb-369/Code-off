# Implementation Plan: Milestone 1 — Core Real-Time 1v1 Arena

## Global Constraints & Principles
1. **Frontend Aesthetic**: Strictly **Neo-Brutalist Hardware & Technical Field Guide** (`neo-brutalist-field-guide`):
   - Primary surface: Warm Parchment `#FAF7EE`
   - Secondary / Matrix surface: Powder Blue `#BAE6FD`
   - Accents: High-Voltage Lime `#DFFF4F`, Bubblegum Pink `#FFB7D5`, Mint Green `#BBF7D0`
   - Ink Black borders: `2px solid #000000` (or `3px solid #000000` thick)
   - Zero-blur hard geometric shadows: `box-shadow: 4px 4px 0px 0px #000000` (`2px 2px 0px 0px #000000` small)
   - Tactile button depression: `active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`
   - Typography: Ultra-bold uppercase sans display headings; JetBrains Mono / SF Mono for telemetry, metrics, code, and badges
   - Keyword highlights: `.brutal-highlight` (inline neon box with 1.5px black border)
   - BANNED: No blurry gradient meshes, no soft blurry shadows, no low-contrast text, no AI slop cards.
2. **Backend Match Engine**:
   - Server-authoritative timer: match clock **never pauses** on disconnect.
   - 60-second reconnection grace period before technical forfeit.
   - Configurable 500ms draw window for close simultaneous submissions.
   - Zero client exposure of hidden test cases (inputs/outputs stay strictly backend-side).
   - Execution runtime is strictly banned as a tiebreaker.
3. **Judge0 Sandboxing**:
   - Language allowlist: Python 3 (`71`), Node.js (`63`), C++ GCC (`54`), Java OpenJDK (`62`).
   - Hard execution limits: CPU 2.0s, Wall 5.0s, RAM 256MB, File 1MB, Output 64KB.
   - Quota: Max 1 in-flight submission per user, 5s cooldown.
   - Robust sandbox runner with local execution / deterministic runner fallback for offline development.
4. **Subagent Execution Rule**:
   - Fresh implementer subagent per task.
   - Continuous execution without interrupting the human partner between tasks unless blocked.
   - Task review per task, ledger tracking in `.superpowers/sdd/progress.md`.

---

## Task 1: Workspace & Monorepo Scaffolding
- **Objective**: Establish robust npm workspace monorepo containing:
  - `apps/web`: Next.js 14+ App Router, Tailwind CSS, TypeScript, configured with Neo-Brutalist CSS tokens.
  - `apps/server`: Node.js + Express + Socket.IO server, TypeScript.
  - `packages/shared`: Shared TypeScript types, interfaces, constants, DTOs, game state enums.
- **Verification**: Clean `npm install` and build/typecheck passes across all workspaces.

## Task 2: Database & Prisma Setup
- **Objective**: Implement Prisma schema matching PRD Section 9.1:
  - Models: `User`, `MatchmakingQueue`, `Problem`, `Match`, `Submission`, `TelemetryEvent`, `RatingHistory`.
  - Database client helper with transaction support.
  - Seed script with 5 curated DSA problems across Easy, Medium, and Hard (e.g. Two Sum, Valid Anagram, Reverse Linked List, Sliding Window Maximum, Coin Change), each containing complete problem descriptions, starter templates for Python, JS, C++, Java, and comprehensive public sample cases and hidden test cases.
- **Verification**: Database client generates cleanly, seed script executes and verifies 5 problems in the database with hidden suites.

## Task 3: Backend Judge0 Execution Service Module
- **Objective**: Implement robust backend code evaluation engine:
  - Sandboxed execution wrapper with language allowlist (Python 3, JS Node, C++, Java).
  - Test harness runner that runs code against test cases with strict 2.0s CPU and 256MB memory constraints.
  - Submission state machine: `QUEUED` -> `RUNNING` -> `ACCEPTED` / `WRONG_ANSWER` / `TIME_LIMIT_EXCEEDED` / `COMPILATION_ERROR`.
  - Safe local sandbox runner fallback when external Judge0 credentials are not yet configured, ensuring zero test suite leaks.
  - Unit tests covering language allowlist, rate limits, and test runner verdicts.
- **Verification**: Automated test suite runs multi-language code snippets against test suites and verifies correct grading and sanitized outputs.

## Task 4: Real-time Battle Engine & Matchmaker
- **Objective**: Implement authoritative Socket.IO real-time engine:
  - `MatchmakingQueue` with dynamic MMR bracket expansion (t=0s: ±50, t=10s: ±120, t=25s: ±250).
  - Room Lifecycle Manager (`PREPARING`, `ACTIVE`, `JUDGING`, `COMPLETED`, `FORFEITED`).
  - Authoritative match countdown clock that **never pauses** on disconnect.
  - 60s Reconnect Grace Period with telemetry logging.
  - 500ms draw window evaluator and deadline buzzer-beater handling.
  - Atomic rating updates via Prisma transaction on match completion.
  - Unit/integration tests simulating two players joining queue, matching, submitting code, and resolving outcomes.
- **Verification**: Automated integration tests confirm match pairing, live state sync, 500ms draw handling, and rating transaction deltas.

## Task 5: Frontend Arcade Arena & Monaco Integration
- **Objective**: Build production-grade Next.js frontend styled with **Neo-Brutalist Hardware & Technical Field Guide**:
  - Theme tokens & utilities in `globals.css`: Warm Parchment `#FAF7EE`, Powder Blue `#BAE6FD`, High-Voltage Lime `#DFFF4F`, hard 0-blur shadows, 2px solid black borders, tactile active depression.
  - Fixed Hardware Navigation Bar with segmented pill tabs, telemetry badges, and black-box monogram.
  - Problem Statement Panel with difficulty badges, sample test cases, and copyable input formats.
  - Monaco Editor integration with language switcher (Python, JS, C++, Java), custom dark brutalist skin, and internal clipboard buffer isolation.
  - Live Opponent Fog-of-War HUD: Opponent telemetry pill ("Typing...", "Running Tests..."), test progress meter, strike indicators.
  - Web Audio API Sound Synthesizer: 30s countdown ticks, submission pass chimes, warning buzzers, victory fanfares.
  - End-of-Match Modal: Neo-Brutalist victory/defeat diagnostic summary, trophy counter animations, and MMR deltas.
- **Verification**: Next.js app builds cleanly with zero TypeScript/lint errors; interactive arena components render responsive and tactile.

## Task 6: End-to-End Duel Validation & Polish
- **Objective**: Connect frontend and backend for full real-time loop:
  - Guest 1-click generation and session management.
  - Live matchmaking queue screen with search radar.
  - Synchronized duel launch into Monaco arena.
  - Real-time submission, test feedback, opponent HUD updates, and match conclusion.
  - End-to-end integration test validating the entire match lifecycle.
- **Verification**: Full simulated 1v1 battle completes successfully with database records verified.
