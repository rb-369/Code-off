'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  Clock,
  ShieldAlert,
  Swords,
  Wifi,
  WifiOff,
  Zap,
  Terminal,
  Trophy,
} from 'lucide-react';
import { OpponentTelemetry } from '@code-off/shared';
import { soundManager } from '../lib/soundManager';

interface OpponentHUDProps {
  myUsername: string;
  myTrophies: number;
  myMmr: number;
  myPassedCount: number;
  myTotalCount: number;
  myStrikes: number;
  opponentUsername: string;
  opponentTrophies: number;
  opponentMmr: number;
  opponentTelemetry: OpponentTelemetry;
  startedAt: number;
  deadlineAt: number;
  timeLimitSec: number;
  isRanked: boolean;
}

export const OpponentHUD: React.FC<OpponentHUDProps> = ({
  myUsername,
  myTrophies,
  myMmr,
  myPassedCount,
  myTotalCount,
  myStrikes,
  opponentUsername,
  opponentTrophies,
  opponentMmr,
  opponentTelemetry,
  startedAt,
  deadlineAt,
  timeLimitSec,
  isRanked,
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(() => {
    return Math.max(0, Math.floor((deadlineAt - Date.now()) / 1000));
  });

  const lastSecondTickedRef = useRef<number>(-1);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const rem = Math.max(0, Math.floor((deadlineAt - now) / 1000));
      setSecondsRemaining(rem);

      // Play audio ticks in final 30 seconds
      if (rem <= 30 && rem > 0 && rem !== lastSecondTickedRef.current) {
        lastSecondTickedRef.current = rem;
        soundManager.playTick(rem <= 10);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [deadlineAt]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isWarningTime = secondsRemaining <= 30 && secondsRemaining > 0;
  const isTimeExpired = secondsRemaining === 0;

  // Percentage calculations
  const myPassPct = myTotalCount > 0 ? Math.min(100, Math.round((myPassedCount / myTotalCount) * 100)) : 0;
  const oppTotal = opponentTelemetry.totalCount || myTotalCount || 12;
  const oppPassed = opponentTelemetry.passedCount || 0;
  const oppPassPct = oppTotal > 0 ? Math.min(100, Math.round((oppPassed / oppTotal) * 100)) : 0;

  // Opponent Live Telemetry Pill Label
  const getOpponentStatusPill = () => {
    if (!opponentTelemetry.isConnected) {
      return (
        <span className="cyber-badge cyber-badge-crimson animate-pulse">
          <WifiOff className="w-3.5 h-3.5" />
          DISCONNECTED [45s RECONNECT]
        </span>
      );
    }
    if (oppPassed > 0) {
      return (
        <span className="cyber-badge cyber-badge-emerald">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
          PASSED {oppPassed}/{oppTotal} TESTS
        </span>
      );
    }
    if (opponentTelemetry.isTyping) {
      return (
        <span className="cyber-badge cyber-badge-purple animate-pulse">
          <Terminal className="w-3.5 h-3.5" />
          TYPING IN EDITOR...
        </span>
      );
    }
    return (
      <span className="cyber-badge cyber-badge-purple">
        <span className="w-2 h-2 rounded-full bg-indigo-400" />
        LIVE IN ARENA
      </span>
    );
  };

  return (
    <div className="cyber-card p-3 sm:p-4 bg-[#0A0E17] border border-white/10 select-none">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-center">
        {/* Player 1 Card (You - Cyan Cyber Theme) */}
        <div className="bg-[#0F141F] border border-cyan-500/30 rounded-xl p-3 shadow-[0_0_15px_rgba(0,242,254,0.1)] flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-black bg-cyan-500 text-black px-2 py-0.5 rounded uppercase tracking-wider shadow-[0_0_10px_rgba(0,242,254,0.4)]">
                YOU
              </span>
              <span className="font-bold text-sm text-white font-mono truncate max-w-[130px]">
                {myUsername}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400">
              <span className="text-amber-400 flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                {myTrophies}
              </span>
              <span>•</span>
              <span className="text-cyan-400">{myMmr} MMR</span>
            </div>
          </div>

          {/* Glowing Neon Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-[11px] font-bold text-slate-400 uppercase">
                Test Progress
              </span>
              <span className="text-cyan-400 font-bold bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded">
                {myPassedCount} / {myTotalCount} ({myPassPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden p-[1px] border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(0,242,254,0.5)]"
                style={{ width: `${myPassPct}%` }}
              />
            </div>
          </div>

          {/* Strike Indicators */}
          <div className="flex items-center justify-between pt-1 text-[11px] font-mono text-slate-400 border-t border-white/5">
            <span className="flex items-center gap-1 text-slate-500">
              <ShieldAlert className="w-3.5 h-3.5" />
              Strikes:
            </span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const hasStrike = myStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Anti-cheat strike incurred' : 'Clean strike slot'}
                    className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] transition-colors border ${
                      hasStrike
                        ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow-[0_0_8px_rgba(255,42,95,0.4)]'
                        : 'bg-white/5 border-white/10 text-slate-600'
                    }`}
                  >
                    {hasStrike ? '✕' : '•'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Authoritative Digital Clock & Match Meta */}
        <div className="flex flex-col items-center justify-center text-center space-y-2 py-1">
          <div className="flex items-center gap-2 font-mono">
            <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1 text-slate-300">
              <Swords className="w-3.5 h-3.5 text-cyan-400" />
              1V1 BATTLE
            </span>
            {isRanked ? (
              <span className="cyber-badge cyber-badge-cyan !py-0.5 !px-2">RANKED</span>
            ) : (
              <span className="cyber-badge cyber-badge-gold !py-0.5 !px-2">CASUAL</span>
            )}
          </div>

          {/* Digital Clock Display */}
          <div
            className={`px-6 py-2 rounded-xl flex items-center gap-3 transition-all border ${
              isTimeExpired
                ? 'bg-black border-rose-500 text-rose-400 glow-crimson'
                : isWarningTime
                ? 'bg-rose-950/40 border-rose-500 text-rose-400 animate-pulse glow-crimson'
                : 'bg-[#0F141F] border-white/10 text-white shadow-lg'
            }`}
          >
            <Clock className={`w-5 h-5 ${isWarningTime ? 'animate-bounce text-rose-400' : 'text-cyan-400'}`} />
            <span className="text-2xl sm:text-3xl font-black font-mono tracking-widest text-cyan-400 drop-shadow-[0_0_10px_rgba(0,242,254,0.4)]">
              {formatTime(secondsRemaining)}
            </span>
            {isWarningTime && (
              <span className="text-[10px] font-black bg-rose-500 text-black px-1.5 py-0.5 rounded uppercase font-mono shadow-[0_0_10px_rgba(255,42,95,0.5)]">
                URGENT
              </span>
            )}
          </div>

          <div className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
            {isTimeExpired ? 'DEADLINE REACHED · EVALUATING' : 'SERVER AUTHORITATIVE CLOCK'}
          </div>
        </div>

        {/* Player 2 Card (Opponent - Purple Cyber Theme) */}
        <div className="bg-[#0F141F] border border-purple-500/30 rounded-xl p-3 shadow-[0_0_15px_rgba(129,140,248,0.1)] flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-black bg-purple-500 text-black px-2 py-0.5 rounded uppercase tracking-wider shadow-[0_0_10px_rgba(129,140,248,0.4)]">
                OPPONENT
              </span>
              <span className="font-bold text-sm text-white font-mono truncate max-w-[130px]">
                {opponentUsername}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-400">
              <span className="text-amber-400 flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                {opponentTrophies}
              </span>
              <span>•</span>
              <span className="text-purple-400">{opponentMmr} MMR</span>
            </div>
          </div>

          {/* Stepped Progress Bar (Opponent) */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-[11px] font-bold text-slate-400 uppercase">
                Opponent Tests
              </span>
              <span className="text-purple-400 font-bold bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.5 rounded">
                {oppPassed} / {oppTotal} ({oppPassPct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-900 rounded-full overflow-hidden p-[1px] border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-purple-400 to-indigo-500 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(129,140,248,0.5)]"
                style={{ width: `${oppPassPct}%` }}
              />
            </div>
          </div>

          {/* Opponent Status Pill & Strikes */}
          <div className="flex items-center justify-between pt-1 border-t border-white/5 font-mono text-[11px]">
            {getOpponentStatusPill()}
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const oppStrikes = opponentTelemetry.strikes || 0;
                const hasStrike = oppStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Opponent incurred anti-cheat strike' : 'Clean strike slot'}
                    className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] transition-colors border ${
                      hasStrike
                        ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                        : 'bg-white/5 border-white/10 text-slate-600'
                    }`}
                  >
                    {hasStrike ? '✕' : '•'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
