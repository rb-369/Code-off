# Task 2 Brief: Database & Prisma Setup with Problem Seed Library

## Objective
Establish the database persistence layer using Prisma with PostgreSQL support, complete with the PRD Section 9.1 schema models, type-safe database access utilities (including atomic transaction resolution), Vitest test configuration, and an idempotent seed script containing 5 curated DSA problems with comprehensive hidden test suites.

## Requirements
1. **Database Module Configuration (`packages/db`)**:
   - Create `packages/db` as an npm workspace package (`@code-off/db`).
   - `package.json` with `@prisma/client`, `prisma`, `dotenv`, `typescript`.
   - `prisma/schema.prisma` implementing the complete schema from PRD Section 9.1:
     - Enums: `AccountType`, `GameMode`, `MatchStatus`, `ResultVerdict`, `SubmissionStatus`.
     - Models: `User`, `MatchmakingQueue`, `Problem`, `Match`, `Submission`, `TelemetryEvent`, `RatingHistory`.
     - Relations and indices correctly linked (foreign keys, cascading delete on queue, unique constraints on slugs and idempotency keys).
   - Export a singleton `prisma` client with graceful connection lifecycle management.
   - Allow configuration via `DATABASE_URL` (PostgreSQL by default; ensure schema is standard relational).

2. **Curated Problem Bank Seed (`packages/db/prisma/seed.ts` & `src/problems.ts`)**:
   - Create at least 5 versioned, curated DSA problems:
     1. `two-sum` (EASY)
     2. `valid-anagram` (EASY)
     3. `reverse-linked-list` (EASY)
     4. `longest-substring-without-repeating` (MEDIUM)
     5. `coin-change` (MEDIUM)
   - Every problem MUST provide:
     - `slug`, `title`, `difficulty`, `timeLimitSec` (2.0), `memoryLimitMb` (256)
     - `description` (Markdown with Problem Statement, Constraints, Input/Output specifications)
     - `starterPython`: clean function signature + docstring + starter return
     - `starterJs`: clean JavaScript / Node.js function starter
     - `starterCpp`: C++ class Solution with function signature
     - `starterJava`: Java class Solution with function signature
     - `sampleCases`: at least 2-3 public example test cases with input and expected output
     - `hiddenCases`: at least 8-12 diverse, robust test cases testing edge bounds (e.g. negative numbers, duplicates, empty/single element, large scale, impossibility case returning -1)
   - The seed script must be idempotent (upsert by `slug`).

3. **Atomic Transaction & Helper Utilities (`packages/db/src/queries.ts`)**:
   - `createGuestUser(username: string)`: creates guest user with 24h `sessionExpiry`, default 1200 MMR, 0 trophies.
   - `resolveMatchTransaction(txParams)`: implements the atomic transaction from PRD Section 8.2:
     - Validates match is in `ACTIVE` or `JUDGING` status
     - Updates match status to `COMPLETED`, sets `verdict`, `winnerId`, `endedAt`
     - Updates both players' `trophies` and `mmr` atomically with rating deltas
     - Records versioned audit entries in `RatingHistory`
     - Idempotent: returns cleanly if match is already completed

4. **Testing Harness**:
   - Install Vitest in `apps/server` (or `packages/db`).
   - Write unit tests (`packages/db/tests/db.test.ts` or `apps/server/tests/db.test.ts`) that verify:
     - Problem bank data structure integrity (all 5 problems have valid starters, sample cases, and >= 8 hidden cases).
     - Atomic match resolution transaction calculations and idempotency.

5. **Verification**:
   - `prisma generate` succeeds without error.
   - All tests pass cleanly (`npm test`).
   - Build succeeds across workspaces.
