'use client';

import React, { useState } from 'react';
import {
  Zap,
  Swords,
  Users,
  KeyRound,
  ShieldCheck,
  Search,
  X,
  Play,
  RotateCw,
  Trophy,
  Activity,
  Flame,
} from 'lucide-react';
import { GameMode } from '@code-off/shared';
import { QueueStatusState } from '../lib/useBattleSocket';

interface LobbyViewProps {
  queueStatus: QueueStatusState;
  onJoinQueue: (mode: GameMode, isRanked: boolean) => void;
  onLeaveQueue: () => void;
  onCreatePrivateRoom: (mode: GameMode) => void;
  onJoinPrivateRoom: (roomCode: string, mode: GameMode) => void;
  privateRoomCode: string | null;
  onStartPractice: () => void;
  username: string;
  trophies: number;
  mmr: number;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  queueStatus,
  onJoinQueue,
  onLeaveQueue,
  onCreatePrivateRoom,
  onJoinPrivateRoom,
  privateRoomCode,
  onStartPractice,
  username,
  trophies,
  mmr,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>(GameMode.CLASSIC_DUEL);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [showPrivateModal, setShowPrivateModal] = useState<boolean>(false);

  const isQueued = queueStatus.status === 'QUEUED';

  const handleJoinPrivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCodeInput.trim()) {
      onJoinPrivateRoom(joinCodeInput.trim(), selectedMode);
      setShowPrivateModal(false);
    }
  };

  return (
    <div className="space-y-8 select-none">
      {/* 1. Hero Command Station */}
      <div className="border-2 border-black bg-white p-6 sm:p-8 brutal-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-black">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-2 py-0.5 uppercase">
              MISSION CONTROL // DISPATCH RADAR
            </span>
            <span className="brutal-badge brutal-badge-green">SERVER ARMED</span>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs font-bold text-stone-700">
            <span>OPERATOR:</span>
            <span className="brutal-highlight">{username}</span>
            <span>· 🏆 {trophies}</span>
            <span>· {mmr} MMR</span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-black leading-none">
              REAL-TIME 1V1 <span className="brutal-highlight">ALGORITHMIC DUEL</span> ARENA
            </h1>
            <p className="font-mono text-xs sm:text-sm text-stone-700 leading-relaxed max-w-2xl">
              Lock into head-to-head competitive programming matches. Features authoritative Judge0 test
              execution, Fog-of-War opponent telemetry, and the Brawl Stars trophy progression system.
            </p>
          </div>

          {/* Quick Practice Trigger Card */}
          <div className="bg-[#FAF7EE] border-2 border-black p-4 brutal-shadow-sm flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between text-xs font-mono font-black">
              <span>SOLO TEST RIG</span>
              <span className="brutal-badge brutal-badge-yellow">SANDBOX</span>
            </div>
            <p className="text-[11px] font-mono text-stone-700">
              Immediate simulated battle with an AI opponent bot. No queue delay.
            </p>
            <button
              onClick={onStartPractice}
              className="brutal-btn brutal-btn-yellow text-xs w-full"
            >
              <Zap className="w-4 h-4 fill-current mr-1" />
              LAUNCH PRACTICE ARENA
            </button>
          </div>
        </div>
      </div>

      {/* 2. Matchmaking Radar Overlay (when queued) */}
      {isQueued && (
        <div className="border-3 border-black bg-[#BAE6FD] p-6 sm:p-8 brutal-shadow animate-pulse">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-black">
            <div className="flex items-center gap-2">
              <Search className="w-5 h-5 text-black animate-spin" />
              <h2 className="text-lg font-black uppercase tracking-tight text-black font-mono">
                DISPATCH RADAR // SEARCHING OPPONENTS
              </h2>
            </div>
            <button
              onClick={onLeaveQueue}
              className="brutal-btn brutal-btn-pink text-xs"
            >
              <X className="w-3.5 h-3.5 mr-1" />
              CANCEL SEARCH
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border-2 border-black p-3 brutal-shadow-sm">
              <span className="text-[10px] font-mono font-black text-stone-500 uppercase block">
                CURRENT BAND
              </span>
              <span className="text-sm font-black font-mono text-black">
                {queueStatus.searchBracket || 'MMR ±50 (0-10s)'}
              </span>
            </div>

            <div className="bg-white border-2 border-black p-3 brutal-shadow-sm">
              <span className="text-[10px] font-mono font-black text-stone-500 uppercase block">
                TIME IN QUEUE
              </span>
              <span className="text-sm font-black font-mono text-black">
                {queueStatus.elapsedSec} seconds
              </span>
            </div>

            <div className="bg-white border-2 border-black p-3 brutal-shadow-sm">
              <span className="text-[10px] font-mono font-black text-stone-500 uppercase block">
                POOL DENSITY
              </span>
              <span className="text-sm font-black font-mono text-black">
                {queueStatus.queueSize} Combatant(s) Queued
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Game Mode Selectors */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black uppercase font-mono tracking-wider flex items-center gap-2 text-black">
            <Swords className="w-5 h-5 text-black" />
            SELECT COMBAT MODE
          </h2>
          <span className="text-xs font-mono font-bold text-stone-600">[3 MODES DISCOVERED]</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Ranked 1v1 Duel */}
          <div className="bg-white border-2 border-black p-5 brutal-shadow flex flex-col justify-between hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                <span className="text-[10px] font-mono font-black bg-[#DFFF4F] text-black px-2 py-0.5 uppercase border border-black">
                  COMPETITIVE
                </span>
                <span className="brutal-badge brutal-badge-green">RANKED</span>
              </div>
              <h3 className="font-black text-base uppercase tracking-tight text-black flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500 fill-amber-400" />
                Ranked 1v1 Duel
              </h3>
              <p className="text-xs text-stone-700 font-mono leading-relaxed">
                Stakes on the line. Win to gain +30 Trophies and increase MMR rating. Fog-of-war opponent telemetry
                active. 15 minute authoritative timer.
              </p>
            </div>

            <div className="pt-5 mt-4 border-t border-black/15">
              <button
                disabled={isQueued}
                onClick={() => onJoinQueue(GameMode.CLASSIC_DUEL, true)}
                className="brutal-btn brutal-btn-yellow w-full text-xs"
              >
                <Play className="w-3.5 h-3.5 fill-black mr-1" />
                ENTER RANKED QUEUE
              </button>
            </div>
          </div>

          {/* Card 2: Casual Unranked Duel */}
          <div className="bg-white border-2 border-black p-5 brutal-shadow flex flex-col justify-between hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                <span className="text-[10px] font-mono font-black bg-stone-100 text-black px-2 py-0.5 uppercase border border-black">
                  TRAINING
                </span>
                <span className="brutal-badge brutal-badge-blue">CASUAL</span>
              </div>
              <h3 className="font-black text-base uppercase tracking-tight text-black flex items-center gap-2">
                <Users className="w-4 h-4 text-black" />
                Casual Unranked
              </h3>
              <p className="text-xs text-stone-700 font-mono leading-relaxed">
                Practice against live players without risking Trophy counts or MMR drops. Great for warm-ups
                and trying unfamiliar programming languages.
              </p>
            </div>

            <div className="pt-5 mt-4 border-t border-black/15">
              <button
                disabled={isQueued}
                onClick={() => onJoinQueue(GameMode.CLASSIC_DUEL, false)}
                className="brutal-btn brutal-btn-white w-full text-xs"
              >
                <Play className="w-3.5 h-3.5 fill-black mr-1" />
                ENTER CASUAL QUEUE
              </button>
            </div>
          </div>

          {/* Card 3: Private Friendly Room */}
          <div className="bg-white border-2 border-black p-5 brutal-shadow flex flex-col justify-between hover:translate-x-[-1px] hover:translate-y-[-1px] transition-all">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                <span className="text-[10px] font-mono font-black bg-[#FFB7D5] text-black px-2 py-0.5 uppercase border border-black">
                  DIRECT PEER
                </span>
                <span className="brutal-badge brutal-badge-pink">FRIENDLY</span>
              </div>
              <h3 className="font-black text-base uppercase tracking-tight text-black flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-black" />
                Private Room
              </h3>
              <p className="text-xs text-stone-700 font-mono leading-relaxed">
                Challenge friends directly via 6-character room code. Create your own lobby or join an
                existing code.
              </p>
            </div>

            <div className="pt-5 mt-4 border-t border-black/15 flex flex-col gap-2">
              {privateRoomCode ? (
                <div className="bg-[#FAF7EE] border border-black p-2 text-center">
                  <span className="text-[10px] font-mono text-stone-600 uppercase block font-bold">
                    YOUR ROOM CODE:
                  </span>
                  <span className="font-mono text-base font-black tracking-widest text-black">
                    {privateRoomCode}
                  </span>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    disabled={isQueued}
                    onClick={() => onCreatePrivateRoom(GameMode.CLASSIC_DUEL)}
                    className="brutal-btn brutal-btn-yellow w-1/2 text-[11px]"
                  >
                    CREATE
                  </button>
                  <button
                    disabled={isQueued}
                    onClick={() => setShowPrivateModal(true)}
                    className="brutal-btn brutal-btn-white w-1/2 text-[11px]"
                  >
                    JOIN CODE
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Private Room Join Modal */}
      {showPrivateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-none flex items-center justify-center p-4">
          <div className="bg-[#FAF7EE] border-3 border-black p-6 brutal-shadow-lg max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b-2 border-black">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-black" />
                <span className="font-mono font-black text-sm uppercase">
                  ENTER PRIVATE ROOM CODE
                </span>
              </div>
              <button
                onClick={() => setShowPrivateModal(false)}
                className="p-1 hover:bg-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleJoinPrivateSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-mono font-bold text-stone-700 uppercase block mb-1">
                  6-CHARACTER CASSETTE CODE
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. ROOM42"
                  className="brutal-input w-full text-center text-lg tracking-widest uppercase font-mono font-black"
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPrivateModal(false)}
                  className="brutal-btn brutal-btn-white text-xs"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={!joinCodeInput.trim()}
                  className="brutal-btn brutal-btn-yellow text-xs disabled:opacity-50"
                >
                  CONNECT TO ROOM &rarr;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. High-Density Rules & Telemetry Matrix */}
      <div className="bg-[#FAF7EE] border-2 border-black p-6 brutal-shadow space-y-4">
        <div className="flex items-center justify-between pb-3 border-b-2 border-black">
          <div>
            <span className="text-[10px] font-mono font-black bg-black text-white px-1.5 py-0.5 uppercase">
              FIELD GUIDE REFERENCE // MATRIX 02
            </span>
            <h3 className="font-black text-sm uppercase font-mono tracking-wider mt-1 text-black">
              COMBAT RULES & ANTI-CHEAT ENFORCEMENT
            </h3>
          </div>
          <span className="brutal-badge brutal-badge-green">POLICY ENFORCED</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
          <div className="bg-white border-2 border-black p-3.5 brutal-shadow-sm space-y-1">
            <span className="text-[10px] font-black bg-[#BBF7D0] px-1 py-0.5 border border-black">
              RULE 01 // ATOMIC DRAW
            </span>
            <h4 className="font-black text-black pt-1">500ms Resolution Window</h4>
            <p className="text-[11px] text-stone-700 leading-relaxed">
              When Player A submits a 100% solution, a 500ms window begins. If Player B submits before it closes, match resolves as DRAW.
            </p>
          </div>

          <div className="bg-white border-2 border-black p-3.5 brutal-shadow-sm space-y-1">
            <span className="text-[10px] font-black bg-[#DFFF4F] px-1 py-0.5 border border-black">
              RULE 02 // ANTI-CHEAT
            </span>
            <h4 className="font-black text-black pt-1">Clipboard Isolation & Blur</h4>
            <p className="text-[11px] text-stone-700 leading-relaxed">
              External copy-pasting incurs penalty strikes. 3 strikes result in immediate forfeit. Window blur events are logged to telemetry.
            </p>
          </div>

          <div className="bg-white border-2 border-black p-3.5 brutal-shadow-sm space-y-1">
            <span className="text-[10px] font-black bg-[#FFB7D5] px-1 py-0.5 border border-black">
              RULE 03 // DISCONNECT
            </span>
            <h4 className="font-black text-black pt-1">60s Clock Never Pauses</h4>
            <p className="text-[11px] text-stone-700 leading-relaxed">
              Disconnected combatants have 60 seconds to reconnect with matching user token. Duel countdown clock never pauses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
