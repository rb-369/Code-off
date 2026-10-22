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
    const rem = Math.max(0, Math.floor((deadlineAt - Date.now()) / 1000));
    return rem;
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
        <span className="brutal-badge brutal-badge-pink flex items-center gap-1 animate-pulse">
          <WifiOff className="w-3 h-3" />
          DISCONNECTED [45s RECONNECT]
        </span>
      );
    }
    if (oppPassed > 0) {
      return (
        <span className="brutal-badge brutal-badge-green flex items-center gap-1 font-black">
          ● PASSED {oppPassed}/{oppTotal} TESTS
        </span>
      );
    }
    if (opponentTelemetry.isTyping) {
      return (
        <span className="brutal-badge brutal-badge-yellow flex items-center gap-1 font-black animate-pulse">
          <Terminal className="w-3 h-3" />
          TYPING...
        </span>
      );
    }
    return (
      <span className="brutal-badge brutal-badge-blue flex items-center gap-1">
        ● LIVE IN ARENA
      </span>
    );
  };

  return (
    <div className="bg-[#FAF7EE] border-2 border-black brutal-shadow p-3 sm:p-4 select-none">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
        {/* Player 1 Card (You) */}
        <div className="bg-white border-2 border-black p-2.5 brutal-shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-1.5 border-b border-black/15">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-black bg-[#DFFF4F] text-black px-1.5 py-0.2 border border-black uppercase">
                YOU
              </span>
              <span className="font-mono font-black text-xs uppercase truncate max-w-[130px]">
                {myUsername}
              </span>
            </div>
            <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-stone-600">
              <span>🏆 {myTrophies}</span>
              <span>· {myMmr} MMR</span>
            </div>
          </div>

          {/* Stepped Hardware Progress Bar */}
          <div className="mt-2 space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono font-black">
              <span>TEST SUITE PROGRESS</span>
              <span className="bg-[#FAF7EE] border border-black px-1">
                {myPassedCount}/{myTotalCount} ({myPassPct}%)
              </span>
            </div>
            <div className="brutal-progress h-2.5">
              <div
                className="brutal-progress-fill bg-[#DFFF4F]"
                style={{ width: `${myPassPct}%` }}
              />
            </div>
          </div>

          {/* Strike Boxes */}
          <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-black/15 text-[10px] font-mono">
            <span className="text-stone-600 font-bold">ANTI-CHEAT STRIKES:</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((idx) => {
                const hasStrike = myStrikes > idx;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-4 border border-black flex items-center justify-center font-black text-[9px] ${
                      hasStrike ? 'bg-[#FFB7D5] text-black' : 'bg-stone-100 text-stone-300'
                    }`}
                  >
                    {hasStrike ? '✕' : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Authoritative Clock & Duel Match Meta */}
        <div className="flex flex-col items-center justify-center text-center space-y-1.5 py-1">
          <div className="flex items-center gap-1.5 text-xs font-mono font-black uppercase text-stone-700">
            <Swords className="w-3.5 h-3.5 text-black" />
            <span>1V1 FIELD ARENA</span>
            {isRanked ? (
              <span className="brutal-badge brutal-badge-yellow !text-[9px] !py-0">
                RANKED
              </span>
            ) : (
              <span className="brutal-badge brutal-badge-blue !text-[9px] !py-0">
                UNRANKED
              </span>
            )}
          </div>

          {/* Countdown Clock Box */}
          <div
            className={`border-2 border-black px-4 py-1.5 brutal-shadow-sm flex items-center gap-2 font-mono font-black transition-colors ${
              isTimeExpired
                ? 'bg-black text-[#FFB7D5]'
                : isWarningTime
                ? 'bg-[#FFB7D5] text-black animate-pulse'
                : 'bg-white text-black'
            }`}
          >
            <Clock className={`w-4 h-4 ${isWarningTime ? 'animate-bounce' : ''}`} />
            <span className="text-lg tracking-wider">
              {formatTime(secondsRemaining)}
            </span>
            {isWarningTime && (
              <span className="text-[10px] bg-black text-[#FFB7D5] px-1 py-0.5">
                ALERT
              </span>
            )}
          </div>

          <div className="text-[10px] font-mono text-stone-600 font-bold uppercase">
            {isTimeExpired
              ? 'DEADLINE REACHED // RESOLVING'
              : 'SERVER AUTHORITATIVE COUNTDOWN'}
          </div>
        </div>

        {/* Player 2 Card (Opponent Fog-of-War HUD) */}
        <div className="bg-white border-2 border-black p-2.5 brutal-shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-1.5 border-b border-black/15">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-1.5 py-0.2 uppercase">
                OPPONENT
              </span>
              <span className="font-mono font-black text-xs uppercase truncate max-w-[130px]">
                {opponentUsername}
              </span>
            </div>
            <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-stone-600">
              <span>🏆 {opponentTrophies}</span>
              <span>· {opponentMmr} MMR</span>
            </div>
          </div>

          {/* Stepped Hardware Progress Bar (Opponent) */}
          <div className="mt-2 space-y-1">
            <div className="flex justify-between items-center text-[10px] font-mono font-black">
              <span>TELEMETRY PASS RATE</span>
              <span className="bg-[#FAF7EE] border border-black px-1">
                {oppPassed}/{oppTotal} ({oppPassPct}%)
              </span>
            </div>
            <div className="brutal-progress h-2.5">
              <div
                className="brutal-progress-fill bg-[#BAE6FD]"
                style={{ width: `${oppPassPct}%` }}
              />
            </div>
          </div>

          {/* Opponent Status Pill & Strikes */}
          <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-black/15 text-[10px] font-mono">
            {getOpponentStatusPill()}
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((idx) => {
                const oppStrikes = opponentTelemetry.strikes || 0;
                const hasStrike = oppStrikes > idx;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-4 border border-black flex items-center justify-center font-black text-[9px] ${
                      hasStrike ? 'bg-[#FFB7D5] text-black' : 'bg-stone-100 text-stone-300'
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
