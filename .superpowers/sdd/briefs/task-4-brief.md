# Task 4 Brief: Real-Time Battle Engine, Matchmaker, and Socket.IO Arena

## Objective
Implement the complete authoritative real-time 1v1 battle engine in `apps/server`: Matchmaker queue worker with dynamic MMR expansion, private room code manager, room lifecycle manager, server-authoritative unpaused clock, 60s reconnect grace period, 500ms draw window evaluator, rating calculation engine with close-match mitigations, anti-cheat 3-strike ledger, and Socket.IO event protocol with automated Vitest integration tests.

## Requirements
1. **Dynamic Matchmaker Queue (`apps/server/src/services/matchmakerService.ts`)**:
   - Matchmaking queue managing players in `MatchmakingQueue` table and memory pool.
   - Dynamic MMR expansion brackets (PRD Section 5.2):
     - `t = 0s`: `MMR ± 50`, `Trophies ± 150`
     - `t = 10s`: `MMR ± 120`
     - `t = 25s`: `MMR ± 250`
     - `t = 45s`: pair with closest available opponent
   - Private custom rooms: 6-character room codes (`create_private_room`, `join_private_room`) that pair 2 friends with 0 rating impact.

2. **Room Lifecycle & Match Coordinator (`apps/server/src/services/battleRoomManager.ts`)**:
   - State Machine: `PREPARING` -> `ACTIVE` -> `JUDGING` -> `COMPLETED` / `FORFEITED` / `VOID_SYSTEM_OUTAGE`.
   - On match creation: selects problem from database / seed problem bank, initializes server deadline (`startedAt + timeLimitSec * 1000`).
   - Dispatches `MATCH_FOUND` and `MATCH_START` with public problem details (zero hidden test cases transmitted).

3. **Server-Authoritative Clock & 60s Reconnection Grace Engine**:
   - Authoritative match countdown clock that **never pauses** during disconnects (closes freeze exploit).
   - When a socket disconnects:
     - Sets player connection status to `false`.
     - Starts 60-second grace timer.
     - Emits `OPPONENT_STATUS` to remaining opponent (`isConnected: false`, remaining grace seconds).
     - The remaining player continues coding, testing, and submitting unimpeded.
     - If disconnected player reconnects within 60s (`reconnect_attempt`): restores full room state snapshot (problem, time remaining, opponent progress, code buffer, submissions).
     - If grace timer expires without reconnect: triggers `FORFEITED` defeat for disconnected player via atomic transaction.

4. **Authoritative Match Resolution & 500ms Draw Window (`apps/server/src/services/battleResolutionService.ts`)**:
   - First 100% Accepted solution wins, subject to the 500ms draw window:
     - If Player A passes 100% at server time $T_a$, wait up to `CONFIG_DRAW_WINDOW_MS = 500` ms for Player B.
     - If Player B also passes 100% with $|T_a - T_b| \le 500$ ms: declare official **DRAW**.
     - If $|T_a - T_b| > 500$ ms: earlier accepted timestamp wins.
   - Buzzer-beater & deadline handling:
     - Clock hitting 00:00 moves match to `JUDGING` (10-15s grace for in-flight submissions).
     - After judging finishes: compare hidden test pass counts. Higher count wins. If equal: declare official **DRAW**.
     - Execution runtime is **strictly banned** as tie-breaker.
   - Calculates rating and trophy deltas per PRD Section 5.1/5.3 (rank tiers, beginner protection, close-match mitigations: 60% loss reduction for near-miss <30s, 40% loss reduction for >=75% tests passed, -32 for abandonment).
   - Atomically executes rating deltas via `resolveMatchTransaction` in `@code-off/db`.

5. **Anti-Cheat 3-Strike Ledger & Telemetry (`apps/server/src/services/antiCheatService.ts`)**:
   - `EXTERNAL_PASTE_ATTEMPT`: increments server strike count (debounced 1 event / 5s).
   - `WINDOW_BLUR` / tab switch: logs telemetry only. **NO STRIKES**.
   - Strike 1: warning toast emitted.
   - Strike 2: warning + 5s editor freeze flag.
   - Strike 3: technical forfeit defeat for violating player.

6. **Socket.IO Event Handlers (`apps/server/src/sockets/battleSocketHandler.ts`)**:
   - Wire up events:
     - `join_queue`, `leave_queue`, `queue_status`
     - `create_private_room`, `join_private_room`
     - `submit_code` (routes through `judgeService` and `battleResolutionService`)
     - `typing_indicator` -> emits `opponent_status`
     - `telemetry_event` (paste attempt, window blur)
     - `reconnect_attempt`
   - Emits `match_ended` with full trophy and MMR breakdown.

7. **Automated Integration Tests (`apps/server/tests/battle.test.ts`)**:
   - Test dynamic matchmaking pairing two players with expanded brackets.
   - Test full 1v1 match loop: start duel, submit accepted solution, verify resolution and rating deltas.
   - Test 500ms draw window: two simultaneous 100% submissions within 500ms produce a DRAW.
   - Test 60s reconnect grace: unpaused timer, opponent continues, forfeit upon expiration.
   - Test 3-strike forfeit: 3 external paste strikes result in forfeit; window blur does NOT strike.

8. **Verification**:
   - All tests pass in `apps/server` (`npm test --workspace=@code-off/server`).
   - Monorepo builds cleanly (`npm run build`).
