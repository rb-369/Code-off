# Product Requirements Document (PRD)
## Project: Code Off — Real-Time 1v1 Competitive Coding Arena

**Status**: Approved & Architecturally Hardened  
**Version**: 1.1.0  
**Target Release**: Phase 1 MVP  
**Authors**: Code Off Engineering & Product Team  

---

## 1. Executive Summary & Vision

**Code Off** is a real-time, head-to-head 1v1 competitive coding platform inspired by the fast-paced matchmaking and trophy progression loops of *Brawl Stars* and *Clash Royale*. 

Unlike traditional asynchronous competitive programming sites (such as LeetCode or HackerRank), Code Off transforms algorithmic problem-solving into a spectator-level duel: players match in real-time, solve DSA problems under pressure, track their opponent's progress through a fog-of-war HUD, and climb rank tiers.

### Core Value Propositions
- **High-Adrenaline 1v1 Duels**: Synchronized problem release, live opponent test-case progress bars, and high-stakes countdowns.
- **Fair Dual-Tier Ranking**: Hidden MMR (Elo) for balanced matchmaking, separated from visible Trophies and Ranks for aspirational ladder climbing.
- **Layered Anti-Cheat Deterrence**: Server-authoritative telemetry, Monaco-level clipboard restrictions, and an observable 3-strike policy that refuses to punish accidental window blurs.
- **Battle-Hardened Resilience**: Atomically resolved matches, idempotent event processing, unpausing server-authoritative clock with a 60-second reconnect grace period, and Judge0 platform outage insurance.

---

## 2. User Roles & Account Architecture

To optimize both viral user onboarding and ranked competitive integrity, Code Off provides a strict two-tier account system:

```
+---------------------------------------------------------------------------------+
|                                USER ACCOUNTS                                    |
+------------------------------------+--------------------------------------------+
| GUEST ACCOUNT                      | REGISTERED ACCOUNT                         |
| • 1-Click instant generation       | • GitHub, Google OAuth or Verified Email   |
| • Ephemeral UUID & "Coder#XXXX"    | • Persistent Profile, Avatar, & Custom Tag |
| • Casual / Unranked Queues Only    | • Full Ranked Queue Access                 |
| • Private Friend Matches Allowed   | • Persistent Trophies & Hidden MMR         |
| • Strict IP/Session Rate Limits    | • Global Leaderboards & Match History      |
| • Expiration: 24h TTL              | • Anti-Cheat Audit Ledger & Karma Score    |
| • Seamless Upgrade to Registered   | • Multi-device Session Management          |
+------------------------------------+--------------------------------------------+
```

### 2.1 Guest Play Flow
1. User clicks **"Play as Guest"** on the landing page.
2. The backend generates a cryptographically signed, short-lived JWT session containing a random handle (e.g., `BitBrawler#4109`) and a temporary guest ID with a 24-hour expiration TTL.
3. Guests have full access to:
   - Practice Arena against sample problems.
   - Casual (Unranked) 1v1 matchmaking pool.
   - Private custom rooms via 6-character room codes.
4. **Restricted Guardrails**: Guests cannot queue into the Ranked ladder, earn persistent leaderboard trophies, or flood the Judge0 runner (rate-limited to 3 submissions/minute; max 1 active execution).

### 2.2 Account Upgrade & Migration
At any point during or after a session, a guest can click **"Claim Account / Register"**:
- The backend wraps account creation and historical data migration in a single atomic database transaction.
- Eligible unranked match history is migrated; guest tokens are invalidated to prevent reward duplication or multiple claims.

---

## 3. Core Battle Modes & Phased Roadmap

```
+------------------------------------------------------------------------------+
|                               GAME MODES                                     |
+------------------------------------------------------------------------------+
| [PHASE 1 MVP]                                                                |
| 1. Classic Duel: 1 DSA Problem, 10-15 Min Countdown, Speed & Test Pass       |
|                                                                              |
| [PHASE 1.5]                                                                  |
| • Ranked Ladder (Elo MMR + Trophies)                                         |
| • Private Rooms (Custom Friendly Lobbies)                                    |
| • Reconnect Engine (60s Grace Period, Clock Unpaused)                        |
| • Realistic Anti-Cheat Telemetry & 3-Strike Ledger                           |
|                                                                              |
| [PHASE 2]                                                                    |
| 2. Blitz Duel: Best-of-3 Micro-Problems (3-5 mins per round)                 |
| 3. Gauntlet Race: 3 Problems (Easy, Medium, Hard), 20-min points race        |
|                                                                              |
| [PHASE 3]                                                                    |
| • AI Webcam Gaze & Mobile Phone Detection Model                              |
| • Seasonal Trophy Resets & Battle Pass Rewards                               |
+------------------------------------------------------------------------------+
```

### 3.1 Phase 1 Core: Classic Duel
- **Format**: 1v1 head-to-head match on a single DSA problem.
- **Match Duration**: 10 to 15 minutes (configured per problem difficulty).
- **Languages**: Python 3, JavaScript (Node.js 20), C++ (GCC 12), Java (OpenJDK 17).
- **In-Match HUD**: Split-pane interface featuring problem description, Monaco code editor, test console, and live Opponent Fog-of-War Status.

### 3.2 Phase 2 Additions: Blitz & Gauntlet
- **Blitz (Best of 3)**:
  - 3 fast rounds. Each round introduces a focused, single-function problem (e.g. string manipulation, array sliding window).
  - Round ends the moment one player passes 100% test cases. First to 2 round wins takes the match.
- **Gauntlet Race (Point Attack)**:
  - 3 problems unlocked simultaneously: Easy (100 pts), Medium (250 pts), Hard (500 pts).
  - Players can jump between problems in any order. The player with the highest score at the 20-minute mark (or first to 850 pts) wins.

---

## 4. Authoritative Winner Determination & Tie-Breaking

The backend is the **sole single source of truth**. Client-side timestamps, local test results, or browser claims are completely ignored when determining match outcomes.

### 4.1 Competitive Resolution Rules

```
                                [ MATCH CONCLUDES ]
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 ▼                                               ▼
      [ AT LEAST ONE PASSES 100% ]                    [ TIMER HITS 00:00 ]
                 │                                               │
        ┌────────┴────────┐                              [ ENTER 'JUDGING' ]
        ▼                 ▼                           (10-15s Grace for in-flight)
[ ONLY 1 PASSES ]   [ BOTH PASS ]                                │
        │                 │                                      ▼
 Winner: Passed     Compare Server Acceptance             [ EVALUATE FINAL ]
                    Timestamps: T_a & T_b                        │
                          │                                      │
            ┌─────────────┴─────────────┐                        ▼
            ▼                           ▼              Compare Hidden Tests Passed
  |T_a - T_b| <= 500ms        |T_a - T_b| > 500ms                │
            │                           │               ┌────────┴────────┐
      Verdict: DRAW              Earlier Confirmed      ▼                 ▼
                                 Timestamp Wins       Unequal           Equal
                                                        │                 │
                                                   Higher Count     Verdict: DRAW
                                                   Wins Match       (NO runtime tie-breaker)
```

1. **First Fully Accepted Solution Wins**:
   - The first player whose submission passes **100% of hidden test cases** is awarded the win, subject to the draw window rule below.
2. **Configurable Server Draw Window (Default: 500 ms)**:
   - When Player A's submission is confirmed 100% Accepted at server time `T_a`, the server does not immediately close the match. It allows a configurable window (`CONFIG_DRAW_WINDOW_MS = 500ms`) for any currently in-flight submission from Player B to complete evaluation.
   - If Player B's submission was submitted before or within this window and is confirmed 100% Accepted with `|T_a - T_b| <= 500ms`, the match is declared an **Official Draw**. Both players receive modest positive rating adjustments for solving the problem; neither loses trophies.
   - If `|T_a - T_b| > 500ms`, the player with the earlier confirmed timestamp wins.
3. **Deadline & The "Judging" Grace Period (Buzzer-Beater Handling)**:
   - When the match clock reaches `00:00`, the match enters an interim `JUDGING` state (max 10–15 seconds).
   - Any submission initiated and timestamped by the server *before* `00:00` is allowed to complete evaluation.
   - Submissions initiated *after* `00:00` are rejected.
4. **Timeout Resolution (Neither Passed 100%)**:
   - After in-flight evaluations finish, the server compares the total number of hidden test cases passed.
   - The player who passed more hidden tests wins (e.g., 9/12 beats 7/12).
   - If both players passed the exact same number of hidden tests (e.g. 7/12 vs 7/12), the match is declared an **Official Draw**.
5. **No Execution Runtime Tie-Breakers**:
   - **Execution runtime is strictly banned as a competitive tie-breaker**. Infrastructure scheduling variance, cloud VM noise, and language-specific overheads (e.g. Python vs C++) make runtime unfair as a decider. Ties resolve cleanly as Draws.

---

## 5. Dual-Tier Rating System: MMR & Trophies

To prevent trophy farming, smurfing, and artificial rating inflation, Code Off separates matchmaking skill from ladder progression:

```
+--------------------------------------------------------------------------------+
|                             DUAL RATING ENGINE                                 |
+-----------------------------------+--------------------------------------------+
| HIDDEN MMR (Matchmaking Rating)   | VISIBLE TROPHY LADDER                      |
| • Standard Elo rating (K-factor)  | • Progression scale (0 to 5000+ Trophies)  |
| • Tracks true underlying skill    | • Unlocks rank badges and visual arena tiers|
| • Determines matchmaking pools    | • Displayed prominently on player cards    |
| • Never reset or decayed          | • Features beginner loss protections       |
+-----------------------------------+--------------------------------------------+
```

### 5.1 Rank Tiers

| Tier Name | Trophy Range | Base Win | Base Loss | Loss Protection Rules |
| :--- | :--- | :--- | :--- | :--- |
| **Bronze (Novice)** | 0 – 499 | +32 | -0 to -5 | **Full Beginner Protection**: Players cannot drop below 0. Max loss is -5. |
| **Silver (Apprentice)** | 500 – 999 | +30 | -12 | Moderate protection: Loss reduced by 50% on close matches. |
| **Gold (Competitor)** | 1,000 – 1,499 | +28 | -20 | Standard competitive dynamics. |
| **Diamond (Master)** | 1,500 – 1,999 | +25 | -24 | Strict competitive dynamics. |
| **Master (Grandmaster)** | 2,000 – 2,499 | +22 | -26 | High-stakes matches; win streaks rewarded. |
| **Legend (Elite 500)** | 2,500+ | +18 | -28 | Top leaderboard; strict MMR parity required. |

### 5.2 Dynamic Matchmaking Queue
1. **Queue Isolation**: Matchmaking operates through a dedicated `MatchmakingQueue` model. A `Match` record is created only when two compatible players are successfully paired.
2. **Initial Search**: The backend searches for an opponent within `MMR ± 50` and `Trophies ± 150`.
3. **Expansion Windows**:
   - At `t = 10s`: Window expands to `MMR ± 120`.
   - At `t = 25s`: Window expands to `MMR ± 250`.
   - At `t = 45s`: Match with closest available player or offer a practice sparring bot.
4. **Private Rooms**: Custom matches created with 6-digit codes bypass the ranked matchmaking queue and have **zero impact on Trophies or MMR**.

### 5.3 Meaningful Progress & Close-Match Mitigations
If a player loses in ranked play, their trophy deduction is tempered by how competitive the match was:
- **Sub-500ms Loss / Near-Miss**: If the loser submitted an accepted solution within 30 seconds of the winner, trophy loss is reduced by **60%**.
- **High Test Progress**: In timeout scenarios where the loser completed ≥ 75% of hidden tests, trophy loss is reduced by **40%**.
- **Zero Activity / Abandonment Penalty**: If a player submits no code, passes 0 tests, or forfeits via anti-cheat strikes, maximum trophies are deducted (-32), with no loss protection applied.

---

## 6. Hardened Judge0 Execution Pipeline

Code evaluation is the most critical backend dependency. The system must reliably handle sandboxed code, process timeouts, execution failures, and prevent test-suite reverse engineering.

```
+------------------------------------------------------------------------------+
|                         JUDGE0 EVALUATION WORKFLOW                           |
+------------------------------------------------------------------------------+
| 1. Client Dispatches Submission                                              |
|    • Payload: { matchId, sourceCode, languageId, idempotencyKey }            |
|    • Rate limit check: Max 1 active submission per player; 5s cooldown       |
|                                                                              |
| 2. Backend Submission Lifecycle                                              |
|    • Submission state initialized: QUEUED                                    |
|    • Validates match status is ACTIVE or JUDGING                              |
|    • Packages code into server-side test harness with hidden cases           |
|                                                                              |
| 3. Execution & Sandboxed Grading                                             |
|    • Status transitioned: RUNNING                                            |
|    • Dispatched to Judge0 with fixed limits: CPU 2.0s, RAM 256MB, Wall 5.0s  |
|    • Fixed evaluation timeout budget: 10.0 seconds                           |
|                                                                              |
| 4. Verdict Classification                                                    |
|    • Distinction: WRONG_ANSWER vs COMPILATION_ERROR vs TLE vs MLE vs OUTAGE  |
|    • Transient 5xx infrastructure errors retried up to 2 times               |
|    • Valid Wrong Answers / Compile Errors are NEVER retried as outages       |
|                                                                              |
| 5. Sanitized Result Dispatch                                                 |
|    • Client receives: { passedCount, totalCount, status }                    |
|    • NEVER exposes hidden test inputs, outputs, or internal stack traces     |
+------------------------------------------------------------------------------+
```

### 6.1 Submission State Machine & Error Taxonomies

| Status Category | Cause | Retry Action | Match Consequence |
| :--- | :--- | :--- | :--- |
| **ACCEPTED** | Code produces exact expected output for 100% of hidden tests. | None (Success). | Potential match victory; triggers server timestamping. |
| **WRONG_ANSWER** | Code outputs mismatched result on case $N$. | **NO RETRY**. | Recorded as normal failed attempt. |
| **TIME_LIMIT_EXCEEDED (TLE)** | Execution exceeded CPU/wall time quota (e.g. infinite loop). | **NO RETRY**. | Recorded as normal failed attempt. |
| **MEMORY_LIMIT_EXCEEDED (MLE)** | Code exceeded 256MB allocated memory limit. | **NO RETRY**. | Recorded as normal failed attempt. |
| **COMPILATION_ERROR** | Syntax/typing error during compilation. | **NO RETRY**. | Sanitized compiler error returned to author only. |
| **JUDGE_INFRA_TIMEOUT / 5XX** | Judge0 service unavailable or unresponsive after 10s. | **Bounded Retry (x2)** | If retry fails: Match marked `VOID_SYSTEM_OUTAGE`. No rating penalty. |

### 6.2 Test Suite Security & Privacy
- **Zero Client Exposure**: Hidden test inputs and expected outputs reside exclusively in the backend database. They are never transmitted over WebSockets or REST APIs.
- **Minimal Feedback**: When a test fails, the client is informed only of the test index (e.g., *"Failed on test 4 of 10"*). Input parameters, diffs, and execution dumps for hidden tests are omitted to prevent reconstruction of the problem's private test suite.

### 6.3 Judge0 Security Boundary & Isolation Protocol
Judge0 is a high-risk security boundary handling untrusted user-submitted code. The system enforces strict isolation guarantees:

1. **Credential & Header Isolation**:
   - The Judge0 API host URL and authentication keys (`JUDGE0_API_KEY`) reside exclusively in backend environment variables.
   - Clients never interact directly with Judge0; all execution requests are authenticated and authorized by the Node.js backend.
2. **Language ID Allowlist**:
   - The backend strictly validates `languageId` against an immutable server allowlist:
     - Python 3 (`languageId: 71`)
     - JavaScript Node.js (`languageId: 63`)
     - C++ GCC (`languageId: 54`)
     - Java OpenJDK (`languageId: 62`)
   - Any client payload requesting unapproved compilers or shell interpreters is rejected immediately with HTTP 400.
3. **Non-Negotiable Server Execution Limits**:
   - Clients are strictly barred from setting execution parameters. The backend overrides and hardcodes all runtime bounds:
     - `cpu_time_limit`: 2.0 seconds
     - `wall_time_limit`: 5.0 seconds
     - `memory_limit`: 256,000 KB (256 MB)
     - `max_file_size`: 1,024 KB (1 MB)
     - `max_output_size`: 64 KB (prevents memory exhaustion via infinite print/stdout loops)
4. **Quota Exhaustion & DoS Prevention**:
   - **Per-User Quotas**: Strictly max 1 in-flight submission per player; enforced 5-second submission cooldown between attempts.
   - **Per-Match Submission Ceiling**: Max 15 submissions per player per match to protect Judge0 compute capacity from automated flood attacks.
   - **Submission State Locking**: The backend rejects subsequent submissions until the current submission transitions out of `QUEUED` and `RUNNING`.
5. **Execution Network Sandboxing & Secret Protection**:
   - Judge0 worker containers must run on an isolated Docker network bridge without access to the host, internal PostgreSQL database, Redis, or cloud metadata endpoints (`169.254.169.254`).
   - Outbound internet access from the sandbox container is disabled (`--net none` or strict egress blocking) to prevent untrusted code from exfiltrating environment variables, fetching remote exploits, or executing reverse shells.
6. **Error Classification & Fault Attribution**:
   - **Contestant Code Failures** (`WRONG_ANSWER`, `COMPILATION_ERROR`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, Non-zero exit code): Attributed entirely to user code. Never retried; counts as a valid match submission attempt.
   - **Judging Infrastructure Failures** (HTTP 502/503/504, Judge0 queue timeout > 10s, daemon crash): Attributed to infrastructure. Bounded retry (max 2 attempts). If unrecovered, transitions match into `VOID_SYSTEM_OUTAGE` with zero rating impact.

---

## 7. Realistic Anti-Cheat Deterrence & Telemetry

Code Off adopts a pragmatic stance: **anti-cheat is a system of layered deterrence, behavioral logging, and server-authoritative penalties**, rather than impossible browser sandboxing guarantees.

```
+--------------------------------------------------------------------------------+
|                         LAYERED ANTI-CHEAT ARCHITECTURE                        |
+--------------------------------------------------------------------------------+
| 1. Monaco Editor Interception (Deterrence)                                     |
|    • Custom internal clipboard buffer: Copy/paste within the editor is allowed |
|    • Ordinary external clipboard paste events intercepted where possible       |
|    • Avoids blocking OS accessibility tools or assistive technologies          |
|                                                                                |
| 2. Telemetry & Focus Monitoring (Evidence Gathering)                           |
|    • Window blur / focus loss triggers non-punitive focus banner               |
|    • BLUR IS NOT A STRIKE (Prevents false positives on OS alerts/clicks)       |
|    • Tab switch timestamps and duration logged in match audit trail            |
|                                                                                |
| 3. Server-Authoritative 3-Strike Ledger (Enforcement)                          |
|    • Client cannot report or increment its own strikes                         |
|    • Server evaluates telemetry events with debouncing and confidence scoring  |
|    • Strike 1: Informational HUD toast + audible chime                         |
|    • Strike 2: High-priority warning modal + 5s input freeze                   |
|    • Strike 3: Technical match forfeit + audit record filed                    |
+--------------------------------------------------------------------------------+
```

### 7.1 Observable Policy Violations vs Inferred Intentions

| Event | Client Trigger | Server Evaluation | Action Taken |
| :--- | :--- | :--- | :--- |
| **External Clipboard Paste** | Monaco intercepts paste data originating from outside editor buffer. | Debounced (max 1 event / 5s). Evaluates size and source. | **Strike Issued** if non-internal paste verified. |
| **Window Blur / Tab Switch** | `window.onblur` or `document.visibilitychange == 'hidden'`. | **Telemetry Only**. Log duration and frequency. | **NO STRIKE**. Displays banner: *"Return to battle window"*. |
| **Abnormal Typing Burst** | Large block of text inserted rapidly. | Evaluated server-side; accounts for IME, snippet expansion, and autofill. | Flagged for audit if unassociated with internal copy. No instant forfeit. |

---

## 8. Resilience, Disconnection & Transactional Integrity

### 8.1 Server-Authoritative Timer & Unpaused Grace Period
- **The Match Clock Never Pauses**: When a player disconnects, the authoritative match clock on the server **continues running**. Pausing on disconnect creates an exploitable attack vector where losing players can unplug network adapters to freeze opponents.
- **60-Second Reconnection Grace Period**:
  - A disconnected player has **60 seconds** (or until the match clock reaches `00:00`, whichever is shorter) to reconnect.
  - The opponent's HUD displays: *"Opponent reconnecting... [Timer: 45s]"*. The opponent can continue coding and submitting solutions unimpeded.
  - If the disconnected player reconnects in time: full match state, server clock, code buffers, and opponent progress are restored.
  - If the grace period expires without reconnection: the match concludes as a **Technical Forfeit Defeat** for the absent player.

### 8.2 Database Transactions & Concurrency Safety
All match resolution logic is guarded by row-level state checks and executed inside an atomic PostgreSQL transaction using Prisma:

```typescript
await prisma.$transaction(async (tx) => {
  // 1. Lock match row and verify status transition is valid
  const match = await tx.match.findUnique({
    where: { id: matchId }
  });
  
  if (match.status === 'COMPLETED' || match.status === 'VOID_SYSTEM_OUTAGE') {
    return; // Idempotent exit
  }

  // 2. Transition match status
  await tx.match.update({
    where: { id: matchId },
    data: {
      status: 'COMPLETED',
      verdict,
      winnerId,
      endedAt: new Date()
    }
  });

  // 3. Update both players' rating state atomically
  await tx.user.update({
    where: { id: p1Id },
    data: { trophies: { increment: p1TrophyDelta }, mmr: p1NewMmr }
  });
  await tx.user.update({
    where: { id: p2Id },
    data: { trophies: { increment: p2TrophyDelta }, mmr: p2NewMmr }
  });

  // 4. Record versioned rating audit entries
  await tx.ratingHistory.createMany({
    data: [
      { userId: p1Id, matchId, trophiesBefore: p1.trophies, trophiesAfter: p1.trophies + p1TrophyDelta, mmrBefore: p1.mmr, mmrAfter: p1NewMmr, algorithmVersion: 'ELO_V1' },
      { userId: p2Id, matchId, trophiesBefore: p2.trophies, trophiesAfter: p2.trophies + p2TrophyDelta, mmrBefore: p2.mmr, mmrAfter: p2NewMmr, algorithmVersion: 'ELO_V1' }
    ]
  });
});
```

---

## 9. Technical Architecture & Data Model

```
+------------------------------------------------------------------------------+
|                              SYSTEM TOPOLOGY                                 |
+------------------------------------------------------------------------------+
| CLIENT TIER                                                                  |
| • Next.js 14+ (App Router, React 19, TypeScript)                             |
| • Monaco Editor (@monaco-editor/react) with custom Dark Arcade Theme         |
| • Vanilla CSS & Tailwind with Glassmorphism, HSL Gamified Color Palette      |
| • Socket.IO Client for bidirectional low-latency game state                  |
|                                                                              |
| REAL-TIME & API TIER                                                         |
| • Node.js / Express Server with Socket.IO                                    |
| • Matchmaker Queue Worker & Room Lifecycle Manager                           |
| • Per-socket Authentication & Match Authorization middleware                 |
| • Rate-limiter (express-rate-limit + in-memory / Redis token bucket)         |
|                                                                              |
| DATA & EVALUATION TIER                                                       |
| • PostgreSQL relational database for users, matches, telemetry, and ratings  |
| • Prisma ORM with strictly typed migrations and ACID transactions            |
| • Judge0 API CE instance for sandboxed code evaluation                       |
| • Curated Problem Repository with Versioned Seed JSONs                       |
+------------------------------------------------------------------------------+
```

### 9.1 Data Model (Hardened Prisma Schema)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum AccountType {
  GUEST
  REGISTERED
}

enum GameMode {
  CLASSIC_DUEL
  BLITZ_BO3
  GAUNTLET_RACE
}

enum MatchStatus {
  PREPARING
  ACTIVE
  JUDGING
  RECONNECTING
  COMPLETED
  FORFEITED
  VOID_SYSTEM_OUTAGE
}

enum ResultVerdict {
  PLAYER_A_WIN
  PLAYER_B_WIN
  DRAW
  NO_CONTEST
}

enum SubmissionStatus {
  QUEUED
  RUNNING
  ACCEPTED
  WRONG_ANSWER
  TIME_LIMIT_EXCEEDED
  MEMORY_LIMIT_EXCEEDED
  COMPILATION_ERROR
  JUDGE_ERROR
}

model User {
  id              String          @id @default(uuid())
  username        String          @unique
  email           String?         @unique
  passwordHash    String?
  avatarUrl       String?
  accountType     AccountType     @default(GUEST)
  trophies        Int             @default(0)
  highestTrophies Int             @default(0)
  mmr             Float           @default(1200.0)
  sessionExpiry   DateTime?       // 24h TTL for guest accounts
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  queueEntry      MatchmakingQueue?
  matchesAsA      Match[]         @relation("PlayerA")
  matchesAsB      Match[]         @relation("PlayerB")
  submissions     Submission[]
  ratingLogs      RatingHistory[]
}

model MatchmakingQueue {
  id              String          @id @default(uuid())
  userId          String          @unique
  user            User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  mode            GameMode        @default(CLASSIC_DUEL)
  isRanked        Boolean         @default(true)
  mmr             Float
  trophies        Int
  queuedAt        DateTime        @default(now())
}

model Problem {
  id              String          @id @default(uuid())
  slug            String          @unique
  version         Int             @default(1)
  title           String
  difficulty      String          // "EASY" | "MEDIUM" | "HARD"
  description     String          @db.Text
  timeLimitSec    Float           @default(2.0)
  memoryLimitMb   Int             @default(256)
  
  // Starters per language
  starterPython   String          @db.Text
  starterJs       String          @db.Text
  starterCpp      String          @db.Text
  starterJava     String          @db.Text
  
  // Test cases
  sampleCases     Json            // Public tests [{input, expected}]
  hiddenCases     Json            // Judge tests [{input, expected}]
  
  matches         Match[]
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
}

model Match {
  id              String          @id @default(uuid())
  mode            GameMode        @default(CLASSIC_DUEL)
  isRanked        Boolean         @default(true)
  status          MatchStatus     @default(PREPARING)
  
  // Players are always established when Match record is instantiated
  playerAId       String
  playerA         User            @relation("PlayerA", fields: [playerAId], references: [id])
  playerBId       String
  playerB         User            @relation("PlayerB", fields: [playerBId], references: [id])
  
  problemId       String
  problem         Problem         @relation(fields: [problemId], references: [id])
  
  verdict         ResultVerdict?
  winnerId        String?
  
  p1TrophyDelta   Int             @default(0)
  p2TrophyDelta   Int             @default(0)
  p1MmrDelta      Float           @default(0.0)
  p2MmrDelta      Float           @default(0.0)
  
  p1Strikes       Int             @default(0)
  p2Strikes       Int             @default(0)
  
  startedAt       DateTime?
  deadlineAt      DateTime?       // Authoritative server deadline
  endedAt         DateTime?
  idempotencyKey  String          @unique
  
  submissions     Submission[]
  telemetryLogs   TelemetryEvent[]
  createdAt       DateTime        @default(now())
}

model Submission {
  id                String            @id @default(uuid())
  idempotencyKey    String            @unique
  matchId           String
  match             Match             @relation(fields: [matchId], references: [id])
  userId            String
  user              User              @relation(fields: [userId], references: [id])
  
  languageId        Int               // Judge0 language ID
  sourceCode        String            @db.Text
  status            SubmissionStatus  @default(QUEUED)
  passedCount       Int               @default(0)
  totalCount        Int               @default(0)
  failedCaseIndex   Int?              // Index of first failed test (never input/output)
  runtimeSec        Float?
  memoryKb          Int?
  compilerOutput    String?           @db.Text // Sanitized; only shown to submitter
  
  serverReceivedAt  DateTime          @default(now())
  serverVerdictAt   DateTime?         // Confirmed acceptance timestamp
}

model TelemetryEvent {
  id              String            @id @default(uuid())
  matchId         String
  match           Match             @relation(fields: [matchId], references: [id])
  userId          String
  eventType       String            // "EXTERNAL_PASTE_ATTEMPT", "WINDOW_BLUR", "RECONNECT"
  details         Json?
  timestamp       DateTime          @default(now())
}

model RatingHistory {
  id                String          @id @default(uuid())
  userId            String
  user              User            @relation(fields: [userId], references: [id])
  matchId           String
  trophiesBefore    Int
  trophiesAfter     Int
  mmrBefore         Float
  mmrAfter          Float
  algorithmVersion  String          @default("ELO_V1")
  createdAt         DateTime        @default(now())
}
```

---

## 10. In-Match UI/UX Specifications (The "Brawl Stars" Aesthetic)

1. **Design System & Palette**:
   - **Backgrounds**: Deep void slate (`#0B0F19`) and dark carbon (`#111827`) with subtle animated radial gradients.
   - **Accents**: Neon Cyan (`#00F0FF`) for Player A; Neon Magenta / Amber (`#FF0055`, `#FFB800`) for Opponent / Warnings; Emerald Green (`#10B981`) for passing tests.
   - **Typography**: Display font for ranks and countdowns (*Outfit* or *Chakra Petch*), clean monospace for Monaco editor (*JetBrains Mono* or *Fira Code*).
2. **The Fog-of-War Opponent HUD**:
   - Fixed header bar with both players' avatars, handles, trophy badges, and health/test progress meters.
   - Opponent's code is hidden during the match.
   - Live Opponent Status Pill: *"Typing..."*, *"Running Tests..."*, *"Passed 7/12 Tests"*, *"Compilation Error"*.
3. **Sound Effects & Haptics (Web Audio API)**:
   - Subtle countdown tick in the final 30 seconds.
   - Distinctive pass chime when running test cases.
   - Buzzer tone on anti-cheat warnings / strike events.
   - Triumphant fanfare / defeat rumble on match completion.

---

## 11. Implementation Phases & Milestones

```
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 1: Project Setup & Execution Engine                          │
│ • Next.js frontend + Node.js/Express WebSocket server scaffold         │
│ • PostgreSQL database schema with Prisma migrations                    │
│ • Hardened Judge0 API runner integration with retry bounds & quotas    │
│ • Curated, versioned problem seed library with hidden test suites      │
├────────────────────────────────────────────────────────────────────────┤
│ MILESTONE 2: Real-time 1v1 Battle Arena                                │
│ • Separate MatchmakingQueue engine & Socket.IO room lifecycle          │
│ • Monaco Editor with internal clipboard buffer & multi-language stubs  │
│ • Live Fog-of-War Opponent HUD & test execution feedback               │
│ • Classic 1v1 Duel game loop (500ms draw window, judging grace cutoff) │
├────────────────────────────────────────────────────────────────────────┤
│ MILESTONE 3: Rating Engine, Auth & Reconnects                          │
│ • Guest 1-click play + OAuth registration & account migration          │
│ • Hidden Elo MMR + Visible Trophy calculations (Loss protection)       │
│ • 60-second Reconnect Grace Period with unpaused server countdown     │
│ • Private friendly match room code system                              │
├────────────────────────────────────────────────────────────────────────┤
│ MILESTONE 4: Anti-Cheat Telemetry & Forensic Ledger                    │
│ • Realistic Monaco paste interception & server telemetry pipeline     │
│ • Server-authoritative 3-strike policy with debounce rate-limiting     │
│ • Blur telemetry logging (without punitive strikes)                    │
├────────────────────────────────────────────────────────────────────────┤
│ MILESTONE 5: Polish, Sound & Launch Readiness                          │
│ • Audio SFX, celebratory victory animations & trophy gain sequences    │
│ • Global Ranked Leaderboard & Match History profile tabs               │
│ • Comprehensive end-to-end testing & concurrency verification          │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 12. Sign-off & Next Steps

This revised PRD incorporates every architectural and edge-case refinement:
1. Unified match-resolution engine with a configurable 500ms draw window, 10–15s judging grace period, and elimination of runtime tie-breakers.
2. Hardened Judge0 execution pipeline with idempotency keys, submission state machines, and private test case security.
3. Exploitation-proof disconnect model with an unpausing authoritative server clock and 60-second reconnect window.
4. Realistic anti-cheat model treating blur as telemetry, enforcing server-authoritative strikes, and protecting accessibility.
5. Strict schema separation of `MatchmakingQueue` and `Match`, plus atomic database transactions for rating updates.

**Approved for Implementation Planning.**
