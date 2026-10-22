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
  Swords,
  Gauge,
  Sparkles,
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
      <main className="pt-20 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Global Socket Error Banner for Non-Arena Views */}
        {socketError && currentView !== 'ARENA' && (
          <div className="mb-4 bg-[#FFB7D5] border-2 border-black rounded-lg p-3 brutal-shadow-sm flex items-center justify-between font-mono text-xs font-bold text-black animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-black shrink-0" />
              <span>[ENGINE ERROR] {socketError.message}</span>
            </div>
            <button
              onClick={clearSocketError}
              className="px-2 py-0.5 rounded bg-black text-[#FFB7D5] text-[10px] font-bold uppercase cursor-pointer hover:bg-stone-800"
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
              <div className="bg-white border-3 border-black rounded-2xl p-8 sm:p-12 brutal-shadow text-center space-y-5 max-w-2xl mx-auto my-12">
                <div className="w-16 h-16 bg-[#DFFF4F] border-2 border-black rounded-2xl mx-auto flex items-center justify-center font-black brutal-shadow-sm">
                  <Swords className="w-8 h-8 text-black" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-black uppercase font-mono tracking-tight text-black">
                    NO ACTIVE BATTLE
                  </h2>
                  <p className="text-stone-600 text-sm max-w-md mx-auto leading-relaxed">
                    You are not currently engaged in a duel. Join the real-time matchmaking queue to find an opponent or practice in solo sandbox mode.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-3">
                  <button
                    onClick={() => {
                      setCurrentView('LOBBY');
                      joinQueue(GameMode.CLASSIC_DUEL, true);
                    }}
                    className="brutal-btn brutal-btn-yellow w-full sm:w-auto text-xs !py-3 !px-6 font-black"
                  >
                    <Zap className="w-4 h-4 mr-1.5" />
                    FIND MATCH (RANKED) &rarr;
                  </button>
                  <button
                    onClick={() => startPracticeMatch()}
                    className="brutal-btn brutal-btn-white w-full sm:w-auto text-xs !py-3 !px-6 font-bold"
                  >
                    SOLO PRACTICE RIG
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* VIEW C: TELEMETRY & SYSTEM SPECIFICATIONS */}
        {currentView === 'TELEMETRY' && (
          <div className="space-y-6 max-w-5xl mx-auto">
            {/* Header Status Card */}
            <div className="bg-white border-2 border-black rounded-xl p-5 sm:p-6 brutal-shadow flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-black" />
                  <h2 className="text-xl font-black uppercase tracking-tight text-black font-mono">
                    RUNTIME SYSTEM TELEMETRY
                  </h2>
                </div>
                <p className="text-xs text-stone-600 font-medium">
                  Authoritative runtime engine specifications, anti-cheat limits, and matchmaking guarantees.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#BBF7D0] text-emerald-950 border-2 border-black">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                {connected ? 'LINKED: PORT 4000' : 'OFFLINE (STANDALONE)'}
              </span>
            </div>

            {/* Spec Matrix Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white border-2 border-black rounded-xl p-4 brutal-shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-stone-500 uppercase tracking-wider">ATOMIC DRAW WINDOW</span>
                  <span className="px-2 py-0.5 rounded bg-[#DFFF4F] text-black border border-black font-mono">
                    {CONFIG_DRAW_WINDOW_MS}ms
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  When both combatants solve all test cases within 500ms of each other, the engine awards an authoritative draw.
                </p>
              </div>

              <div className="bg-white border-2 border-black rounded-xl p-4 brutal-shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-stone-500 uppercase tracking-wider">RECONNECT GRACE</span>
                  <span className="px-2 py-0.5 rounded bg-[#BAE6FD] text-black border border-black font-mono">
                    {CONFIG_RECONNECT_GRACE_SEC}s
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  Clock never pauses. Disconnected combatants are granted 60 seconds to reconnect before an automatic forfeit is triggered.
                </p>
              </div>

              <div className="bg-white border-2 border-black rounded-xl p-4 brutal-shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-stone-500 uppercase tracking-wider">ANTI-CHEAT STRIKES</span>
                  <span className="px-2 py-0.5 rounded bg-[#FFB7D5] text-black border border-black font-mono">
                    {CONFIG_MAX_STRIKES} Strikes
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  External pastes incur strikes. 3 strikes result in disqualification. Window blur events log non-punitive telemetry.
                </p>
              </div>

              <div className="bg-white border-2 border-black rounded-xl p-4 brutal-shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-stone-500 uppercase tracking-wider">SUBMISSION COOLDOWN</span>
                  <span className="px-2 py-0.5 rounded bg-[#DFFF4F] text-black border border-black font-mono">
                    {CONFIG_SUBMISSION_COOLDOWN_SEC}s
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  5-second cooldown between submission requests ensures sandbox queue integrity and prevents brute-force spamming.
                </p>
              </div>

              <div className="bg-white border-2 border-black rounded-xl p-4 brutal-shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-stone-500 uppercase tracking-wider">MAX SUBMISSIONS</span>
                  <span className="px-2 py-0.5 rounded bg-[#FAF7EE] text-black border border-black font-mono">
                    {CONFIG_MAX_SUBMISSIONS_PER_MATCH} Max
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  Each combatant is permitted up to 15 submissions per match to preserve execution cluster resources.
                </p>
              </div>

              <div className="bg-white border-2 border-black rounded-xl p-4 brutal-shadow-sm space-y-2">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-stone-500 uppercase tracking-wider">RATING MITIGATION</span>
                  <span className="px-2 py-0.5 rounded bg-[#BBF7D0] text-black border border-black font-mono">
                    Active
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  Near-misses (&lt;30s) receive a 60% trophy loss reduction; completing &ge;75% of tests reduces loss by 40%.
                </p>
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
