# Code Off — Architectural Progress & Context Summary

**File**: `progress_context.md`  
**Generated**: October 22, 2026  
**Status**: Architecture Finalized, PRD v1.1.0 Approved, Ready for Scaffolding & Subagent Execution  

---

## 1. Executive Vision & Core Concepts

**Code Off** is a real-time, head-to-head 1v1 competitive coding platform inspired by the fast-paced matchmaking and trophy progression loops of *Brawl Stars* and *Clash Royale*. 

- **Primary Game Loop**: Two players match in real-time, receive identical DSA challenges with synchronized countdowns, write code in a sandboxed Monaco editor, monitor opponent progress through a live "fog-of-war" HUD (test-case progress bars, typing indicators), and climb rank tiers.
- **Dual Rating Philosophy**: Separate hidden MMR (Elo) for fair, skill-balanced matchmaking from visible Trophies and Ranks for aspirational ladder climbing.
- **Pragmatic Battle Integrity**: Layered anti-cheat deterrence, internal clipboard isolation, and server-authoritative event logging—explicitly acknowledging that window blur alone is never treated as a cheating strike.

---

## 2. Technical Stack & Architectural Decisions

```
+-------------------------------------------------------------------------------+
|                               SYSTEM ARCHITECTURE                             |
+-------------------------------------------------------------------------------+
| FRONTEND TIER                                                                 |
| • Framework: Next.js 14+ (App Router, React 19, TypeScript)                   |
| • Code Editor: Monaco Editor (@monaco-editor/react) with custom Dark Arcade   |
| • Styling: Vanilla CSS + Tailwind CSS (Glassmorphism, Neon Cyber/Brawl HSL)   |
| • Audio: Web Audio API synthesis for countdown ticks, pass chimes, buzzers   |
| • Communication: Socket.IO Client for bidirectional game state sync           |
|                                                                               |
| BACKEND & REAL-TIME TIER                                                      |
| • Runtime: Node.js + Express (TypeScript)                                     |
| • Real-time Engine: Socket.IO Server with Redis Adapter support              |
| • Matchmaking Engine: Dedicated MatchmakingQueue worker with dynamic MMR span  |
| • Security: Per-socket JWT authentication, match authorization, rate limits   |
|                                                                               |
| DATA & EVALUATION TIER                                                        |
| • Database: PostgreSQL via Prisma ORM                                         |
| • State Safety: ACID Transactions (prisma.$transaction) & Idempotency keys    |
| • Code Judge: Self-hosted / Managed Judge0 CE instance                         |
| • Problem Bank: Curated, versioned DSA problems with hidden test suites       |
+-------------------------------------------------------------------------------+
```

---

## 3. Deep-Dive Design Decisions

### 3.1 Match Resolution & Tie-Breaking Engine
- **First 100% Accepted Wins**: The first confirmed submission passing 100% of hidden test cases is awarded the win.
- **Configurable 500ms Draw Window**: If both players pass 100% of hidden tests within `|T_accept_A - T_accept_B| <= 500ms` of server-confirmed time, the match is an official **Draw**. Both earn small rating bumps; neither loses trophies.
- **Buzzer-Beater Grace Period**: When the match clock hits `00:00`, the match enters an interim `JUDGING` state (10–15s). Submissions initiated before `00:00` are permitted to finish evaluation.
- **Timeout Scoring Fallback**: If neither passes 100%, the player who passed more hidden tests wins. If test counts are tied, the match is an official **Draw**.
- **No Runtime Tie-Breakers**: Execution runtime is strictly banned as a competitive tie-breaker due to language overheads, VM noise, and scheduling variance.

### 3.2 Hardened Judge0 Security Boundary & Isolation
- **Credential Protection**: `JUDGE0_API_KEY` and host URLs reside strictly in backend environment variables. Clients have zero direct network access to Judge0.
- **Language Allowlist**: Strict validation against approved compiler IDs:
  - Python 3 (`id: 71`)
  - Node.js JavaScript (`id: 63`)
  - C++ GCC (`id: 54`)
  - Java OpenJDK (`id: 62`)
- **Server-Enforced Execution Limits**: Clients cannot pass execution parameters. Server hardcodes:
  - CPU Limit: `2.0s` | Wall Clock: `5.0s` | RAM: `256 MB` | File: `1 MB` | Output: `64 KB`.
- **Quota & Flood Protection**: Max 1 in-flight submission per player, 5s submission cooldown, max 15 submissions per match.
- **Test Suite Privacy**: Hidden test inputs/outputs remain strictly in the database. Clients only receive `passedCount`, `totalCount`, and `failedCaseIndex` (e.g. *"Failed on test 4 of 10"*).
- **Network Sandboxing**: Judge0 runner containers run with `--net none` / egress blocking without access to PostgreSQL, Redis, or cloud metadata endpoints (`169.254.169.254`).
- **Error Taxonomy**:
  - Contestant errors (`WRONG_ANSWER`, `COMPILATION_ERROR`, `TLE`, `MLE`): standard failed attempts (never retried).
  - Infrastructure failures (5xx, daemon crashes): bounded retry (x2). If unresolved, triggers `VOID_SYSTEM_OUTAGE` with zero rating impact.

### 3.3 Disconnect, Timer & Resilience Model
- **Authoritative Clock**: Server clock **never pauses** during disconnects, closing the freeze exploit.
- **60-Second Reconnection Grace Period**: A disconnected player has 60 seconds (or remaining match time) to rejoin. The opponent's HUD displays reconnection status while they continue coding unimpeded.
- **State Recovery**: Reconnecting players restore full server state snapshot. Idempotency keys prevent replay attacks or duplicate submissions.

### 3.4 Anti-Cheat Telemetry & 3-Strike Ledger
- **Layered Deterrence**: Focuses on observable, enforceable events rather than brittle client sandboxing.
- **Monaco Isolation**: Intercepts external paste; allows internal copy/paste within editor buffer.
- **Blur is Telemetry Only**: Window blur and tab visibility changes display a reminder banner and log timestamps, but **never trigger strikes**.
- **Server-Authoritative Strikes**:
  - Strike 1: Warning HUD toast + audio chime.
  - Strike 2: High-priority warning modal + 5s editor lock.
  - Strike 3: Technical forfeit defeat.

### 3.5 Account Tiers & Dual Rating
- **Guest Accounts**: 1-click generation, temporary JWT session with 24-hour TTL, casual/unranked matchmaking and private rooms only. Rate-limited to 3 submissions/minute.
- **Registered Accounts**: GitHub/Google OAuth or verified email, ranked queue access, persistent Elo MMR and Trophies, global leaderboards.
- **Atomic Upgrade**: Guests can claim/upgrade accounts in a single database transaction, preserving eligible match history while invalidating temporary tokens.
- **Trophy Progression**: Bronze (0–499, full loss protection) up to Legend (2500+). Close-match mitigations reduce trophy losses for near-miss performances.

---

## 4. Hardened Database Schema Overview

The database models in `prisma/schema.prisma` are strictly separated:
- **`User`**: Account identity (Guest vs Registered), trophies, highest trophies, hidden MMR, session expiry.
- **`MatchmakingQueue`**: Dedicated queue model holding queued players with target MMR/Trophy brackets. Decouples queuing from active matches.
- **`Match`**: Instantiated only when two players are matched (`playerAId` and `playerBId` are always populated). Tracks match mode, status, authoritative deadline, strikes, and rating deltas.
- **`Problem`**: Versioned problem statements, difficulty, time/memory limits, language starter templates, sample cases, and hidden test suites.
- **`Submission`**: Idempotency key, language ID, sanitized status (`QUEUED`, `RUNNING`, `ACCEPTED`, etc.), passed test counts, runtime, memory, and server timestamps.
- **`TelemetryEvent`**: Audit trail for paste attempts, window blurs, and reconnect handshakes.
- **`RatingHistory`**: Versioned rating audit ledger recording `trophiesBefore/After`, `mmrBefore/After`, and `algorithmVersion`.

---

## 5. Phased Product Roadmap

- **Phase 1 (MVP)**: Classic 1v1 Duel, Monaco Editor with internal clipboard buffer, Judge0 runner integration, curated DSA problem library, and fog-of-war HUD.
- **Phase 1.5**: Ranked Elo MMR + Visible Trophy ladder, Private friend rooms (6-digit codes), 60s Reconnect Grace Engine, and 3-Strike telemetry ledger.
- **Phase 2**: Blitz Duel (Best-of-3, 3–5 min rounds) and Gauntlet Race (3 problems: Easy, Medium, Hard).
- **Phase 3**: AI Webcam gaze & mobile phone detection ML model, seasonal leaderboard resets, and battle passes.

---

## 6. Immediate Next Subagent Tasks (Milestone 1 Execution)

To execute Milestone 1 systematically, the following sequential subagent tasks are defined:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       MILESTONE 1 EXECUTION WORKSTREAMS                     │
├─────────────────────────────────────────────────────────────────────────────┤
│ TASK 1: Workspace & Monorepo Scaffolding                                    │
│ • Structure workspace with apps/web (Next.js 14) and apps/server (Node/ws)  │
│ • Configure TypeScript, ESLint, and shared package configs                  │
│                                                                             │
│ TASK 2: Database & Prisma Setup                                             │
│ • Initialize PostgreSQL database connection and write prisma/schema.prisma  │
│ • Run initial migration and generate Prisma Client                          │
│ • Create database seed script with initial curated DSA problems             │
│                                                                             │
│ TASK 3: Judge0 Execution Service Module                                     │
│ • Implement backend Judge0 client wrapper with language allowlist           │
│ • Integrate server-side test harness, hidden case injection, & limits       │
│ • Implement submission state machine (QUEUED -> RUNNING -> COMPLETED)       │
│ • Implement retry logic for 5xx infrastructure outages                      │
│                                                                             │
│ TASK 4: Real-time Battle Engine & Matchmaker                                │
│ • Scaffold Express server with Socket.IO                                    │
│ • Implement MatchmakingQueue worker with dynamic MMR bracket expansion      │
│ • Implement Room Lifecycle State Machine (PREPARING, ACTIVE, JUDGING, etc.) │
│ • Implement unpaused 60s reconnect grace period and server deadline clock  │
│                                                                             │
│ TASK 5: Frontend Arcade Arena & Monaco Integration                          │
│ • Build Next.js dark arcade theme (Brawl Stars palette, HSL tokens)        │
│ • Integrate Monaco Editor with language selector & internal clipboard buffer│
│ • Build Live Fog-of-War Opponent HUD (status pill, test pass progress meter)│
│ • Connect Web Audio API sound manager for SFX                               │
│                                                                             │
│ TASK 6: End-to-End Duel Validation                                          │
│ • Test 2-player matchmaking, simultaneous coding, and test submission       │
│ • Verify 500ms draw window, timeout fallback, and atomic rating updates     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Reference Files in Workspace
- [IDEA.md](file:///d:/web-dev-projects/code-off/IDEA.md): Original raw product concept.
- [PRD.md](file:///d:/web-dev-projects/code-off/PRD.md): Comprehensive, hardened Product Requirements Document (v1.1.0).
- [progress_context.md](file:///d:/web-dev-projects/code-off/progress_context.md): This architectural export and subagent task roadmap.
