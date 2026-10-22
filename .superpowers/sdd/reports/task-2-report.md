# Task 2 Report: Database & Prisma Setup with Problem Seed Library

- **Task**: Task 2 - Database & Prisma Setup with Problem Seed Library
- **Milestone**: 1 (Foundations & Matchmaking Core)
- **Status**: Completed Successfully
- **Date**: 2026-10-22

---

## 1. Executive Summary

Task 2 establishes the database persistence layer for **Code Off** via the `@code-off/db` workspace package using Prisma ORM with PostgreSQL support. It models the complete entity schema defined in PRD Section 9.1, delivers an idempotent seed script and data catalog of 5 curated DSA problems across 4 programming languages with comprehensive test suites, provides atomic transaction utilities for match resolution and guest provisioning (PRD Section 8.2), and validates all data contracts and transaction idempotency via 36 automated Vitest unit tests.

---

## 2. Package Architecture (`packages/db`)

```
packages/db/
├── package.json               # @code-off/db workspace config, scripts & deps
├── tsconfig.json              # TypeScript target ES2022, CommonJS, declaration output
├── .env.example               # PostgreSQL connection string template
├── prisma/
│   ├── schema.prisma          # Hardened Prisma schema matching PRD Section 9.1
│   └── seed.ts                # Idempotent database seeder (upsert by slug)
├── src/
│   ├── client.ts              # Singleton PrismaClient with hot-reload & graceful teardown
│   ├── problems.ts            # Curated 5 DSA problems bank with 4-language starter code
│   ├── queries.ts             # Atomic match resolution & guest provisioning helpers
│   └── index.ts               # Re-exports Prisma types, models, client, & helpers
└── tests/
    ├── problems.test.ts       # 30 tests: Starter signatures, constraints, edge bounds
    └── queries.test.ts        # 6 tests: Guest TTL, atomic ELO deltas, clamping, idempotency
```

---

## 3. Detailed Deliverables & Specifications

### 3.1 Hardened Prisma Schema (`prisma/schema.prisma`)
Implements the exact data model from PRD Section 9.1:
- **Enums**:
  - `AccountType` (`GUEST`, `REGISTERED`)
  - `GameMode` (`CLASSIC_DUEL`, `BLITZ_BO3`, `GAUNTLET_RACE`)
  - `MatchStatus` (`PREPARING`, `ACTIVE`, `JUDGING`, `RECONNECTING`, `COMPLETED`, `FORFEITED`, `VOID_SYSTEM_OUTAGE`)
  - `ResultVerdict` (`PLAYER_A_WIN`, `PLAYER_B_WIN`, `DRAW`, `NO_CONTEST`)
  - `SubmissionStatus` (`QUEUED`, `RUNNING`, `ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `COMPILATION_ERROR`, `JUDGE_ERROR`)
- **Models & Constraints**:
  - `User`: UUID primary key, unique `username` and `email`, default 1200.0 MMR, 0 trophies, `sessionExpiry` for guest TTL, indexed on `username` and `mmr`.
  - `MatchmakingQueue`: 1-to-1 cascade relation with `User`, tracking queue timestamp, ranked status, MMR, and trophies.
  - `Problem`: Versioned DSA problems with unique `slug`, execution limits (`timeLimitSec`, `memoryLimitMb`), 4 starter code blocks (`@db.Text`), and JSON fields for `sampleCases` and `hiddenCases`.
  - `Match`: References `playerA`, `playerB`, and `problem`; includes authoritative server timestamps (`startedAt`, `deadlineAt`, `endedAt`), strike counters, rating delta records, and unique `idempotencyKey`.
  - `Submission`: Per-attempt evaluation record referencing `match` and `user`, storing Judge0 language ID, sanitized code, runtime/memory telemetry, test counts, and optional compiler output.
  - `TelemetryEvent`: Structured anti-cheat and connection log (`EXTERNAL_PASTE_ATTEMPT`, `WINDOW_BLUR`, `RECONNECT`).
  - `RatingHistory`: Immutable audit log for ELO/trophy adjustments with `algorithmVersion` ('ELO_V1'), before/after MMR and trophy figures.

### 3.2 Problem Seed Library (`src/problems.ts` & `prisma/seed.ts`)
Curated 5 core DSA problems across multiple algorithmic archetypes:
1. **`two-sum`** (EASY, Array / Hash Map): 3 sample cases + 10 edge test cases (negative target, duplicate values, 0 sums, large bounds up to $10^9$).
2. **`valid-anagram`** (EASY, String / Frequency Counting): 3 sample cases + 10 edge test cases (length mismatches, alphabet scale, single characters, non-anagrams with identical letter sets).
3. **`reverse-linked-list`** (EASY, Linked List / Pointers): 3 sample cases + 10 edge test cases (empty list `[]`, single node `[42]`, alternating signs, duplicates, multi-node chains).
4. **`longest-substring-without-repeating`** (MEDIUM, Sliding Window / Set): 3 sample cases + 10 edge test cases (empty string, single space, all distinct, all identical, non-contiguous repeating patterns).
5. **`coin-change`** (MEDIUM, Dynamic Programming / BFS): 3 sample cases + 10 edge test cases (amount 0 returning 0, impossible amount returning -1, greedy-trap combinations like `[1, 3, 4]` for 6, large denominations).

Each problem provides:
- Clean starter code signatures for Python 3 (`class Solution`), JavaScript (`function`), C++ (`class Solution` with `std::vector`/`std::string`), and Java (`class Solution`).
- Complete markdown problem specifications with constraints, inputs, and outputs.
- Fully idempotent `seedDatabase()` function utilizing `prisma.problem.upsert` keyed by `slug`.

### 3.3 Atomic Transaction Resolution & Helpers (`src/queries.ts`)
- **`createGuestUser(username, client)`**:
  - Initializes guest with `AccountType.GUEST`, `trophies: 0`, `highestTrophies: 0`, `mmr: 1200.0`.
  - Sets `sessionExpiry` to exactly 24 hours from creation time.
- **`resolveMatchTransaction(params, client)`**:
  - Implements PRD Section 8.2 transaction guarantees using `prisma.$transaction`.
  - Validates match existence and checks that status is `ACTIVE` or `JUDGING`.
  - **Idempotency Guard**: Returns `{ resolved: false, alreadyCompleted: true }` if match was previously resolved or marked `COMPLETED` / `FORFEITED` / `VOID_SYSTEM_OUTAGE`, preventing duplicate rating mutations or rating history poisoning.
  - Atomic transition to `COMPLETED` with `verdict`, `winnerId`, delta figures, and timestamp.
  - Clamps player trophies to $\ge 0$ (preventing negative trophy balances).
  - Updates `highestTrophies` dynamically when a player sets a new personal record.
  - Generates immutable `RatingHistory` audit rows for both players with version `ELO_V1`.

---

## 4. Automated Testing & Verification Evidence

Vitest is configured and executed inside `packages/db`. All 36 automated unit tests pass cleanly:

```
 RUN  v1.6.1 D:/web-dev-projects/code-off/packages/db

 ✓ tests/problems.test.ts  (30 tests) 58ms
 ✓ tests/queries.test.ts  (6 tests) 53ms

 Test Files  2 passed (2)
      Tests  36 passed (36)
   Duration  2.49s
```

### Verification Matrix

| Verification Step | Command | Result | Notes |
|-------------------|---------|--------|-------|
| Prisma Client Generation | `npx prisma generate` | **PASSED** | Client v5.22.0 generated in 169ms |
| Problem Integrity Tests | `vitest run tests/problems.test.ts` | **PASSED** | 30/30 tests passed: starters, sample cases, and $\ge 10$ hidden cases per problem |
| Transaction & Query Tests | `vitest run tests/queries.test.ts` | **PASSED** | 6/6 tests passed: guest TTL, atomic match resolution, trophy clamping, idempotency |
| Monorepo Test Suite | `npm test` | **PASSED** | Executed across all workspaces without regressions |
| Monorepo Typecheck | `npm run typecheck` | **PASSED** | 0 TypeScript errors across `@code-off/shared`, `@code-off/db`, `@code-off/server`, `@code-off/web` |
| Monorepo Production Build | `npm run build` | **PASSED** | All 4 workspaces compiled and built production assets cleanly |

---

## 5. Conclusion
Task 2 is complete and verified against all PRD requirements and architectural constraints. The persistent data layer, problem repository, and match resolution transaction system are ready for Task 3 (Matchmaking Engine, Rating Calculation, & Queue Lifecycle).
