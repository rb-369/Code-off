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
import { CodeOffLogo } from '../components/CodeOffLogo';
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

  // Memoized anti-cheat telemetry handlers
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
    <div className="min-h-screen bg-[#080A0F] text-slate-100">
      {/* 1. Fixed Cyberpunk Navigation Bar */}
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
      <main className="pt-20 pb-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Global Socket Error Banner for Non-Arena Views */}
        {socketError && currentView !== 'ARENA' && (
          <div className="mb-4 bg-rose-950/20 border border-rose-500/20 rounded-xl p-3 flex items-center justify-between text-xs text-rose-300 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{socketError.message}</span>
            </div>
            <button
              onClick={clearSocketError}
              className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-medium hover:bg-rose-500/30 transition-colors"
            >
              Dismiss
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
              <div className="premium-card p-8 sm:p-12 text-center space-y-6 max-w-lg mx-auto my-12">
                <div className="flex justify-center">
                  <CodeOffLogo size="lg" />
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    No Active Duel
                  </h2>
                  <p className="text-slate-400 text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
                    You are not currently in a battle. Queue up for a 1v1 match or practice in the solo sandbox rig.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setCurrentView('LOBBY');
                      joinQueue(GameMode.CLASSIC_DUEL, true);
                    }}
                    className="btn-primary w-full sm:w-auto text-xs !py-2.5 !px-5"
                  >
                    <span>Enter Matchmaking &rarr;</span>
                  </button>
                  <button
                    onClick={() => startPracticeMatch()}
                    className="btn-secondary w-full sm:w-auto text-xs !py-2.5 !px-5"
                  >
                    Solo Practice Rig
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* VIEW C: TELEMETRY & SYSTEM SPECIFICATIONS */}
        {currentView === 'TELEMETRY' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            {/* Header Status Card */}
            <div className="premium-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-400" />
                  <h2 className="text-base font-bold text-white tracking-tight">
                    Engine System Specifications
                  </h2>
                </div>
                <p className="text-xs text-slate-400">
                  Authoritative runtime guarantees, anti-cheat rules, and sandboxing limits.
                </p>
              </div>
              <span className="pill-badge pill-emerald">
                {connected ? 'Cluster Online' : 'Offline'}
              </span>
            </div>

            {/* Spec Matrix Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Draw Window</span>
                  <span className="text-sky-400 font-mono">
                    {CONFIG_DRAW_WINDOW_MS}ms
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  When both combatants solve all test cases within 500ms of each other, the engine awards an authoritative draw.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Reconnect Grace</span>
                  <span className="text-sky-400 font-mono">
                    {CONFIG_RECONNECT_GRACE_SEC}s
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Clock never pauses. Disconnected combatants are granted 60 seconds to reconnect before an automatic forfeit is triggered.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Anti-Cheat</span>
                  <span className="text-rose-400 font-mono">
                    {CONFIG_MAX_STRIKES} Strikes
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  External pastes incur strikes. 3 strikes result in disqualification. Window blur events log non-punitive telemetry.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Cooldown</span>
                  <span className="text-slate-300 font-mono">
                    {CONFIG_SUBMISSION_COOLDOWN_SEC}s
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  5-second cooldown between submission requests ensures sandbox queue integrity and prevents brute-force spamming.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Submission Quota</span>
                  <span className="text-slate-300 font-mono">
                    {CONFIG_MAX_SUBMISSIONS_PER_MATCH} Max
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Each combatant is permitted up to 15 submissions per match to preserve execution cluster resources.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-400">Loss Mitigation</span>
                  <span className="text-emerald-400 font-mono">
                    Active
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Near-misses (&lt;30s) receive a 60% trophy loss reduction; completing &ge;75% of tests reduces loss by 40%.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Brand Footer */}
      {currentView !== 'ARENA' && (
        <footer className="mt-16 py-8 border-t border-white/[0.06] text-center flex flex-col items-center justify-center gap-2 select-none">
          <CodeOffLogo size="xs" showWordmark />
          <p className="text-[11px] text-slate-500 font-mono">
            High-Stakes 1v1 Real-Time Competitive Coding Arena
          </p>
        </footer>
      )}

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
