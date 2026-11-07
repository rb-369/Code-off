'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Swords,
  RotateCcw,
  Home,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Flame,
  Award,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MatchSummary, ResultVerdict } from '@code-off/shared';
import { CodeOffLogo } from './CodeOffLogo';

interface MatchEndModalProps {
  summary: MatchSummary;
  currentUserId: string;
  isPlayerA?: boolean;
  p1Username: string;
  p2Username: string;
  p1TestsPassed: number;
  p2TestsPassed: number;
  totalTests: number;
  p1Strikes: number;
  p2Strikes: number;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

export const MatchEndModal: React.FC<MatchEndModalProps> = ({
  summary,
  currentUserId,
  isPlayerA,
  p1Username,
  p2Username,
  p1TestsPassed,
  p2TestsPassed,
  totalTests,
  p1Strikes,
  p2Strikes,
  onPlayAgain,
  onReturnToLobby,
}) => {
  const isP1 = isPlayerA !== undefined ? isPlayerA : summary.winnerId === currentUserId;
  const isDraw = summary.verdict === ResultVerdict.DRAW;
  const isWinner = summary.winnerId === currentUserId;
  const isDefeat = !isWinner && !isDraw;

  // Trigger confetti on victory
  useEffect(() => {
    if (isWinner) {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.55 },
        colors: ['#f97316', '#38bdf8', '#ffffff', '#e2e8f0'],
      });
    }
  }, [isWinner]);

  // Resolve active user's actual trophy delta and new total based on player slot
  const trophyDelta = (isP1 ? summary.p1TrophyDelta : summary.p2TrophyDelta) ?? 0;
  const newTrophies = isP1 ? summary.p1NewTrophies : summary.p2NewTrophies;
  const oppTrophyDelta = (isP1 ? summary.p2TrophyDelta : summary.p1TrophyDelta) ?? 0;
  const isMitigated = trophyDelta < 0 && trophyDelta > -20;

  return (
    <div className="fixed inset-0 z-50 bg-paper/90 flex items-center justify-center p-4 select-none">
      <div className="premium-card p-6 sm:p-8 max-w-lg w-full space-y-6 rounded-[20px] shadow-elevated">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-rule text-xs">
          <div className="flex items-center gap-2">
            <CodeOffLogo size="xs" />
            <span className="pill-badge badge-sky font-bold">
              Match concluded
            </span>
            <span className="text-ink-muted font-bold">
              Duel <span className="font-mono text-xs">{summary.matchId.substring(0, 8)}</span>
            </span>
          </div>

          <span className="text-ink-muted font-bold">
            <span className="telemetry-num">{new Date(summary.endedAt).toLocaleTimeString()}</span>
          </span>
        </div>

        {/* Verdict Hero Banner */}
        <div
          className={`border rounded-[16px] p-6 text-center space-y-3.5 shadow-sm ${
            isWinner
              ? 'bg-accent-soft border-accent'
              : isDraw
              ? 'bg-paper-3 border-rule'
              : 'bg-paper-3 border-status-error/40'
          }`}
        >
          <div className="flex justify-center items-center">
            {isWinner ? (
              <div className="w-16 h-16 rounded-[16px] bg-paper-2 border border-trophy flex items-center justify-center shadow-sm">
                <Trophy className="w-8 h-8 text-trophy" />
              </div>
            ) : isDraw ? (
              <div className="w-16 h-16 rounded-[16px] bg-paper-2 border border-rule flex items-center justify-center shadow-sm">
                <Swords className="w-8 h-8 text-ink" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-[16px] bg-paper-2 border border-status-error flex items-center justify-center shadow-sm">
                <XCircle className="w-8 h-8 text-status-error" />
              </div>
            )}
          </div>

          <div>
            <h2 className="hud-display text-2xl sm:text-3xl text-ink font-bold">
              {isWinner ? 'VICTORY' : isDraw ? 'DRAW' : 'DEFEAT'}
            </h2>
            <p className="text-xs sm:text-sm text-ink-2 font-normal max-w-sm mx-auto mt-1 leading-relaxed">
              {summary.reason ||
                (isWinner
                  ? 'All algorithmic test assertions passed ahead of opposing combatant.'
                  : isDraw
                  ? 'Both combatants solved all test cases within the 500ms draw window.'
                  : 'Opposing combatant satisfied all test cases first.')}
            </p>
          </div>

          {/* Trophy Delta Pill */}
          <div className="pt-2 flex flex-wrap justify-center items-center gap-2">
            <div
              className={`border px-3.5 py-1.5 rounded-pill text-xs font-bold flex items-center gap-1.5 shadow-sm ${
                trophyDelta >= 0
                  ? 'bg-paper-2 text-trophy border-trophy'
                  : 'bg-paper-2 text-accent border-accent'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span className="telemetry-num">
                {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} trophies
              </span>
            </div>

            {typeof newTrophies === 'number' && (
              <div className="border border-rule px-3.5 py-1.5 rounded-pill text-xs font-bold bg-paper-2 text-ink-2 flex items-center gap-1.5 shadow-sm">
                <span>Rating: <span className="telemetry-num font-bold text-ink">{newTrophies}</span></span>
                <Trophy className="w-3.5 h-3.5 text-trophy" />
              </div>
            )}

            {isMitigated && (
              <span className="pill-badge badge-sky font-bold">
                <Sparkles className="w-3 h-3 text-accent2" />
                <span>Loss mitigation applied (-60%)</span>
              </span>
            )}
          </div>
        </div>

        {/* Head-to-Head Combat Matrix */}
        <div className="bg-paper-3 border border-rule rounded-[14px] overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-paper text-ink-muted border-b border-rule text-xs font-bold">
                <th className="py-2.5 px-3.5 border-r border-rule">Combat metric</th>
                <th className="py-2.5 px-3.5 border-r border-rule text-accent font-bold">
                  {p1Username} (You)
                </th>
                <th className="py-2.5 px-3.5 text-accent2 font-bold">
                  {p2Username} (Rival)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-ink-2 font-bold">
              <tr>
                <td className="py-2.5 px-3.5 border-r border-rule text-ink-muted">
                  Tests passed
                </td>
                <td className="py-2.5 px-3.5 border-r border-rule text-ink">
                  <span className="telemetry-num">{p1TestsPassed}</span> / <span className="telemetry-num">{totalTests}</span>
                </td>
                <td className="py-2.5 px-3.5 text-ink">
                  <span className="telemetry-num">{p2TestsPassed}</span> / <span className="telemetry-num">{totalTests}</span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-rule text-ink-muted">
                  Anti-cheat strikes
                </td>
                <td className="py-2.5 px-3.5 border-r border-rule text-ink">
                  <span className="telemetry-num">{p1Strikes}</span> / 3
                </td>
                <td className="py-2.5 px-3.5 text-ink">
                  <span className="telemetry-num">{p2Strikes}</span> / 3
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-rule text-ink-muted">
                  Trophy adjustment
                </td>
                <td className="py-2.5 px-3.5 border-r border-rule">
                  <span className={`flex items-center gap-1 ${trophyDelta >= 0 ? 'text-trophy' : 'text-accent'}`}>
                    <span className="telemetry-num">{trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`}</span>
                    <Trophy className="w-3 h-3 text-trophy" />
                  </span>
                </td>
                <td className="py-2.5 px-3.5">
                  <span className={`flex items-center gap-1 ${oppTrophyDelta >= 0 ? 'text-trophy' : 'text-accent'}`}>
                    <span className="telemetry-num">{oppTrophyDelta >= 0 ? `+${oppTrophyDelta}` : `${oppTrophyDelta}`}</span>
                    <Trophy className="w-3 h-3 text-trophy" />
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-rule text-ink-muted">
                  Outcome
                </td>
                <td className="py-2.5 px-3.5 border-r border-rule">
                  {isWinner ? (
                    <span className="pill-badge badge-orange font-bold">VICTORY</span>
                  ) : isDraw ? (
                    <span className="pill-badge badge-neutral font-bold">DRAW</span>
                  ) : (
                    <span className="pill-badge badge-neutral font-bold">DEFEAT</span>
                  )}
                </td>
                <td className="py-2.5 px-3.5">
                  {!isWinner && !isDraw ? (
                    <span className="pill-badge badge-sky font-bold">VICTORY</span>
                  ) : isDraw ? (
                    <span className="pill-badge badge-neutral font-bold">DRAW</span>
                  ) : (
                    <span className="pill-badge badge-neutral font-bold">DEFEAT</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
          <button
            onClick={onReturnToLobby}
            className="btn-secondary w-full sm:w-auto text-xs !py-2.5 !px-4 font-bold"
          >
            <Home className="w-3.5 h-3.5 mr-1.5" />
            <span>Return to lobby</span>
          </button>
          <button
            onClick={onPlayAgain}
            className="btn-primary w-full sm:w-auto text-xs !py-2.5 !px-6 font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            <span>Play again</span>
          </button>
        </div>
      </div>
    </div>
  );
};