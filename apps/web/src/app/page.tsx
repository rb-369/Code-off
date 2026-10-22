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
      <main className="pt-20 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Global Socket Error Banner for Non-Arena Views */}
        {socketError && currentView !== 'ARENA' && (
          <div className="mb-4 bg-rose-950/40 border border-rose-500/40 rounded-xl p-3 shadow-lg flex items-center justify-between font-mono text-xs font-bold text-rose-300 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>[SYSTEM ERROR] {socketError.message}</span>
            </div>
            <button
              onClick={clearSocketError}
              className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] uppercase cursor-pointer hover:bg-rose-500/30 transition-colors"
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
              <div className="cyber-card p-8 sm:p-12 text-center space-y-6 max-w-xl mx-auto my-12 border border-white/10 relative overflow-hidden">
                <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-2xl mx-auto flex items-center justify-center p-[2px] shadow-[0_0_25px_rgba(0,242,254,0.4)]">
                  <div className="w-full h-full bg-[#080A0F] rounded-2xl flex items-center justify-center">
                    <Swords className="w-8 h-8 text-cyan-400" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-3xl font-black uppercase font-mono tracking-tight text-white">
                    NO ACTIVE BATTLE
                  </h2>
                  <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
                    You are not currently in an algorithmic duel. Queue up for a ranked 1v1 match or practice in the solo sandbox rig.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setCurrentView('LOBBY');
                      joinQueue(GameMode.CLASSIC_DUEL, true);
                    }}
                    className="cyber-btn cyber-btn-cyan w-full sm:w-auto text-xs !py-3 !px-6 font-mono font-black"
                  >
                    <Zap className="w-4 h-4 mr-1.5" />
                    ENTER MATCHMAKING QUEUE &rarr;
                  </button>
                  <button
                    onClick={() => startPracticeMatch()}
                    className="cyber-btn cyber-btn-glass w-full sm:w-auto text-xs !py-3 !px-6 font-mono font-bold"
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
            <div className="cyber-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border border-white/10">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-400" />
                  <h2 className="text-xl font-black uppercase tracking-tight text-white font-mono">
                    RUNTIME SYSTEM TELEMETRY
                  </h2>
                </div>
                <p className="text-xs text-slate-400 font-mono">
                  Real-time engine performance metrics, anti-cheat deterrents, and Judge0 sandboxing guarantees.
                </p>
              </div>
              <span className="cyber-badge cyber-badge-emerald">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
                {connected ? 'LINKED: PORT 4000' : 'OFFLINE'}
              </span>
            </div>

            {/* Spec Matrix Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="cyber-card p-4 space-y-2 border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">ATOMIC DRAW WINDOW</span>
                  <span className="cyber-badge cyber-badge-cyan">
                    {CONFIG_DRAW_WINDOW_MS}ms
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  When both combatants solve all test cases within 500ms of each other, the engine awards an authoritative draw.
                </p>
              </div>

              <div className="cyber-card p-4 space-y-2 border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">RECONNECT GRACE</span>
                  <span className="cyber-badge cyber-badge-purple">
                    {CONFIG_RECONNECT_GRACE_SEC}s
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Clock never pauses. Disconnected combatants are granted 60 seconds to reconnect before an automatic forfeit is triggered.
                </p>
              </div>

              <div className="cyber-card p-4 space-y-2 border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">ANTI-CHEAT STRIKES</span>
                  <span className="cyber-badge cyber-badge-crimson">
                    {CONFIG_MAX_STRIKES} Strikes
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  External pastes incur strikes. 3 strikes result in disqualification. Window blur events log non-punitive telemetry.
                </p>
              </div>

              <div className="cyber-card p-4 space-y-2 border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">SUBMISSION COOLDOWN</span>
                  <span className="cyber-badge cyber-badge-gold">
                    {CONFIG_SUBMISSION_COOLDOWN_SEC}s
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  5-second cooldown between submission requests ensures sandbox queue integrity and prevents brute-force spamming.
                </p>
              </div>

              <div className="cyber-card p-4 space-y-2 border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">MAX SUBMISSIONS</span>
                  <span className="cyber-badge cyber-badge-cyan">
                    {CONFIG_MAX_SUBMISSIONS_PER_MATCH} Max
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
                  Each combatant is permitted up to 15 submissions per match to preserve execution cluster resources.
                </p>
              </div>

              <div className="cyber-card p-4 space-y-2 border border-white/10">
                <div className="flex items-center justify-between text-xs font-mono font-bold">
                  <span className="text-slate-400 uppercase tracking-wider">RATING MITIGATION</span>
                  <span className="cyber-badge cyber-badge-emerald">
                    Active
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-mono">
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
