# Task 5 Brief: Frontend Arcade Arena & Monaco Integration (Neo-Brutalist Field Guide)

## Objective
Build the Next.js frontend for Code Off, styled with the **Neo-Brutalist Hardware & Technical Field Guide** design system (`neo-brutalist-field-guide`):
Warm Parchment `#FAF7EE`, Powder Blue `#BAE6FD`, High-Voltage Lime `#DFFF4F`, Bubblegum Pink `#FFB7D5`, Mint Green `#BBF7D0`, 2px solid black borders, 0px-blur hard geometric shadows (`4px 4px 0px #000`), tactile button depression, Monaco editor with internal clipboard buffer and multi-language stubs, live Fog-of-War Opponent HUD with telemetry indicators, Web Audio API sound effects, and Socket.IO real-time duel integration.

## Requirements
1. **Design System Tokens & Foundation**:
   - Ensure all tokens and utility classes in `apps/web/src/app/globals.css` adhere to the **Neo-Brutalist Hardware & Technical Field Guide**:
     - Canvas colors: Warm Parchment `#FAF7EE` for primary, Powder Blue `#BAE6FD` for matrices and dashboards.
     - Ink Black `#000000` borders (`2px solid #000000`) and solid zero-blur shadows (`4px 4px 0px #000`).
     - Accents: High-Voltage Lime `#DFFF4F`, Bubblegum Pink `#FFB7D5`, Mint Green `#BBF7D0`.
     - Button physics: `.brutal-btn` with active depression (`active:translate-x-[2px] active:translate-y-[2px] active:shadow-none`).
     - Badge pills: `.brutal-badge`.
     - Keywords: `.brutal-highlight` (inline neon box with 1.5px black border).
     - Stepped progress tracks: `.brutal-progress` and `.brutal-progress-fill`.
     - Strict prohibition: NO blurry purple gradients, NO soft shadows, NO low-contrast text.

2. **Fixed Hardware Navigation Bar (`apps/web/src/components/HeaderNav.tsx`)**:
   - Black-box monogram (`⚡`) with `#DFFF4F` accent and `CODE OFF // ARENA OS` title.
   - Segmented pill navigation (MISSION CONTROL, DUEL ARENA, TELEMETRY).
   - User profile badge: Username, Trophy badge with trophy icon, connection status pill (`● ONLINE: 100%`).
   - Sound FX toggle (Mute / Unmute).

3. **Lobby & Matchmaking Radar (`apps/web/src/components/LobbyView.tsx`)**:
   - Mode selectors:
     - Ranked 1v1 Duel (MMR + Trophies)
     - Casual Unranked Duel
     - Private Friendly Room (Create / Join with 6-character room code)
   - Dynamic Matchmaking Radar:
     - Search status badge showing current bracket: `MMR ±50 (0-10s)`, `MMR ±120 (10-25s)`, `MMR ±250 (25-45s)`.
     - Cancel search button (`.brutal-btn-pink`).
     - 1-click guest handle customization.

4. **Split-Pane Battle Arena HUD (`apps/web/src/components/BattleArena.tsx`)**:
   - **Top Opponent Fog-of-War HUD**:
     - Player cards: You (Player A) vs Opponent (Player B).
     - Live opponent telemetry pill: `TYPING...`, `RUNNING TESTS...`, `PASSED 7/12 TESTS`, `DISCONNECTED (45s RECONNECT)`.
     - Stepped hardware progress track for both players' test pass percentage.
     - Anti-cheat 3-strike indicators.
     - Authoritative countdown timer with visual alert below 30s.
   - **Left Pane: Problem Statement & Test Specs (`apps/web/src/components/ProblemPane.tsx`)**:
     - Problem title, difficulty badge, time/memory limits.
     - Rendered problem description (markdown/clean typography).
     - Public sample test cases with copyable input and expected output cards.
   - **Right Pane: Monaco Code Editor (`apps/web/src/components/CodeEditor.tsx`)**:
     - Monaco Editor integration (`@monaco-editor/react`).
     - Language switcher: Python 3 (`71`), JavaScript Node (`63`), C++ (`54`), Java (`62`).
     - Populates problem starter template when switching languages.
     - **Internal Clipboard Buffer**:
       - Tracks internal editor copy/cut actions in an internal buffer.
       - Intercepts external paste events, emitting `EXTERNAL_PASTE_ATTEMPT` telemetry event.
     - **Window Blur Detection**:
       - Tracks `window.onblur` and `document.visibilitychange`.
       - Shows non-punitive warning banner (`[FOCUS LOST] Return to battle window — focus loss recorded`).
       - Emits `WINDOW_BLUR` telemetry (logs without adding strikes).
   - **Bottom Console & Action Bar (`apps/web/src/components/TestConsole.tsx`)**:
     - `RUN SAMPLE TESTS` button.
     - `SUBMIT SOLUTION` button (`.brutal-btn-yellow`).
     - 5-second submission cooldown timer.
     - Test run results card: status pill, passed tests count (`7/12 Passed`), failed test index (`Failed on test 4`), sanitized compiler error output (never exposing hidden test inputs).

5. **Match Resolution Modal (`apps/web/src/components/MatchEndModal.tsx`)**:
   - Victory / Defeat / Draw tactile diagnostic summary.
   - Trophy delta animation (`+30 Trophies`, or `-12` with close-match mitigation badge).
   - High-density comparison matrix table comparing Player A vs Player B (submission count, tests passed, strikes, verdict).
   - "PLAY AGAIN" and "RETURN TO LOBBY" buttons.

6. **Web Audio API Sound Synthesizer (`apps/web/src/lib/soundManager.ts`)**:
   - Zero external audio files required — synthesized via browser Web Audio API:
     - Countdown tick in final 30 seconds.
     - Submit chime.
     - Victory fanfare (major chord synthesis).
     - Defeat / buzzer tone on anti-cheat warning strike.
   - Audio state toggle (Muted / Active).

7. **Socket.IO Client & Hook (`apps/web/src/lib/useBattleSocket.ts`)**:
   - Binds to backend Socket.IO (`http://localhost:4000` or `NEXT_PUBLIC_SOCKET_URL`).
   - Handles all lifecycle events: `join_queue`, `match_found`, `match_start`, `submit_code`, `opponent_status`, `telemetry_event`, `match_ended`, `reconnect_attempt`.

8. **Verification**:
   - Next.js build succeeds cleanly with `npm run build` (`apps/web`).
   - Zero TypeScript or lint errors.
   - All interactive components render responsive and functional.
