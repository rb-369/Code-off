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
        particleCount: 100,
        spread: 80,
        origin: { y: 0.55 },
        colors: ['#00F2FE', '#FBBF24', '#10B981', '#818CF8', '#FFFFFF'],
      });
    }
  }, [isWinner]);

  // Resolve active user's actual trophy delta and new total based on player slot
  const trophyDelta = (isP1 ? summary.p1TrophyDelta : summary.p2TrophyDelta) ?? 0;
  const newTrophies = isP1 ? summary.p1NewTrophies : summary.p2NewTrophies;
  const oppTrophyDelta = (isP1 ? summary.p2TrophyDelta : summary.p1TrophyDelta) ?? 0;
  const isMitigated = trophyDelta < 0 && trophyDelta > -20; // PRD close match mitigation

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-[#0B0F19] border border-white/15 p-6 sm:p-8 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] max-w-xl w-full space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded uppercase tracking-wider">
              POST-COMBAT DIAGNOSTIC
            </span>
            <span className="text-slate-500">
              ID: {summary.matchId.substring(0, 8)}
            </span>
          </div>

          <span className="text-slate-500">
            {new Date(summary.endedAt).toLocaleTimeString()}
          </span>
        </div>

        {/* Verdict Hero Banner */}
        <div
          className={`border rounded-xl p-6 text-center space-y-3 relative overflow-hidden ${
            isWinner
              ? 'bg-gradient-to-b from-emerald-950/40 via-[#0F181B] to-[#0A0E17] border-emerald-500/40 shadow-[0_0_30px_rgba(16,185,129,0.2)]'
              : isDraw
              ? 'bg-gradient-to-b from-cyan-950/40 via-[#0C1520] to-[#0A0E17] border-cyan-500/40 shadow-[0_0_30px_rgba(0,242,254,0.2)]'
              : 'bg-gradient-to-b from-rose-950/40 via-[#1A0F15] to-[#0A0E17] border-rose-500/40 shadow-[0_0_30px_rgba(255,42,95,0.2)]'
          }`}
        >
          <div className="flex justify-center items-center">
            {isWinner ? (
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.3)]">
                <Trophy className="w-9 h-9 text-amber-400" />
              </div>
            ) : isDraw ? (
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(0,242,254,0.3)]">
                <Swords className="w-9 h-9 text-cyan-400" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(255,42,95,0.3)]">
                <XCircle className="w-9 h-9 text-rose-400" />
              </div>
            )}
          </div>

          <div>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight font-mono text-white">
              {isWinner ? 'VICTORY' : isDraw ? 'ATOMIC DRAW' : 'DEFEAT'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-md mx-auto mt-1 leading-relaxed">
              {summary.reason ||
                (isWinner
                  ? 'Outstanding work! All algorithmic assertions passed ahead of your rival.'
                  : isDraw
                  ? 'Both combatants solved all test cases within the 500ms atomic draw window!'
                  : 'Opponent satisfied all algorithmic test assertions first. Queue up for revenge!')}
            </p>
          </div>

          {/* Trophy Delta Pill */}
          <div className="pt-2 flex flex-wrap justify-center items-center gap-2.5 font-mono">
            <div
              className={`border px-4 py-1.5 rounded-lg text-sm font-black flex items-center gap-1.5 ${
                trophyDelta >= 0
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                  : 'bg-white/5 text-slate-300 border-white/10'
              }`}
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>
                {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} TROPHIES
              </span>
            </div>

            {typeof newTrophies === 'number' && (
              <div className="border border-white/10 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white/5 text-slate-300">
                RATING: {newTrophies} 🏆
              </div>
            )}

            {isMitigated && (
              <span className="cyber-badge cyber-badge-cyan">
                <Sparkles className="w-3.5 h-3.5" />
                Close-Match Loss Mitigation Active
              </span>
            )}
          </div>
        </div>

        {/* Head-to-Head Combat Matrix */}
        <div className="bg-[#080A0F] border border-white/10 rounded-xl overflow-hidden font-mono">
          <div className="bg-[#121620] p-3 border-b border-white/10 flex items-center justify-between text-xs font-bold">
            <span className="uppercase tracking-wider text-slate-300">HEAD-TO-HEAD BREAKDOWN</span>
            <span className="text-[10px] text-cyan-400 uppercase">SANCTIONED RECORD</span>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-white/5 text-slate-300 border-b border-white/10 uppercase font-black text-[11px]">
                <th className="py-2.5 px-3.5 border-r border-white/10">Metric</th>
                <th className="py-2.5 px-3.5 border-r border-white/10 text-cyan-400">
                  {p1Username} (YOU)
                </th>
                <th className="py-2.5 px-3.5 text-purple-400">
                  {p2Username} (OPPONENT)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-slate-300">
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/10 text-slate-500 font-bold">
                  Tests Passed
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/10 font-bold text-white">
                  {p1TestsPassed} / {totalTests}
                </td>
                <td className="py-2.5 px-3.5 font-bold text-white">
                  {p2TestsPassed} / {totalTests}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/10 text-slate-500 font-bold">
                  Penalty Strikes
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/10 font-bold text-white">
                  {p1Strikes} / 3
                </td>
                <td className="py-2.5 px-3.5 font-bold text-white">
                  {p2Strikes} / 3
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r-2 border-white/10 text-slate-500 font-bold">
                  Trophy Delta
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/10 font-bold">
                  <span className={trophyDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} 🏆
                  </span>
                </td>
                <td className="py-2.5 px-3.5 font-bold">
                  <span className={oppTrophyDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {oppTrophyDelta >= 0 ? `+${oppTrophyDelta}` : `${oppTrophyDelta}`} 🏆
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r border-white/10 text-slate-500 font-bold">
                  Final Status
                </td>
                <td className="py-2.5 px-3.5 border-r border-white/10">
                  {isWinner ? (
                    <span className="cyber-badge cyber-badge-emerald !py-0.5 !px-2">VICTORY</span>
                  ) : isDraw ? (
                    <span className="cyber-badge cyber-badge-cyan !py-0.5 !px-2">DRAW</span>
                  ) : (
                    <span className="cyber-badge cyber-badge-crimson !py-0.5 !px-2">DEFEAT</span>
                  )}
                </td>
                <td className="py-2.5 px-3.5">
                  {!isWinner && !isDraw ? (
                    <span className="cyber-badge cyber-badge-emerald !py-0.5 !px-2">VICTORY</span>
                  ) : isDraw ? (
                    <span className="cyber-badge cyber-badge-cyan !py-0.5 !px-2">DRAW</span>
                  ) : (
                    <span className="cyber-badge cyber-badge-crimson !py-0.5 !px-2">DEFEAT</span>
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
            className="cyber-btn cyber-btn-glass w-full sm:w-auto text-xs !py-2.5 !px-5 font-mono"
          >
            <Home className="w-4 h-4 mr-1.5" />
            RETURN TO LOBBY
          </button>
          <button
            onClick={onPlayAgain}
            className="cyber-btn cyber-btn-cyan w-full sm:w-auto text-xs !py-2.5 !px-6 font-mono font-black"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            PLAY AGAIN
          </button>
        </div>
      </div>
    </div>
  );
};
