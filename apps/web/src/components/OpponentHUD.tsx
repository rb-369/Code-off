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
import { CodeOffLogo } from './CodeOffLogo';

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
        <span className="pill-badge pill-rose animate-pulse">
          <WifiOff className="w-3 h-3" />
          Disconnected (45s Grace)
        </span>
      );
    }
    if (oppPassed > 0) {
      return (
        <span className="pill-badge pill-emerald">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          {oppPassed}/{oppTotal} Tests Passed
        </span>
      );
    }
    if (opponentTelemetry.isTyping) {
      return (
        <span className="pill-badge pill-cyan">
          <Terminal className="w-3 h-3 animate-pulse" />
          Typing...
        </span>
      );
    }
    return (
      <span className="pill-badge bg-white/[0.05] text-slate-400 border border-white/[0.08]">
        In Arena
      </span>
    );
  };

  return (
    <div className="premium-card p-3 sm:p-4 select-none">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        {/* Player 1 Card (You) */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 uppercase tracking-wider">
                You
              </span>
              <span className="font-semibold text-xs text-white truncate max-w-[130px]">
                {myUsername}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="text-amber-400 font-medium">🏆 {myTrophies}</span>
              <span>·</span>
              <span>{myMmr} MMR</span>
            </div>
          </div>

          {/* Clean Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[11px] text-slate-400">
                Tests Passing
              </span>
              <span className="text-xs font-mono font-medium text-slate-200">
                {myPassedCount} / {myTotalCount} ({myPassPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-400 rounded-full transition-all duration-300"
                style={{ width: `${myPassPct}%` }}
              />
            </div>
          </div>

          {/* Strikes */}
          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-white/[0.04]">
            <span className="flex items-center gap-1 text-slate-500">
              <ShieldAlert className="w-3 h-3" />
              Strikes:
            </span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const hasStrike = myStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Anti-cheat strike incurred' : 'Clean strike slot'}
                    className={`w-4 h-4 rounded-full flex items-center justify-center font-bold text-[9px] border transition-colors ${
                      hasStrike
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-white/[0.04] border-white/[0.08] text-slate-600'
                    }`}
                  >
                    {hasStrike ? '✕' : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Authoritative Digital Clock */}
        <div className="flex flex-col items-center justify-center text-center space-y-1.5 py-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <CodeOffLogo size={14} withPlate={false} />
              1v1 Duel
            </span>
            <span className="text-[10px] text-slate-500">
              {isRanked ? 'Ranked' : 'Casual'}
            </span>
          </div>

          {/* Digital Clock Display */}
          <div
            className={`px-5 py-1.5 rounded-full flex items-center gap-2.5 transition-all border ${
              isTimeExpired
                ? 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                : isWarningTime
                ? 'bg-rose-950/20 border-rose-500/30 text-rose-300'
                : 'bg-white/[0.03] border-white/[0.08] text-white'
            }`}
          >
            <Clock className={`w-4 h-4 ${isWarningTime ? 'text-rose-400 animate-pulse' : 'text-slate-400'}`} />
            <span className="text-xl sm:text-2xl font-bold font-mono tracking-wider">
              {formatTime(secondsRemaining)}
            </span>
            {isWarningTime && (
              <span className="text-[10px] font-semibold text-rose-400 uppercase">
                Final 30s
              </span>
            )}
          </div>

          <div className="text-[10px] text-slate-500 uppercase tracking-wider">
            {isTimeExpired ? 'Deadline Reached' : 'Server Clock'}
          </div>
        </div>

        {/* Player 2 Card (Opponent) */}
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-white/[0.08] text-slate-300 border border-white/[0.1] uppercase tracking-wider">
                Rival
              </span>
              <span className="font-semibold text-xs text-white truncate max-w-[130px]">
                {opponentUsername}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span className="text-amber-400 font-medium">🏆 {opponentTrophies}</span>
              <span>·</span>
              <span>{opponentMmr} MMR</span>
            </div>
          </div>

          {/* Opponent Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[11px] text-slate-400">
                Opponent Tests
              </span>
              <span className="text-xs font-mono font-medium text-slate-200">
                {oppPassed} / {oppTotal} ({oppPassPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-400 rounded-full transition-all duration-300"
                style={{ width: `${oppPassPct}%` }}
              />
            </div>
          </div>

          {/* Opponent Status Pill & Strikes */}
          <div className="flex items-center justify-between pt-1 border-t border-white/[0.04] text-[11px]">
            {getOpponentStatusPill()}
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const oppStrikes = opponentTelemetry.strikes || 0;
                const hasStrike = oppStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Opponent incurred anti-cheat strike' : 'Clean strike slot'}
                    className={`w-4 h-4 rounded-full flex items-center justify-center font-bold text-[9px] border transition-colors ${
                      hasStrike
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                        : 'bg-white/[0.04] border-white/[0.08] text-slate-600'
                    }`}
                  >
                    {hasStrike ? '✕' : ''}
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
