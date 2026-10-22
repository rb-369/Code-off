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
        particleCount: 80,
        spread: 70,
        origin: { y: 0.55 },
        colors: ['#38BDF8', '#F59E0B', '#10B981', '#FFFFFF'],
      });
    }
  }, [isWinner]);

  // Resolve active user's actual trophy delta and new total based on player slot
  const trophyDelta = (isP1 ? summary.p1TrophyDelta : summary.p2TrophyDelta) ?? 0;
  const newTrophies = isP1 ? summary.p1NewTrophies : summary.p2NewTrophies;
  const oppTrophyDelta = (isP1 ? summary.p2TrophyDelta : summary.p1TrophyDelta) ?? 0;
  const isMitigated = trophyDelta < 0 && trophyDelta > -20;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="premium-card p-6 sm:p-8 max-w-lg w-full space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] text-xs">
          <div className="flex items-center gap-2">
            <CodeOffLogo size="xs" />
            <span className="pill-badge pill-cyan">
              Match Completed
            </span>
            <span className="text-slate-500 font-mono">
              ID: {summary.matchId.substring(0, 8)}
            </span>
          </div>

          <span className="text-slate-500 font-mono">
            {new Date(summary.endedAt).toLocaleTimeString()}
          </span>
        </div>

        {/* Verdict Hero Banner */}
        <div
          className={`border rounded-2xl p-6 text-center space-y-3 ${
            isWinner
              ? 'bg-emerald-950/20 border-emerald-500/30'
              : isDraw
              ? 'bg-sky-950/20 border-sky-500/30'
              : 'bg-rose-950/20 border-rose-500/30'
          }`}
        >
          <div className="flex justify-center items-center">
            {isWinner ? (
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                <Trophy className="w-8 h-8 text-amber-400" />
              </div>
            ) : isDraw ? (
              <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
                <Swords className="w-8 h-8 text-sky-400" />
              </div>
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
                <XCircle className="w-8 h-8 text-rose-400" />
              </div>
            )}
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isWinner ? 'Victory' : isDraw ? 'Draw' : 'Defeat'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 font-normal max-w-sm mx-auto mt-1 leading-relaxed">
              {summary.reason ||
                (isWinner
                  ? 'All test cases satisfied ahead of opposing combatant.'
                  : isDraw
                  ? 'Both combatants solved all test cases within the 500ms draw window.'
                  : 'Opponent satisfied all algorithmic test assertions first.')}
            </p>
          </div>

          {/* Trophy Delta Pill */}
          <div className="pt-2 flex flex-wrap justify-center items-center gap-2">
            <div
              className={`border px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                trophyDelta >= 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-white/5 text-slate-300 border-white/10'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} Trophies
              </span>
            </div>

            {typeof newTrophies === 'number' && (
              <div className="border border-white/10 px-3 py-1.5 rounded-full text-xs font-medium bg-white/5 text-slate-300">
                New Rating: {newTrophies} 🏆
              </div>
            )}

            {isMitigated && (
              <span className="pill-badge pill-cyan">
                <Sparkles className="w-3 h-3" />
                Close-Match Loss Mitigation
              </span>
            )}
          </div>
        </div>

        {/* Head-to-Head Combat Matrix */}
        <div className="bg-black/30 border border-white/[0.08] rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-white/[0.03] text-slate-400 border-b border-white/[0.08] uppercase text-[11px] font-semibold">
                <th className="py-2.5 px-3.5 border-r border-white/[0.08]">Metric</th>
                <th className="py-2.5 px-3.5 border-r border-white/[0.08] text-slate-200">
                  {p1Username} (You)
                </th>
                <th className="py-2.5 px-3.5 text-slate-200">
                  {p2Username} (Rival)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-slate-300">
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] text-slate-500 font-medium">
                  Tests Passed
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] font-mono font-medium text-white">
                  {p1TestsPassed} / {totalTests}
                </td>
                <td className="py-2.5 px-3.5 font-mono font-medium text-white">
                  {p2TestsPassed} / {totalTests}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] text-slate-500 font-medium">
                  Strikes
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] font-mono text-white">
                  {p1Strikes} / 3
                </td>
                <td className="py-2.5 px-3.5 font-mono text-white">
                  {p2Strikes} / 3
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] text-slate-500 font-medium">
                  Trophy Change
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] font-mono font-medium">
                  <span className={trophyDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} 🏆
                  </span>
                </td>
                <td className="py-2.5 px-3.5 font-mono font-medium">
                  <span className={oppTrophyDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {oppTrophyDelta >= 0 ? `+${oppTrophyDelta}` : `${oppTrophyDelta}`} 🏆
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08] text-slate-500 font-medium">
                  Result
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/[0.08]">
                  {isWinner ? (
                    <span className="pill-badge pill-emerald">Victory</span>
                  ) : isDraw ? (
                    <span className="pill-badge pill-cyan">Draw</span>
                  ) : (
                    <span className="pill-badge pill-rose">Defeat</span>
                  )}
                </td>
                <td className="py-2.5 px-3.5">
                  {!isWinner && !isDraw ? (
                    <span className="pill-badge pill-emerald">Victory</span>
                  ) : isDraw ? (
                    <span className="pill-badge pill-cyan">Draw</span>
                  ) : (
                    <span className="pill-badge pill-rose">Defeat</span>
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
            className="btn-secondary w-full sm:w-auto text-xs !py-2.5 !px-5"
          >
            <Home className="w-3.5 h-3.5 mr-1.5" />
            Return to Lobby
          </button>
          <button
            onClick={onPlayAgain}
            className="btn-primary w-full sm:w-auto text-xs !py-2.5 !px-6 font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
};
