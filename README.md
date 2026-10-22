<div align="center">

  <img src="apps/web/public/icon.svg" width="96" height="96" alt="Code Off Logo" />

  # Code Off

  ### Real-Time 1v1 Competitive Algorithmic Speed Coding Platform
  *Speed chess meets competitive programming.*

  [![Build & Test](https://img.shields.io/badge/tests-117%20passing-10b981?style=for-the-badge&logo=vitest&logoColor=white)](https://github.com/rb-369/Code-off)
  [![Next.js](https://img.shields.io/badge/Next.js%2014-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
  [![Socket.IO](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
  [![TypeScript](https://img.shields.io/badge/TypeScript%205-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Prisma](https://img.shields.io/badge/Prisma%20ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

  <p align="center">
    <a href="#-overview">Overview</a> •
    <a href="#-key-features">Key Features</a> •
    <a href="#-system-architecture">Architecture</a> •
    <a href="#-monorepo-layout">Monorepo Layout</a> •
    <a href="#-getting-started">Getting Started</a> •
    <a href="#-real-time-event-protocol">Socket Protocol</a> •
    <a href="#-curated-problem-bank">Problem Bank</a>
  </p>

</div>

---

## ⚡ Overview

Traditional competitive programming platforms (such as LeetCode or HackerRank) are asynchronous, static, and solitary.

**Code Off** reimagines algorithmic problem solving as a real-time, head-to-head 1v1 battle arena inspired by the fast-paced matchmaking and trophy progression loops of *Brawl Stars* and *Clash Royale*:

- **Synchronized 1v1 Matchmaking**: Match against peers of equal skill in seconds with dynamic MMR expansion brackets.
- **Fog-of-War Telemetry**: Track your rival's live keystroke state, test case pass counts, and connection health through an obscured tactical HUD without leaking their solution code or hidden test cases.
- **Authoritative Resolution Engine**: Matches are resolved server-side with an unpausing countdown clock, a configurable 500ms draw window, close-match loss mitigations, and an anti-cheat strike ledger.
- **Sandboxed Execution**: Submissions are executed across Python, JavaScript, C++, and Java with isolated test harnesses protected by dynamic cryptographic nonces to completely eliminate stdout tampering.

---

## 🏆 Key Features

### ⚔️ Real-Time 1v1 Battle Arena
- **Dynamic Queue Expansion**: Matchmaking search brackets expand progressively ($t=0\text{s}: \pm 50\text{ MMR}$, $t=10\text{s}: \pm 120\text{ MMR}$, $t=25\text{s}: \pm 250\text{ MMR}$) to minimize queue wait times while preserving match fairness.
- **Private Scrimmages**: Instant 6-character room codes (`#KJ92LA`) for private friend challenges.
- **Authoritative Server Clock**: The battle clock is strictly hosted on the server and never pauses. Disconnections grant a 60-second grace window with snapshot state restoration upon reconnect.
- **500ms Draw Window**: When both combatants solve 100% of test cases within 500ms of each other ($|T_A - T_B| \le 500\text{ms}$), the engine declares an official Draw.
- **Strict Tiebreaker Fairness**: Raw code execution time is banned as a tiebreaker to prevent hardware variance or network latency from deciding winners.

### 🛡️ Layered Anti-Cheat Defense
- **Clipboard Isolation**: Monaco editor is locked down to internal buffer copy-paste.
- **Observable 3-Strike Ledger**: External paste injections incur anti-cheat strikes (throttled to 1 strike per 5 seconds). 3 strikes result in immediate disqualification and forfeit.
- **Non-Punitive Focus Telemetry**: Window blurs and tab switches are logged as server telemetry for audit trails without penalizing accidental desktop notifications or trackpad gestures.

### 📈 Dual-Tier MMR & Trophy Ladder
- **Hidden Elo MMR**: True mathematical rating used exclusively for backend matchmaking pairing.
- **Visible Trophy Road**: High-stakes seasonal ladder across 6 tiers:
  - **Bronze**: $0 - 499$ 🏆 *(Beginner loss protection; max $-5$ loss)*
  - **Silver**: $500 - 999$ 🏆 *(Base $-12$ loss)*
  - **Gold**: $1000 - 1499$ 🏆 *(Base $-20$ loss)*
  - **Diamond**: $1500 - 1999$ 🏆 *(Base $-24$ loss)*
  - **Master**: $2000 - 2499$ 🏆 *(Base $-26$ loss)*
  - **Legend**: $2500+$ 🏆 *(Top leaderboard)*
- **Close-Match Mitigations**:
  - Near-miss finish ($<30\text{s}$ behind winner): **60% trophy loss reduction**.
  - Partial completion ($\ge 75\%$ of test cases passed): **40% trophy loss reduction**.
  - Match abandonment / rage quit: **$-32$ maximum penalty**.

### 🔒 Sandboxed Execution & Dynamic Nonce Security
- **Multi-Language Support**:
  - Python 3 (`python:3.10`)
  - Node.js (`node:20`)
  - C++ (`gcc:13`)
  - Java (`openjdk:17`)
- **Execution Resource Limits**: CPU: 2.0s • Wall Time: 5.0s • RAM: 256MB • Max Output: 64KB.
- **Dynamic Nonce Harnesses**: Every submission generates a unique UUID-based delimiter (`__JUDGE_OUTPUT_START_<nonce>__`). User stdout is intercepted and redirected, rendering stdout spoofing attacks mathematically impossible.
- **Submission Quota & Cooldown**: 5-second cooldown between runs; maximum 15 submissions per duel.

### 🎨 Linear-Grade Dark Precision Interface
- **Aesthetic**: Obsidian canvas (`#07090E`), double-bezel specular cards, high-contrast typography, and Ice Cyan accents (`#38BDF8`).
- **Web Audio API Synthesizer**: 100% procedurally synthesized sound effects (countdown warning ticks, submission chimes, buzzers, victory fanfare) with 0 external mp3 requests.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer["Frontend Client (Next.js 14)"]
        UI["Obsidian Precision UI & Fog-of-War HUD"]
        Monaco["Monaco Code Editor + Clipboard Isolation"]
        Audio["Web Audio API Sound Engine"]
        WSClient["Socket.IO Client Connection"]
    end

    subgraph ServerLayer["Backend Engine (Node.js & Express)"]
        WSServer["Socket.IO Gateway (Port 4000)"]
        Matchmaker["Matchmaker Service (MMR Brackets & Private Rooms)"]
        RoomManager["BattleRoom Lifecycle Manager"]
        AntiCheat["Anti-Cheat 3-Strike Ledger"]
        Resolution["Battle Resolution & Trophy Delta Engine"]
    end

    subgraph ExecutionLayer["Sandboxed Execution Layer"]
        RateLimiter["Submission Rate Limiter (5s Cooldown, 1 In-Flight)"]
        HarnessGen["Harness Generator (Dynamic Nonce Delimiters)"]
        Judge0["Judge0 CE API Cluster / Local Sandbox Runner"]
    end

    subgraph DataLayer["Persistence & Database Layer (Prisma)"]
        Prisma["Prisma ORM (PostgreSQL / SQLite)"]
        DB[(Users, Matches, Problems, Rating History)]
    end

    ClientLayer <-->|Real-Time Socket Events| ServerLayer
    ServerLayer --> RateLimiter
    RateLimiter --> HarnessGen
    HarnessGen --> Judge0
    Judge0 -->|Sanitized Verdict| ServerLayer
    Resolution -->|Atomic Transaction| Prisma
    Prisma --> DB
```

---

## 📁 Monorepo Layout

Code Off is structured as an npm workspaces monorepo:

```
code-off/
├── apps/
│   ├── server/                   # Real-time WebSocket battle engine & REST API
│   │   ├── src/
│   │   │   ├── services/         # Matchmaker, BattleRoomManager, JudgeService, HarnessGenerator
│   │   │   ├── sockets/          # Socket.IO battle handlers & telemetry sync
│   │   │   ├── routes/           # REST endpoints (/api/submissions, /api/health)
│   │   │   └── index.ts          # Server entry point (port 4000)
│   │   └── tests/                # Vitest battle engine & multi-client E2E duel tests
│   │
│   └── web/                      # Next.js 14 App Router frontend
│       ├── public/               # Favicon assets (icon.svg, favicon.svg)
│       └── src/
│           ├── app/              # Layout, metadata, icon route, page views
│           ├── components/       # CodeOffLogo, HeaderNav, LobbyView, BattleArena, OpponentHUD, TestConsole
│           └── lib/              # useBattleSocket hook, procedural Web Audio soundManager
│
├── packages/
│   ├── db/                       # Prisma schema, problem seed bank, atomic transactions
│   │   ├── prisma/               # schema.prisma & seed.ts
│   │   ├── src/                  # Curated problem library & query helpers
│   │   └── tests/                # Problem bank data validation tests
│   │
│   └── shared/                   # TypeScript domain contracts
│       └── src/                  # GameMode, MatchStatus, SocketEvents, DTOs, Config Constants
│
├── docs/                         # Architecture documentation & design specifications
├── PRD.md                        # Formal Product Requirements Document (v1.1.0)
└── package.json                  # Root workspaces configuration
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v18.18.0` or higher (`v20+` recommended)
- **npm**: `v9+` or `v10+`
- *(Optional)* **Docker**: For running a local Judge0 CE instance (an offline sandbox runner is included by default for development).

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/rb-369/Code-off.git
cd code-off
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the root (or configure individual workspace env files):

```bash
cp .env.example .env
```

Default development values:
```env
PORT=4000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:3000
DATABASE_URL="file:./dev.db" # or postgresql://postgres:postgres@localhost:5432/codeoff
JUDGE0_API_URL=http://localhost:2358
```

### 3. Initialize Database & Seed Problem Bank
```bash
# Generate Prisma client
npm run generate --workspace=@code-off/db

# Push schema or run migrations
npx prisma db push --schema=packages/db/prisma/schema.prisma

# Seed curated DSA problems
npm run seed --workspace=@code-off/db
```

### 4. Run Development Servers
Start both the backend Socket.IO engine and the Next.js frontend in parallel:

```bash
npm run dev
```

- **Frontend App**: [http://localhost:3000](http://localhost:3000)
- **Backend API & Sockets**: [http://localhost:4000](http://localhost:4000)

---

## 🧪 Testing & Verification

The platform maintains an automated test suite verifying matchmaking algorithms, 500ms draw windows, 60s reconnection grace snapshots, anti-cheat strike enforcement, and sandbox security:

```bash
# Run all workspace test suites
npm test

# Run backend unit & E2E duel tests
npm test --workspace=@code-off/server

# Run problem bank & database query tests
npm test --workspace=@code-off/db

# Monorepo production build check
npm run build
```

**Current Test Metrics:**
- `@code-off/db`: **36 passed** (problem structure, test suite limits, atomic transaction logic)
- `@code-off/server`: **81 passed** (battle room lifecycle, 500ms draw, 2-client E2E duels, anti-cheat, Judge0 harness nonces)
- **Total Passing Tests**: **117 / 117 (100% pass rate)**

---

## 📡 Real-Time Event Protocol

The arena uses bidirectional Socket.IO events typed end-to-end via `@code-off/shared`:

| Event Name | Direction | Payload Description |
|:---|:---:|:---|
| `join_queue` | Client $\to$ Server | `{ mode, isRanked }` - Enter matchmaking queue |
| `leave_queue` | Client $\to$ Server | Exit queue before a match is locked |
| `queue_status` | Server $\to$ Client | `{ status, elapsedSec, searchBracket }` |
| `create_private_room` | Client $\to$ Server | Generate 6-char private code for friend scrimmage |
| `join_private_room` | Client $\to$ Server | `{ roomCode, mode }` |
| `match_start` | Server $\to$ Client | Full match snapshot (Problem statement, templates, server deadline) |
| `submit_code` | Client $\to$ Server | `{ matchId, languageId, sourceCode, idempotencyKey }` |
| `submission_result` | Server $\to$ Client | Sanitized test results, passed count, failure index (zero hidden leaks) |
| `typing_indicator` | Client $\to$ Server | Debounced live typing status |
| `telemetry_event` | Client $\to$ Server | `{ eventType: 'WINDOW_BLUR' \| 'PASTE_ATTEMPT' }` |
| `opponent_telemetry` | Server $\to$ Client | Obscured fog-of-war telemetry pill updates |
| `match_ended` | Server $\to$ Client | Final verdict, trophy deltas, Elo MMR changes, and detailed match matrix |
| `reconnect_match` | Client $\to$ Server | Re-attaches to live duel within 60s grace period with clock synchronization |

---

## 📚 Curated Problem Bank

Code Off ships with five versioned DSA challenge modules:

| # | Problem Title | Difficulty | Core Topics | Hidden Cases |
|:---:|:---|:---:|:---|:---:|
| 1 | **Two Sum** | Easy | Hash Tables, Array Traversal | 10 |
| 2 | **Valid Anagram** | Easy | Frequency Counting, Strings | 10 |
| 3 | **Reverse Linked List** | Easy | Pointers, Recursion, In-Place Reversal | 8 |
| 4 | **Longest Substring Without Repeating** | Medium | Sliding Window, Two Pointers, Hash Sets | 12 |
| 5 | **Coin Change** | Medium | Dynamic Programming, BFS, Unbounded Knapsack | 12 |

Each problem provides valid starter code in Python 3, Node.js, C++, and Java, sample test cases, and hidden suites testing edge boundaries, large inputs ($N \ge 10^5$), and potential timeouts.

---

## 🛡️ License

This project is licensed under the [MIT License](LICENSE).
