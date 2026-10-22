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
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#DFFF4F', '#BAE6FD', '#FFB7D5', '#000000', '#BBF7D0'],
      });
    }
  }, [isWinner]);

  // Resolve active user's actual trophy delta and new total based on player slot
  const trophyDelta = isP1 ? summary.p1TrophyDelta : summary.p2TrophyDelta;
  const newTrophies = isP1 ? summary.p1NewTrophies : summary.p2NewTrophies;
  const oppTrophyDelta = isP1 ? summary.p2TrophyDelta : summary.p1TrophyDelta;
  const isMitigated = trophyDelta < 0 && trophyDelta > -20; // PRD close match mitigation

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-none flex items-center justify-center p-4 select-none">
      <div className="bg-[#FAF7EE] border-3 border-black p-6 sm:p-8 brutal-shadow-lg max-w-xl w-full space-y-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Diagnostic Banner */}
        <div className="flex items-center justify-between pb-3 border-b-2 border-black">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-2 py-0.5 uppercase">
              POST-COMBAT DIAGNOSTIC // 00-FINAL
            </span>
            <span className="brutal-badge brutal-badge-black !text-[9px]">
              ID: {summary.matchId.substring(0, 8)}
            </span>
          </div>

          <span className="text-xs font-mono font-bold text-stone-600">
            {new Date(summary.endedAt).toLocaleTimeString()}
          </span>
        </div>

        {/* Verdict Hero Banner */}
        <div
          className={`border-2 border-black p-5 text-center brutal-shadow-sm space-y-2 ${
            isWinner
              ? 'bg-[#BBF7D0]'
              : isDraw
              ? 'bg-[#BAE6FD]'
              : 'bg-[#FFB7D5]'
          }`}
        >
          <div className="flex justify-center items-center gap-2">
            {isWinner ? (
              <Trophy className="w-8 h-8 text-black fill-current animate-bounce" />
            ) : isDraw ? (
              <Swords className="w-8 h-8 text-black" />
            ) : (
              <XCircle className="w-8 h-8 text-black" />
            )}
          </div>

          <h2 className="text-3xl sm:text-4xl font-black uppercase font-mono tracking-tight text-black">
            {isWinner ? 'TACTICAL VICTORY' : isDraw ? 'ATOMIC DRAW' : 'MISSION DEFEAT'}
          </h2>

          <p className="font-mono text-xs text-stone-800 font-bold max-w-md mx-auto">
            {summary.reason ||
              (isWinner
                ? 'All test cases satisfied ahead of opposing combatant.'
                : isDraw
                ? 'Both combatants solved all test cases within the atomic draw threshold window.'
                : 'Opponent satisfied all algorithmic assertions first.')}
          </p>

          {/* Trophy Delta Pill */}
          <div className="pt-2 flex flex-wrap justify-center items-center gap-2">
            <div
              className={`border-2 border-black px-4 py-1.5 font-mono font-black text-sm brutal-shadow-sm flex items-center gap-1.5 ${
                trophyDelta >= 0 ? 'bg-[#DFFF4F] text-black' : 'bg-white text-black'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>
                {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} TROPHIES
              </span>
            </div>

            {typeof newTrophies === 'number' && (
              <div className="border-2 border-black px-3 py-1.5 font-mono font-black text-xs bg-white text-black brutal-shadow-sm">
                NEW RATING: {newTrophies} 🏆
              </div>
            )}

            {isMitigated && (
              <span className="brutal-badge brutal-badge-yellow text-[10px]">
                CLOSE-MATCH LOSS MITIGATION ACTIVE
              </span>
            )}
          </div>
        </div>

        {/* High-Density Comparison Matrix */}
        <div className="bg-white border-2 border-black brutal-shadow-sm overflow-hidden">
          <div className="bg-[#FAF7EE] p-2.5 border-b-2 border-black flex items-center justify-between text-xs font-mono font-black">
            <span>HEAD-TO-HEAD COMBAT MATRIX</span>
            <span className="text-[10px] text-stone-600 uppercase">SANCTIONED MATCH</span>
          </div>

          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-[#DFFF4F] text-black border-b-2 border-black uppercase font-black text-[11px]">
                <th className="py-2 px-3 border-r-2 border-black">METRIC</th>
                <th className="py-2 px-3 border-r-2 border-black">{p1Username} (YOU)</th>
                <th className="py-2 px-3">{p2Username} (OPPONENT)</th>
              </tr>
            </thead>
            <tbody className="divide-y border-t border-black">
              <tr>
                <td className="py-2 px-3 border-r-2 border-black font-bold text-stone-600">
                  TESTS PASSED
                </td>
                <td className="py-2 px-3 border-r-2 border-black font-black">
                  {p1TestsPassed} / {totalTests}
                </td>
                <td className="py-2 px-3 font-black">
                  {p2TestsPassed} / {totalTests}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 border-r-2 border-black font-bold text-stone-600">
                  PENALTY STRIKES
                </td>
                <td className="py-2 px-3 border-r-2 border-black font-black">
                  {p1Strikes} / 3
                </td>
                <td className="py-2 px-3 font-black">
                  {p2Strikes} / 3
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 border-r-2 border-black font-bold text-stone-600">
                  RATING DELTA
                </td>
                <td className="py-2 px-3 border-r-2 border-black font-black">
                  {trophyDelta >= 0 ? `+${trophyDelta}` : `${trophyDelta}`} 🏆
                </td>
                <td className="py-2 px-3 font-black">
                  {oppTrophyDelta >= 0 ? `+${oppTrophyDelta}` : `${oppTrophyDelta}`} 🏆
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 border-r-2 border-black font-bold text-stone-600">
                  FINAL VERDICT
                </td>
                <td className="py-2 px-3 border-r-2 border-black">
                  {isWinner ? (
                    <span className="brutal-badge brutal-badge-green">WINNER</span>
                  ) : isDraw ? (
                    <span className="brutal-badge brutal-badge-blue">DRAW</span>
                  ) : (
                    <span className="brutal-badge brutal-badge-pink">DEFEAT</span>
                  )}
                </td>
                <td className="py-2 px-3">
                  {!isWinner && !isDraw ? (
                    <span className="brutal-badge brutal-badge-green">WINNER</span>
                  ) : isDraw ? (
                    <span className="brutal-badge brutal-badge-blue">DRAW</span>
                  ) : (
                    <span className="brutal-badge brutal-badge-pink">DEFEAT</span>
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
            className="brutal-btn brutal-btn-white w-full sm:w-auto text-xs"
          >
            <Home className="w-3.5 h-3.5 mr-1" />
            RETURN TO LOBBY
          </button>
          <button
            onClick={onPlayAgain}
            className="brutal-btn brutal-btn-yellow w-full sm:w-auto text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            PLAY AGAIN
          </button>
        </div>
      </div>
    </div>
  );
};
