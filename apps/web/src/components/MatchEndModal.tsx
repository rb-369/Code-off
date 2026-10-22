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
  // Determine whether current user is Player 1 (Player A) or Player 2 (Player B)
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
        colors: ['#DFFF4F', '#BAE6FD', '#FFB7D5', '#000000', '#BBF7D0'],
      });
    }
  }, [isWinner]);

  // Resolve active user's actual trophy delta and new total based on player slot
  const trophyDelta = (isP1 ? summary.p1TrophyDelta : summary.p2TrophyDelta) ?? 0;
  const newTrophies = isP1 ? summary.p1NewTrophies : summary.p2NewTrophies;
  const oppTrophyDelta = (isP1 ? summary.p2TrophyDelta : summary.p1TrophyDelta) ?? 0;
  const isMitigated = trophyDelta < 0 && trophyDelta > -20; // PRD close match mitigation

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-[#FAF7EE] border-3 border-black p-6 sm:p-8 rounded-2xl brutal-shadow-lg max-w-xl w-full space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-black/15">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-2 py-0.5 rounded uppercase tracking-wider">
              MATCH COMPLETED
            </span>
            <span className="text-xs font-mono font-bold text-stone-500">
              ID: {summary.matchId.substring(0, 8)}
            </span>
          </div>

          <span className="text-xs font-mono font-bold text-stone-500">
            {new Date(summary.endedAt).toLocaleTimeString()}
          </span>
        </div>

        {/* Verdict Hero Banner */}
        <div
          className={`border-3 border-black rounded-xl p-6 text-center brutal-shadow-sm space-y-3 ${
            isWinner
              ? 'bg-[#BBF7D0]'
              : isDraw
              ? 'bg-[#BAE6FD]'
              : 'bg-[#FFB7D5]'
          }`}
        >
          <div className="flex justify-center items-center">
            {isWinner ? (
              <div className="w-16 h-16 rounded-2xl bg-white border-2 border-black flex items-center justify-center brutal-shadow-sm">
                <Trophy className="w-9 h-9 text-amber-500 fill-amber-400" />
              </div>
            ) : isDraw ? (
              <div className="w-16 h-16 rounded-2xl bg-white border-2 border-black flex items-center justify-center brutal-shadow-sm">
                <Swords className="w-9 h-9 text-black" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-white border-2 border-black flex items-center justify-center brutal-shadow-sm">
                <XCircle className="w-9 h-9 text-rose-600" />
              </div>
            )}
          </div>

          <div>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-black font-mono">
              {isWinner ? 'VICTORY!' : isDraw ? 'DRAW!' : 'DEFEAT'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-800 font-medium max-w-md mx-auto mt-1">
              {summary.reason ||
                (isWinner
                  ? 'Outstanding work! All test cases passed ahead of your opponent.'
                  : isDraw
                  ? 'Both combatants solved all test cases within the 500ms atomic draw window!'
                  : 'Opponent satisfied all algorithmic test assertions first. Better luck next duel!')}
            </p>
          </div>

          {/* Trophy Delta Pill */}
          <div className="pt-2 flex flex-wrap justify-center items-center gap-2.5">
            <div
              className={`border-2 border-black px-4 py-1.5 rounded-lg font-mono font-black text-sm brutal-shadow-sm flex items-center gap-1.5 ${
                trophyDelta >= 0 ? 'bg-[#DFFF4F] text-black' : 'bg-white text-black'
              }`}
            >
              <Award className="w-4 h-4 text-black" />
              <span>
                {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} TROPHIES
              </span>
            </div>

            {typeof newTrophies === 'number' && (
              <div className="border-2 border-black px-3.5 py-1.5 rounded-lg font-mono font-black text-xs bg-white text-black brutal-shadow-sm">
                TOTAL: {newTrophies} 🏆
              </div>
            )}

            {isMitigated && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#DFFF4F] text-black border-2 border-black">
                <Sparkles className="w-3.5 h-3.5" />
                Close-Match Loss Mitigation
              </span>
            )}
          </div>
        </div>

        {/* Head-to-Head Combat Matrix */}
        <div className="bg-white border-2 border-black rounded-xl brutal-shadow-sm overflow-hidden">
          <div className="bg-[#FAF7EE] p-3 border-b-2 border-black flex items-center justify-between text-xs font-black">
            <span className="uppercase tracking-wider">HEAD-TO-HEAD BREAKDOWN</span>
            <span className="text-[10px] text-stone-500 uppercase font-mono">OFFICIAL RECORD</span>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#DFFF4F] text-black border-b-2 border-black uppercase font-black text-[11px]">
                <th className="py-2.5 px-3.5 border-r-2 border-black">Metric</th>
                <th className="py-2.5 px-3.5 border-r-2 border-black font-mono">
                  {p1Username} (YOU)
                </th>
                <th className="py-2.5 px-3.5 font-mono">
                  {p2Username} (OPPONENT)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y border-t border-black font-medium">
              <tr>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-bold text-stone-600">
                  Tests Passed
                </td>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-mono font-black">
                  {p1TestsPassed} / {totalTests}
                </td>
                <td className="py-2.5 px-3.5 font-mono font-black">
                  {p2TestsPassed} / {totalTests}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-bold text-stone-600">
                  Penalty Strikes
                </td>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-mono font-black">
                  {p1Strikes} / 3
                </td>
                <td className="py-2.5 px-3.5 font-mono font-black">
                  {p2Strikes} / 3
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-bold text-stone-600">
                  Rating Change
                </td>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-mono font-black">
                  <span className={trophyDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                    {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} 🏆
                  </span>
                </td>
                <td className="py-2.5 px-3.5 font-mono font-black">
                  <span className={oppTrophyDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                    {oppTrophyDelta >= 0 ? `+${oppTrophyDelta}` : `${oppTrophyDelta}`} 🏆
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 border-r-2 border-black font-bold text-stone-600">
                  Result
                </td>
                <td className="py-2.5 px-3.5 border-r-2 border-black">
                  {isWinner ? (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#BBF7D0] text-emerald-950 border border-black">
                      VICTORY
                    </span>
                  ) : isDraw ? (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#BAE6FD] text-blue-950 border border-black">
                      DRAW
                    </span>
                  ) : (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#FFB7D5] text-rose-950 border border-black">
                      DEFEAT
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3.5">
                  {!isWinner && !isDraw ? (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#BBF7D0] text-emerald-950 border border-black">
                      VICTORY
                    </span>
                  ) : isDraw ? (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#BAE6FD] text-blue-950 border border-black">
                      DRAW
                    </span>
                  ) : (
                    <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#FFB7D5] text-rose-950 border border-black">
                      DEFEAT
                    </span>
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
            className="brutal-btn brutal-btn-white w-full sm:w-auto text-xs !py-2.5 !px-5"
          >
            <Home className="w-4 h-4 mr-1.5" />
            RETURN TO LOBBY
          </button>
          <button
            onClick={onPlayAgain}
            className="brutal-btn brutal-btn-yellow w-full sm:w-auto text-xs !py-2.5 !px-6 font-black"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            PLAY AGAIN
          </button>
        </div>
      </div>
    </div>
  );
};
