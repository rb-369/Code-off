'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  Clock,
  ShieldAlert,
  Flame,
  Swords,
  Wifi,
  WifiOff,
  Zap,
  Terminal,
  User,
  AlertTriangle,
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

      // Play audio ticks in final 30 seconds (once per discrete second)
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
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#FFB7D5] text-black border-2 border-black animate-pulse">
          <WifiOff className="w-3.5 h-3.5" />
          DISCONNECTED (45s GRACE)
        </span>
      );
    }
    if (oppPassed > 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#BBF7D0] text-black border-2 border-black">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
          PASSED {oppPassed}/{oppTotal} TESTS
        </span>
      );
    }
    if (opponentTelemetry.isTyping) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#DFFF4F] text-black border-2 border-black">
          <Terminal className="w-3.5 h-3.5 animate-pulse" />
          TYPING IN EDITOR...
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#BAE6FD] text-black border-2 border-black">
        <span className="w-2 h-2 rounded-full bg-blue-600" />
        LIVE IN ARENA
      </span>
    );
  };

  return (
    <div className="bg-[#FAF7EE] border-2 border-black brutal-shadow rounded-xl p-3 sm:p-4 select-none">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-center">
        {/* Player 1 Card (You) */}
        <div className="bg-white border-2 border-black rounded-lg p-3 brutal-shadow-sm flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b-2 border-black/10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-black bg-[#DFFF4F] text-black px-2 py-0.5 rounded border-2 border-black uppercase tracking-wider">
                YOU
              </span>
              <span className="font-bold text-sm text-stone-900 truncate max-w-[130px]">
                {myUsername}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-stone-600 font-mono">
              <span className="text-amber-600">🏆 {myTrophies}</span>
              <span className="text-stone-400">·</span>
              <span>{myMmr} MMR</span>
            </div>
          </div>

          {/* Stepped Hardware Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[11px] font-bold text-stone-600 uppercase tracking-tight">
                Tests Passing
              </span>
              <span className="font-mono font-black text-xs bg-[#FAF7EE] border border-black px-1.5 py-0.5 rounded">
                {myPassedCount} / {myTotalCount} ({myPassPct}%)
              </span>
            </div>
            <div className="h-3 w-full bg-stone-100 rounded-full border-2 border-black overflow-hidden p-[1px]">
              <div
                className="h-full bg-[#DFFF4F] rounded-full transition-all duration-300 border-r border-black"
                style={{ width: `${myPassPct}%` }}
              />
            </div>
          </div>

          {/* Strike Indicators */}
          <div className="flex items-center justify-between pt-1 text-[11px] font-semibold text-stone-600 border-t border-black/10">
            <span className="flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-stone-500" />
              Strikes:
            </span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const hasStrike = myStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Anti-cheat strike incurred (3 strikes = forfeit)' : 'Strike slot clean'}
                    className={`w-5 h-5 rounded border-2 border-black flex items-center justify-center font-black text-[10px] transition-colors ${
                      hasStrike ? 'bg-[#FFB7D5] text-black' : 'bg-stone-100 text-stone-300'
                    }`}
                  >
                    {hasStrike ? '✕' : '•'}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Authoritative Digital Clock & Duel Match Meta */}
        <div className="flex flex-col items-center justify-center text-center space-y-2 py-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1 text-stone-800">
              <Swords className="w-3.5 h-3.5 text-black" />
              1V1 BATTLE
            </span>
            {isRanked ? (
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#DFFF4F] text-black border-2 border-black">
                RANKED
              </span>
            ) : (
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#BAE6FD] text-black border-2 border-black">
                UNRANKED
              </span>
            )}
          </div>

          {/* Countdown Clock Display */}
          <div
            className={`border-3 border-black px-6 py-2 rounded-xl brutal-shadow-sm flex items-center gap-3 transition-all ${
              isTimeExpired
                ? 'bg-black text-[#FFB7D5]'
                : isWarningTime
                ? 'bg-[#FFB7D5] text-black animate-pulse'
                : 'bg-white text-black'
            }`}
          >
            <Clock className={`w-5 h-5 ${isWarningTime ? 'animate-bounce text-black' : 'text-stone-700'}`} />
            <span className="text-2xl sm:text-3xl font-black font-mono tracking-widest">
              {formatTime(secondsRemaining)}
            </span>
            {isWarningTime && (
              <span className="text-[10px] font-black bg-black text-[#FFB7D5] px-1.5 py-0.5 rounded uppercase">
                URGENT
              </span>
            )}
          </div>

          <div className="text-[11px] font-bold text-stone-600 uppercase tracking-tight">
            {isTimeExpired
              ? 'TIME EXPIRED · RESOLVING OUTCOME'
              : 'SERVER AUTHORITATIVE CLOCK'}
          </div>
        </div>

        {/* Player 2 Card (Opponent Fog-of-War HUD) */}
        <div className="bg-white border-2 border-black rounded-lg p-3 brutal-shadow-sm flex flex-col justify-between space-y-2.5">
          <div className="flex items-center justify-between pb-2 border-b-2 border-black/10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-black bg-black text-[#BAE6FD] px-2 py-0.5 rounded border-2 border-black uppercase tracking-wider">
                OPPONENT
              </span>
              <span className="font-bold text-sm text-stone-900 truncate max-w-[130px]">
                {opponentUsername}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-stone-600 font-mono">
              <span className="text-amber-600">🏆 {opponentTrophies}</span>
              <span className="text-stone-400">·</span>
              <span>{opponentMmr} MMR</span>
            </div>
          </div>

          {/* Stepped Hardware Progress Bar (Opponent) */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[11px] font-bold text-stone-600 uppercase tracking-tight">
                Opponent Passed
              </span>
              <span className="font-mono font-black text-xs bg-[#FAF7EE] border border-black px-1.5 py-0.5 rounded">
                {oppPassed} / {oppTotal} ({oppPassPct}%)
              </span>
            </div>
            <div className="h-3 w-full bg-stone-100 rounded-full border-2 border-black overflow-hidden p-[1px]">
              <div
                className="h-full bg-[#BAE6FD] rounded-full transition-all duration-300 border-r border-black"
                style={{ width: `${oppPassPct}%` }}
              />
            </div>
          </div>

          {/* Opponent Status Pill & Strikes */}
          <div className="flex items-center justify-between pt-1 text-[11px] border-t border-black/10">
            {getOpponentStatusPill()}
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const oppStrikes = opponentTelemetry.strikes || 0;
                const hasStrike = oppStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Opponent incurred anti-cheat strike' : 'Clean strike slot'}
                    className={`w-5 h-5 rounded border-2 border-black flex items-center justify-center font-black text-[10px] transition-colors ${
                      hasStrike ? 'bg-[#FFB7D5] text-black' : 'bg-stone-100 text-stone-300'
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
