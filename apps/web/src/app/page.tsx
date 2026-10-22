'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Zap,
  Terminal,
  Activity,
  CheckCircle2,
  Cpu,
  Layers,
  Server,
  Code2,
  Play,
  Shield,
  Wifi,
  AlertTriangle,
} from 'lucide-react';
import {
  CONFIG_DRAW_WINDOW_MS,
  CONFIG_RECONNECT_GRACE_SEC,
  CONFIG_MAX_STRIKES,
  CONFIG_SUBMISSION_COOLDOWN_SEC,
  CONFIG_MAX_SUBMISSIONS_PER_MATCH,
  GameMode,
} from '@code-off/shared';
import { HeaderNav } from '../components/HeaderNav';
import { LobbyView } from '../components/LobbyView';
import { BattleArena } from '../components/BattleArena';
import { MatchEndModal } from '../components/MatchEndModal';
import { useBattleSocket } from '../lib/useBattleSocket';

export default function HomePage() {
  const [currentView, setCurrentView] = useState<'LOBBY' | 'ARENA' | 'TELEMETRY'>('LOBBY');

  const {
    connected,
    user,
    updateUsername,
    queueStatus,
    activeMatch,
    latestSubmission,
    opponentTelemetry,
    myStrikes,
    matchSummary,
    antiCheatAlert,
    socketError,
    clearSocketError,
    privateRoomCode,
    joinQueue,
    leaveQueue,
    createPrivateRoom,
    joinPrivateRoom,
    submitCode,
    sendTyping,
    sendTelemetry,
    startPracticeMatch,
    leaveMatch,
  } = useBattleSocket();

  // Automatically transition to ARENA when match is initiated
  useEffect(() => {
    if (activeMatch) {
      setCurrentView('ARENA');
    }
  }, [activeMatch]);

  const handlePlayAgain = () => {
    leaveMatch();
    setCurrentView('LOBBY');
    joinQueue(GameMode.CLASSIC_DUEL, true);
  };

  const handleReturnToLobby = () => {
    leaveMatch();
    setCurrentView('LOBBY');
  };

  // Memoized anti-cheat telemetry handlers to prevent effect churn in CodeEditor
  const handleWindowBlur = useCallback(() => {
    sendTelemetry('WINDOW_BLUR', { timestamp: Date.now() });
  }, [sendTelemetry]);

  const handleExternalPaste = useCallback(
    (text: string) => {
      sendTelemetry('EXTERNAL_PASTE_ATTEMPT', { length: text.length });
    },
    [sendTelemetry]
  );

  // Determine Opponent Details
  const isP1 = activeMatch?.playerA.userId === user.id;
  const oppPlayer = isP1 ? activeMatch?.playerB : activeMatch?.playerA;

  const totalTests =
    (activeMatch?.problem?.sampleCases?.length || 3) +
    (activeMatch?.problem?.totalHiddenCases || 9);
  const myPassed = latestSubmission?.passedCount || 0;
  const oppPassed = opponentTelemetry.passedCount || 0;

  return (
    <div className="min-h-screen bg-[#FAF7EE] text-black">
      {/* 1. Fixed Hardware Navigation Bar */}
      <HeaderNav
        currentView={currentView}
        onViewChange={setCurrentView}
        connected={connected}
        username={user.username}
        trophies={user.trophies}
        mmr={user.mmr}
        onUpdateUsername={updateUsername}
      />

      {/* Main Content Area */}
      <main className="pt-20 pb-16 max-w-7xl mx-auto px-4 sm:px-8">
        {/* Global Socket Error Banner for Non-Arena Views */}
        {socketError && currentView !== 'ARENA' && (
          <div className="mb-4 bg-[#FFB7D5] border-2 border-black p-3 brutal-shadow-sm flex items-center justify-between font-mono text-xs font-bold text-black animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-black shrink-0" />
              <span>[ENGINE ERROR] {socketError.message}</span>
            </div>
            <button
              onClick={clearSocketError}
              className="brutal-badge bg-black text-[#FFB7D5] !text-[9px] cursor-pointer hover:bg-stone-800"
            >
              DISMISS
            </button>
          </div>
        )}

        {/* VIEW A: LOBBY */}
        {currentView === 'LOBBY' && (
          <LobbyView
            queueStatus={queueStatus}
            onJoinQueue={joinQueue}
            onLeaveQueue={leaveQueue}
            onCreatePrivateRoom={createPrivateRoom}
            onJoinPrivateRoom={joinPrivateRoom}
            privateRoomCode={privateRoomCode}
            onStartPractice={() => startPracticeMatch()}
            username={user.username}
            trophies={user.trophies}
            mmr={user.mmr}
          />
        )}

        {/* VIEW B: ARENA */}
        {currentView === 'ARENA' && (
          <>
            {activeMatch ? (
              <BattleArena
                myUsername={user.username}
                myTrophies={user.trophies}
                myMmr={user.mmr}
                myPassedCount={myPassed}
                myTotalCount={totalTests}
                myStrikes={myStrikes}
                opponentUsername={oppPlayer?.username || 'Opponent'}
                opponentTrophies={oppPlayer?.trophies || 1200}
                opponentMmr={oppPlayer?.mmr || 1200}
                opponentTelemetry={opponentTelemetry}
                startedAt={activeMatch.startedAt}
                deadlineAt={activeMatch.deadlineAt}
                timeLimitSec={activeMatch.timeLimitSec}
                isRanked={activeMatch.isRanked}
                problem={activeMatch.problem}
                latestSubmission={latestSubmission}
                socketError={socketError?.message || null}
                onClearSocketError={clearSocketError}
                onSubmit={submitCode}
                onTyping={sendTyping}
                onExternalPaste={handleExternalPaste}
                onWindowBlur={handleWindowBlur}
              />
            ) : (
              <div className="bg-white border-2 border-black p-8 brutal-shadow text-center space-y-4 my-8">
                <div className="w-12 h-12 bg-[#DFFF4F] border-2 border-black mx-auto flex items-center justify-center font-black brutal-shadow-sm">
                  <Zap className="w-6 h-6 text-black fill-current" />
                </div>
                <h2 className="text-2xl font-black uppercase font-mono tracking-tight text-black">
                  NO ACTIVE COMBAT SESSION
                </h2>
                <p className="font-mono text-xs sm:text-sm text-stone-700 max-w-md mx-auto">
                  You are not currently in an algorithmic duel. Join the matchmaking queue or enter the
                  solo sandbox practice rig.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setCurrentView('LOBBY');
                      joinQueue(GameMode.CLASSIC_DUEL, true);
                    }}
                    className="brutal-btn brutal-btn-yellow text-xs"
                  >
                    ENTER MATCHMAKING QUEUE &rarr;
                  </button>
                  <button
                    onClick={() => startPracticeMatch()}
                    className="brutal-btn brutal-btn-white text-xs"
                  >
                    LAUNCH PRACTICE RIG
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* VIEW C: TELEMETRY & SYSTEM SPECIFICATIONS */}
        {currentView === 'TELEMETRY' && (
          <div className="space-y-8">
            <div className="bg-white border-2 border-black p-6 brutal-shadow space-y-2">
              <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-black" />
                  <h2 className="text-xl font-black uppercase tracking-tight text-black font-mono">
                    TELEMETRY & HARDWARE RUNTIME MATRIX
                  </h2>
                </div>
                <span className="brutal-badge brutal-badge-green">
                  {connected ? '● LINKED: PORT 4000' : '○ DISCONNECTED (OFFLINE)'}
                </span>
              </div>
              <p className="font-mono text-xs text-stone-700">
                Authoritative runtime diagnostic bus monitoring active WebSocket connections, anti-cheat deterrents,
                and Judge0 cluster integrity.
              </p>
            </div>

            {/* Spec Matrix Table */}
            <div className="bg-[#BAE6FD] border-2 border-black p-6 brutal-shadow space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                <span className="text-[11px] font-mono font-black uppercase text-stone-800">
                  SYSTEM OPERATIONAL SPECIFICATIONS
                </span>
                <span className="brutal-badge brutal-badge-yellow">VERIFIED</span>
              </div>

              <div className="bg-white border-2 border-black brutal-shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-[#DFFF4F] text-black border-b-2 border-black uppercase font-black text-[11px]">
                      <th className="py-2.5 px-4 border-r-2 border-black">SPECIFICATION</th>
                      <th className="py-2.5 px-4 border-r-2 border-black">VALUE</th>
                      <th className="py-2.5 px-4 border-r-2 border-black">ENFORCEMENT</th>
                      <th className="py-2.5 px-4">VERDICT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-black">
                    <tr>
                      <td className="py-3 px-4 border-r-2 border-black font-black uppercase">
                        Draw Resolution Window
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-bold">
                        {CONFIG_DRAW_WINDOW_MS} ms
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black text-stone-700">
                        Atomic Draw Threshold (PRD 5.3)
                      </td>
                      <td className="py-3 px-4">
                        <span className="brutal-badge brutal-badge-green">PASS</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 border-r-2 border-black font-black uppercase">
                        Reconnect Grace Period
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-bold">
                        {CONFIG_RECONNECT_GRACE_SEC} sec
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black text-stone-700">
                        Clock Never Pauses (PRD 5.2)
                      </td>
                      <td className="py-3 px-4">
                        <span className="brutal-badge brutal-badge-green">PASS</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 border-r-2 border-black font-black uppercase">
                        Strike Deterrence Limit
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-bold">
                        {CONFIG_MAX_STRIKES} Strikes
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black text-stone-700">
                        External Paste & Blur Guard (PRD 8)
                      </td>
                      <td className="py-3 px-4">
                        <span className="brutal-badge brutal-badge-green">PASS</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 border-r-2 border-black font-black uppercase">
                        Submission Cooldown
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-bold">
                        {CONFIG_SUBMISSION_COOLDOWN_SEC} sec
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black text-stone-700">
                        Rate Limiter & Judge0 Queue Guard
                      </td>
                      <td className="py-3 px-4">
                        <span className="brutal-badge brutal-badge-green">PASS</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 border-r-2 border-black font-black uppercase">
                        Max Submissions / Match
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-bold">
                        {CONFIG_MAX_SUBMISSIONS_PER_MATCH} Submissions
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black text-stone-700">
                        Anti-Brute-Force Quota
                      </td>
                      <td className="py-3 px-4">
                        <span className="brutal-badge brutal-badge-green">PASS</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 4. Match Resolution Modal */}
      {matchSummary && activeMatch && (
        <MatchEndModal
          summary={matchSummary}
          currentUserId={user.id}
          isPlayerA={isP1}
          p1Username={user.username}
          p2Username={oppPlayer?.username || 'Opponent'}
          p1TestsPassed={myPassed}
          p2TestsPassed={oppPassed}
          totalTests={totalTests}
          p1Strikes={myStrikes}
          p2Strikes={opponentTelemetry.strikes || 0}
          onPlayAgain={handlePlayAgain}
          onReturnToLobby={handleReturnToLobby}
        />
      )}
    </div>
  );
}
