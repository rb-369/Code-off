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
  Shield,
  Crosshair,
  Activity,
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
        <span className="pill-badge badge-orange animate-pulse flex items-center gap-1 font-bold">
          <WifiOff className="w-3 h-3" />
          <span>Disconnected (45s grace)</span>
        </span>
      );
    }
    if (oppPassed > 0) {
      return (
        <span className="pill-badge badge-sky flex items-center gap-1 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-accent2 animate-pulse" />
          <span><span className="telemetry-num">{oppPassed}</span>/<span className="telemetry-num">{oppTotal}</span> tests passed</span>
        </span>
      );
    }
    if (opponentTelemetry.isTyping) {
      return (
        <span className="pill-badge badge-sky flex items-center gap-1 font-bold">
          <Terminal className="w-3 h-3 animate-pulse" />
          <span>Typing solution…</span>
        </span>
      );
    }
    return (
      <span className="pill-badge badge-neutral flex items-center gap-1 font-bold">
        <Activity className="w-3 h-3" />
        <span>In arena</span>
      </span>
    );
  };

  return (
    <div className="premium-card p-5 select-none rounded-[16px]">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        {/* Player 1 Card (You) */}
        <div className="bg-paper-3 border border-rule rounded-[14px] p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-rule">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-pill text-xs font-bold bg-accent text-accent-ink shadow-sm">
                YOU
              </span>
              <span className="font-bold text-xs text-ink truncate max-w-[130px]">
                {myUsername}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <span className="text-trophy font-bold flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                <span className="telemetry-num">{myTrophies}</span>
              </span>
              <span className="text-ink-muted">/</span>
              <span className="font-bold"><span className="telemetry-num">{myMmr}</span> MMR</span>
            </div>
          </div>

          {/* Test Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-xs text-ink font-bold">
                Test assertion progress
              </span>
              <span className="text-xs font-bold text-ink">
                <span className="telemetry-num">{myPassedCount}</span> / <span className="telemetry-num">{myTotalCount}</span> (<span className="telemetry-num">{myPassPct}</span>%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-paper rounded-pill overflow-hidden p-[2px] border border-rule shadow-inner">
              <div
                className="h-full w-full bg-accent rounded-pill origin-left transition-transform duration-300"
                style={{ transform: `scaleX(${myPassPct / 100})` }}
              />
            </div>
          </div>

          {/* Strikes */}
          <div className="flex items-center justify-between pt-1 text-xs text-ink-muted border-t border-rule font-bold">
            <span className="flex items-center gap-1 text-ink-muted">
              <ShieldAlert className="w-3.5 h-3.5 text-accent" />
              <span>Anti-cheat strikes:</span>
            </span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const hasStrike = myStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Anti-cheat strike incurred' : 'Clean strike slot'}
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs border transition-colors ${
                      hasStrike
                        ? 'bg-status-error text-paper border-status-error'
                        : 'bg-paper-2 border-rule text-ink-muted'
                    }`}
                  >
                    {hasStrike ? '✕' : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Authoritative Digital Clock & Match Status */}
        <div className="flex flex-col items-center justify-center text-center space-y-2 py-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-ink flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-accent" />
              <span className="hud-display text-sm">1v1 Duel face-off</span>
            </span>
            <span className="pill-badge badge-sky text-xs font-bold">
              {isRanked ? 'Ranked' : 'Casual'}
            </span>
          </div>

          {/* Digital Clock Display */}
          <div
            className={`px-5 py-2.5 rounded-pill flex items-center gap-2.5 border transition-colors shadow-sm ${
              isTimeExpired
                ? 'bg-status-error/15 border-status-error text-status-error'
                : isWarningTime
                ? 'bg-status-error/15 border-status-error text-status-error animate-pulse'
                : 'bg-paper-2 border-rule text-ink'
            }`}
          >
            <Clock className={`w-4 h-4 ${isWarningTime ? 'text-status-error animate-pulse' : 'text-accent2'}`} />
            <span className="text-xl sm:text-2xl font-bold telemetry-num tracking-wider">
              {formatTime(secondsRemaining)}
            </span>
            {isWarningTime && (
              <span className="text-xs font-bold text-status-error">
                Final 30s
              </span>
            )}
          </div>

          <div className="text-xs text-ink-muted font-bold">
            {isTimeExpired ? 'Match deadline reached' : 'Authoritative server clock'}
          </div>
        </div>

        {/* Player 2 Card (Opponent) */}
        <div className="bg-paper-3 border border-rule rounded-[14px] p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-rule">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-pill text-xs font-bold bg-accent2 text-accent2-ink shadow-sm">
                RIVAL
              </span>
              <span className="font-bold text-xs text-ink truncate max-w-[130px]">
                {opponentUsername}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <span className="text-trophy font-bold flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                <span className="telemetry-num">{opponentTrophies}</span>
              </span>
              <span className="text-ink-muted">/</span>
              <span className="font-bold"><span className="telemetry-num">{opponentMmr}</span> MMR</span>
            </div>
          </div>

          {/* Opponent Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-xs text-ink font-bold">
                Rival assertion progress
              </span>
              <span className="text-xs font-bold text-ink">
                <span className="telemetry-num">{oppPassed}</span> / <span className="telemetry-num">{oppTotal}</span> (<span className="telemetry-num">{oppPassPct}</span>%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-paper rounded-pill overflow-hidden p-[2px] border border-rule shadow-inner">
              <div
                className="h-full w-full bg-accent2 rounded-pill origin-left transition-transform duration-300"
                style={{ transform: `scaleX(${oppPassPct / 100})` }}
              />
            </div>
          </div>

          {/* Opponent Status Pill & Strikes */}
          <div className="flex items-center justify-between pt-1 border-t border-rule text-xs font-bold">
            {getOpponentStatusPill()}
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((idx) => {
                const oppStrikes = opponentTelemetry.strikes || 0;
                const hasStrike = oppStrikes > idx;
                return (
                  <div
                    key={idx}
                    title={hasStrike ? 'Opponent incurred anti-cheat strike' : 'Clean strike slot'}
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs border transition-colors ${
                      hasStrike
                        ? 'bg-status-error text-paper border-status-error'
                        : 'bg-paper-2 border-rule text-ink-muted'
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