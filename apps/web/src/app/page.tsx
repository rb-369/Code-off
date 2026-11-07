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
  ArrowRight,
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
import { LandingView } from '../components/LandingView';
import { LobbyView } from '../components/LobbyView';
import { BattleArena } from '../components/BattleArena';
import { MatchEndModal } from '../components/MatchEndModal';
import { AuthModal } from '../components/AuthModal';
import { CodeOffLogo } from '../components/CodeOffLogo';
import { useBattleSocket } from '../lib/useBattleSocket';

export default function HomePage() {
  const [currentView, setCurrentView] = useState<'LANDING' | 'LOBBY' | 'ARENA' | 'TELEMETRY'>('LANDING');

  const {
    connected,
    user,
    token,
    isAuthenticated,
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    loginWithOAuth,
    logout,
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
    <div className="min-h-screen bg-paper text-ink font-sans">
      {/* 1. Tactical Navigation Bar */}
      <HeaderNav
        currentView={currentView}
        onViewChange={setCurrentView}
        connected={connected}
        user={user}
        username={user.username}
        trophies={user.trophies}
        mmr={user.mmr}
        onUpdateUsername={updateUsername}
        onOpenAuth={openAuthModal}
        onLogout={logout}
      />

      {/* Main Content Area */}
      <main className="py-8 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
        {/* Global Socket Error Banner for Non-Arena Views */}
        {socketError && currentView !== 'ARENA' && (
          <div className="mb-4 bg-paper-3 border border-accent rounded-[2px] p-3 flex items-center justify-between text-xs text-accent font-bold animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-accent shrink-0" />
              <span>{socketError.message}</span>
            </div>
            <button
              onClick={clearSocketError}
              className="px-2.5 py-0.5 rounded-[2px] bg-paper text-ink-2 text-xs font-bold hover:bg-paper-2 hover:text-ink transition-colors border border-rule"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* VIEW 0: LANDING */}
        {currentView === 'LANDING' && (
          <LandingView
            onEnterLobby={() => setCurrentView('LOBBY')}
            onStartPractice={() => startPracticeMatch()}
            onJoinQueue={joinQueue}
            connected={connected}
            username={user.username}
            trophies={user.trophies}
            mmr={user.mmr}
          />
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

                <div className="space-y-2">
                  <h2 className="hud-display text-2xl sm:text-3xl text-ink font-bold">
                    No active duel
                  </h2>
                  <p className="text-ink-muted text-xs sm:text-sm max-w-sm mx-auto leading-relaxed font-normal">
                    You are outside the combat zone. Enter live 1v1 matchmaking or test your algorithms in the solo sandbox rig.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      setCurrentView('LOBBY');
                      joinQueue(GameMode.CLASSIC_DUEL, true);
                    }}
                    className="btn-primary w-full sm:w-auto text-xs !py-3 !px-6 font-bold flex items-center justify-center gap-2"
                  >
                    <Swords className="w-4 h-4" />
                    <span>Enter 1v1 Matchmaking</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </button>
                  <button
                    onClick={() => startPracticeMatch()}
                    className="btn-secondary w-full sm:w-auto text-xs !py-3 !px-5 font-bold flex items-center justify-center gap-1.5"
                  >
                    <Cpu className="w-4 h-4 text-ink-muted" />
                    <span>Solo sandbox rig</span>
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
                  <Activity className="w-4 h-4 text-accent" />
                  <h2 className="text-base font-bold text-ink tracking-tight">
                    Engine System Specifications
                  </h2>
                </div>
                <p className="text-xs text-ink-muted font-normal">
                  Authoritative runtime guarantees, anti-cheat rules, and sandboxing limits.
                </p>
              </div>
              <span className="pill-badge badge-sky font-bold">
                {connected ? 'Cluster Online' : 'Offline'}
              </span>
            </div>

            {/* Spec Matrix Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink-muted">Draw Window</span>
                  <span className="text-accent font-bold">
                    <span className="telemetry-num">{CONFIG_DRAW_WINDOW_MS}</span> ms
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-normal">
                  When both combatants solve all test cases within 500ms of each other, the engine awards an authoritative draw.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink-muted">Reconnect Grace</span>
                  <span className="text-accent2 font-bold">
                    <span className="telemetry-num">{CONFIG_RECONNECT_GRACE_SEC}</span> s
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-normal">
                  Clock never pauses. Disconnected combatants are granted 60 seconds to reconnect before an automatic forfeit is triggered.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink-muted">Anti-Cheat</span>
                  <span className="text-accent font-bold">
                    <span className="telemetry-num">{CONFIG_MAX_STRIKES}</span> strikes
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-normal">
                  External pastes incur strikes. 3 strikes result in disqualification. Window blur events log non-punitive telemetry.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink-muted">Cooldown</span>
                  <span className="text-ink-2 font-bold">
                    <span className="telemetry-num">{CONFIG_SUBMISSION_COOLDOWN_SEC}</span> s
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-normal">
                  5-second cooldown between submission requests ensures sandbox queue integrity and prevents brute-force spamming.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink-muted">Submission Quota</span>
                  <span className="text-ink-2 font-bold">
                    <span className="telemetry-num">{CONFIG_MAX_SUBMISSIONS_PER_MATCH}</span> max
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-normal">
                  Each combatant is permitted up to 15 submissions per match to preserve execution cluster resources.
                </p>
              </div>

              <div className="premium-card p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink-muted">Loss Mitigation</span>
                  <span className="text-accent2 font-bold">
                    Active
                  </span>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed font-normal">
                  Near-misses (&lt;30s) receive a 60% trophy loss reduction; completing &ge;75% of tests reduces loss by 40%.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Brand Footer */}
      {currentView !== 'ARENA' && (
        <footer className="mt-16 py-8 border-t border-rule text-center flex flex-col items-center justify-center gap-2 select-none">
          <CodeOffLogo size="xs" showWordmark />
          <p className="text-xs text-ink-muted font-normal">
            High-stakes 1v1 real-time competitive coding arena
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

      {/* 5. Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        defaultMode={authModalMode}
        onLogin={login}
        onRegister={register}
        onOAuth={loginWithOAuth}
      />
    </div>
  );
}