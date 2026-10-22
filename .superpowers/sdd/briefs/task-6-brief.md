# Task 6 Brief: End-to-End Duel Validation & Polish

## Objective
Implement end-to-end multi-client integration verification and final polish across the entire Code Off stack (frontend Next.js app, real-time battle engine, Prisma database, and code evaluation pipeline), validating the full competitive loop and PRD guarantees under simulated multi-player battle conditions.

## Requirements
1. **Headless 2-Client End-to-End Test Suite (`apps/server/tests/e2e-duel.test.ts`)**:
   - Implement an automated E2E test using `socket.io-client` connecting to the live Express/Socket.IO server:
     - **Scenario 1 (Standard 1v1 Victory Flow)**:
       - Client 1 (`BitBrawler#1001`) and Client 2 (`CodeNinja#2002`) connect.
       - Both emit `JOIN_QUEUE`.
       - Matchmaker matches them and emits `MATCH_FOUND` and `MATCH_START` with public problem statement.
       - Client 1 emits `TYPING_INDICATOR`; Client 2 receives `OPPONENT_STATUS` with `isTyping: true`.
       - Client 1 submits correct JavaScript solution for Two Sum.
       - Server evaluates submission, transitions status, and emits `SUBMISSION_UPDATE` followed by `MATCH_ENDED`.
       - Verify `winnerId` is Client 1, verdict is `PLAYER_A_WIN`, trophy delta is positive for Client 1 and negative for Client 2 with rank tier protection.
     - **Scenario 2 (Configurable 500ms Draw Window Flow)**:
       - Two clients in an active match submit accepted solutions within 300ms of each other.
       - Verify both submissions are accepted, the server activates the 500ms draw window, and emits `MATCH_ENDED` with verdict `DRAW`.
       - Verify neither player loses trophies.
     - **Scenario 3 (Authoritative Clock & Reconnection Flow)**:
       - In an active match, Client 2 disconnects.
       - Server clock continues running (unpausing clock).
       - Client 1 receives `OPPONENT_STATUS` indicating opponent is disconnected.
       - Client 2 reconnects via `RECONNECT_ATTEMPT` within 60 seconds.
       - Client 2 receives complete state synchronization (`STATE_SYNC`), and battle proceeds unimpeded.
     - **Scenario 4 (Anti-Cheat Telemetry & Strike Escalation)**:
       - Client emits `WINDOW_BLUR` -> verified that telemetry is logged with zero strikes.
       - Client emits 3 debounced `EXTERNAL_PASTE_ATTEMPT` events -> verified that 3 strikes are recorded, triggering technical forfeit defeat.

2. **Full Monorepo Verification**:
   - All tests across all workspaces pass cleanly: `npm test`.
   - All workspace builds pass cleanly: `npm run build`.
   - Verify that there are zero TypeScript, build, or lint errors anywhere in the project.

3. **Report**:
   - Write full verification results and test output to `d:\web-dev-projects\code-off\.superpowers\sdd\reports\task-6-report.md`.
