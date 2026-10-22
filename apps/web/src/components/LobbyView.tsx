'use client';

import React, { useState } from 'react';
import {
  Swords,
  Trophy,
  Users,
  Key,
  Shield,
  Zap,
  Play,
  RotateCcw,
  Sparkles,
  Award,
  ChevronRight,
  Flame,
  Radio,
  Clock,
  Compass,
} from 'lucide-react';
import { GameMode } from '@code-off/shared';
import { QueueStatusState } from '../lib/useBattleSocket';

interface LobbyViewProps {
  queueStatus: QueueStatusState;
  onJoinQueue: (mode: GameMode, isRanked: boolean) => void;
  onLeaveQueue: () => void;
  onCreatePrivateRoom: (mode: GameMode) => void;
  onJoinPrivateRoom: (code: string, mode: GameMode) => void;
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
  const [isRanked, setIsRanked] = useState<boolean>(true);
  const [roomInput, setRoomInput] = useState<string>('');

  const isQueued = queueStatus.status === 'QUEUED';

  // League computation
  const getLeagueInfo = (t: number) => {
    if (t < 500) return { name: 'Bronze League', min: 0, next: 500, color: 'from-amber-700 to-amber-900', badge: 'text-amber-500' };
    if (t < 1000) return { name: 'Silver League', min: 500, next: 1000, color: 'from-slate-400 to-slate-600', badge: 'text-slate-300' };
    if (t < 1500) return { name: 'Gold League', min: 1000, next: 1500, color: 'from-amber-400 to-amber-600', badge: 'text-amber-400' };
    if (t < 2000) return { name: 'Diamond League', min: 1500, next: 2000, color: 'from-cyan-400 to-blue-600', badge: 'text-cyan-400' };
    if (t < 2500) return { name: 'Master League', min: 2000, next: 2500, color: 'from-purple-400 to-indigo-600', badge: 'text-purple-400' };
    return { name: 'Legend Elite', min: 2500, next: 3000, color: 'from-rose-400 to-red-600', badge: 'text-rose-400' };
  };

  const currentLeague = getLeagueInfo(trophies);
  const progressToNext = Math.min(
    100,
    Math.max(0, Math.round(((trophies - currentLeague.min) / (currentLeague.next - currentLeague.min)) * 100))
  );

  return (
    <div className="space-y-8 select-none">
      {/* 1. Player Profile & Trophy Road Banner */}
      <div className="cyber-card p-6 sm:p-8 bg-gradient-to-r from-[#0F141F] via-[#121826] to-[#0F141F] relative overflow-hidden">
        {/* Background Ambient Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Player ID Card */}
          <div className="lg:col-span-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-800 p-[2px] shadow-[0_0_20px_rgba(0,242,254,0.3)]">
              <div className="w-full h-full bg-[#080A0F] rounded-xl flex items-center justify-center font-mono font-black text-2xl text-cyan-400">
                {username.substring(0, 2).toUpperCase()}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-mono font-black uppercase ${currentLeague.badge}`}>
                  {currentLeague.name}
                </span>
                <span className="cyber-badge cyber-badge-cyan !text-[9px]">ACTIVE</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white font-mono tracking-tight mt-0.5">
                {username}
              </h2>
              <div className="flex items-center gap-3 text-xs font-mono text-slate-400 mt-1">
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Trophy className="w-3.5 h-3.5" />
                  {trophies} Trophies
                </span>
                <span>•</span>
                <span className="text-cyan-400 font-bold">{mmr} MMR</span>
              </div>
            </div>
          </div>

          {/* Right: Trophy Road Progress to Next League */}
          <div className="lg:col-span-8 space-y-2 bg-black/40 p-4 rounded-xl border border-white/5 backdrop-blur-sm">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-300 font-bold flex items-center gap-1.5 font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                TROPHY ROAD TO NEXT TIER
              </span>
              <span className="font-mono text-xs font-bold text-slate-400">
                <strong className="text-white">{trophies}</strong> / {currentLeague.next} 🏆 ({progressToNext}%)
              </span>
            </div>

            {/* Glowing Neon Progress Bar */}
            <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden p-[2px] border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(0,242,254,0.5)]"
                style={{ width: `${progressToNext}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] font-mono text-slate-500">
              <span>{currentLeague.min} 🏆 ({currentLeague.name})</span>
              <span>Next Milestone: {currentLeague.next} 🏆</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Mode Selector & Enter Battle CTA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Mode Selection Cards (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-cyan-400" />
              SELECT COMBAT MODE
            </h3>
            <span className="text-xs font-mono text-slate-500">SERVER CLUSTER: LIVE</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Mode 1: Ranked 1v1 */}
            <div
              onClick={() => {
                setSelectedMode(GameMode.CLASSIC_DUEL);
                setIsRanked(true);
              }}
              className={`p-4 rounded-xl cursor-pointer transition-all border ${
                isRanked && selectedMode === GameMode.CLASSIC_DUEL
                  ? 'bg-gradient-to-br from-cyan-950/40 to-slate-900 border-cyan-400 shadow-[0_0_20px_rgba(0,242,254,0.2)]'
                  : 'cyber-card hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Trophy className="w-5 h-5" />
                </div>
                <span className="cyber-badge cyber-badge-cyan">RANKED</span>
              </div>
              <h4 className="font-bold text-base text-white mt-3 font-mono">1v1 Ranked Duel</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Compete for Elo MMR and League Trophies. Includes beginner loss protection and close-match mitigation.
              </p>
            </div>

            {/* Mode 2: Casual Clash */}
            <div
              onClick={() => {
                setSelectedMode(GameMode.CLASSIC_DUEL);
                setIsRanked(false);
              }}
              className={`p-4 rounded-xl cursor-pointer transition-all border ${
                !isRanked && selectedMode === GameMode.CLASSIC_DUEL
                  ? 'bg-gradient-to-br from-cyan-950/40 to-slate-900 border-cyan-400 shadow-[0_0_20px_rgba(0,242,254,0.2)]'
                  : 'cyber-card hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Zap className="w-5 h-5" />
                </div>
                <span className="cyber-badge cyber-badge-gold">CASUAL</span>
              </div>
              <h4 className="font-bold text-base text-white mt-3 font-mono">Casual Match</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Fast-paced unranked duel against a live peer. No trophy risk — perfect for warm-ups and experimenting.
              </p>
            </div>
          </div>

          {/* Mode 3: Private Scrim & Solo Practice */}
          <div className="cyber-card p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5 uppercase">
                <Key className="w-3.5 h-3.5 text-purple-400" />
                Private Custom Scrims
              </span>
              <button
                onClick={onStartPractice}
                className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
              >
                Launch Solo Practice Rig &rarr;
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <button
                onClick={() => onCreatePrivateRoom(selectedMode)}
                className="cyber-btn cyber-btn-glass w-full sm:w-auto text-xs px-4 py-2"
              >
                Create Room Code
              </button>

              <div className="flex items-center gap-1.5 w-full sm:flex-1">
                <input
                  type="text"
                  maxLength={6}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  placeholder="ENTER 6-CHAR CODE"
                  className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-slate-600 outline-none focus:border-cyan-400 w-full uppercase"
                />
                <button
                  onClick={() => roomInput && onJoinPrivateRoom(roomInput, selectedMode)}
                  disabled={!roomInput.trim()}
                  className="cyber-btn cyber-btn-cyan text-xs px-4 py-2 disabled:opacity-40"
                >
                  Join
                </button>
              </div>
            </div>

            {privateRoomCode && (
              <div className="p-2.5 rounded-lg bg-cyan-950/30 border border-cyan-500/30 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300">Share this code with your rival:</span>
                <span className="text-base font-black text-cyan-400 tracking-widest bg-black px-2.5 py-0.5 rounded border border-cyan-500/50">
                  {privateRoomCode}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Enter Battle CTA & Live Matchmaking Radar (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="cyber-card p-6 sm:p-8 text-center space-y-6 relative overflow-hidden">
            {isQueued ? (
              /* Queued Animated Radar Drawer */
              <div className="space-y-6 py-4">
                <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-cyan-500/20" />
                  <div className="absolute inset-4 rounded-full border border-cyan-500/30" />
                  <div className="absolute inset-8 rounded-full border border-cyan-500/40" />
                  <div className="absolute inset-0 rounded-full border-2 border-cyan-400 animate-radar-ring" />
                  <div className="w-14 h-14 rounded-full bg-cyan-500/20 border border-cyan-400 flex items-center justify-center shadow-[0_0_20px_rgba(0,242,254,0.5)]">
                    <Radio className="w-6 h-6 text-cyan-400 animate-pulse" />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="cyber-badge cyber-badge-cyan">SEARCHING FOR OPPONENT</span>
                  <h3 className="text-xl font-bold font-mono text-white mt-1">
                    MATCHMAKER ACTIVE
                  </h3>
                  <p className="text-xs font-mono text-cyan-400 font-bold">
                    {queueStatus.searchBracket || 'MMR ±50 (0-10s)'}
                  </p>
                  <p className="text-xs text-slate-400 font-mono">
                    Time in Queue: <strong className="text-white">{queueStatus.elapsedSec}s</strong>
                  </p>
                </div>

                <button
                  onClick={onLeaveQueue}
                  className="cyber-btn cyber-btn-crimson w-full text-xs py-3"
                >
                  CANCEL SEARCH
                </button>
              </div>
            ) : (
              /* Idle Ready State: Primary Enter CTA */
              <div className="space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 mx-auto flex items-center justify-center p-[2px] shadow-[0_0_25px_rgba(0,242,254,0.4)]">
                  <div className="w-full h-full bg-[#080A0F] rounded-2xl flex items-center justify-center">
                    <Swords className="w-8 h-8 text-cyan-400" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-2xl font-black text-white font-mono tracking-tight">
                    ARENA READY
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                    {isRanked
                      ? 'Step into a ranked 1v1 duel against an evenly matched opponent. Prove your algorithm speed and precision.'
                      : 'Step into an unranked casual duel to sharpen your skills.'}
                  </p>
                </div>

                <button
                  onClick={() => onJoinQueue(selectedMode, isRanked)}
                  className="cyber-btn cyber-btn-cyan w-full text-sm py-4 shadow-[0_0_25px_rgba(0,242,254,0.4)] tracking-wider font-mono font-black"
                >
                  <Play className="w-4 h-4 fill-current mr-2" />
                  FIND MATCH ({isRanked ? 'RANKED' : 'CASUAL'})
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Competitive 6-League Trophy Road Showcase */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" />
            COMPETITIVE LEAGUE TIERS
          </h3>
          <span className="text-xs font-mono text-slate-500">SEASON 1 LIVE</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { name: 'Bronze', range: '0 - 499 🏆', protection: 'Max -5 Loss', color: 'border-amber-700/40 bg-amber-950/20 text-amber-500' },
            { name: 'Silver', range: '500 - 999 🏆', protection: 'Base -12 Loss', color: 'border-slate-500/40 bg-slate-900/30 text-slate-300' },
            { name: 'Gold', range: '1000 - 1499 🏆', protection: 'Base -20 Loss', color: 'border-amber-400/40 bg-amber-950/30 text-amber-400' },
            { name: 'Diamond', range: '1500 - 1999 🏆', protection: 'Base -24 Loss', color: 'border-cyan-400/40 bg-cyan-950/30 text-cyan-400' },
            { name: 'Master', range: '2000 - 2499 🏆', protection: 'Base -26 Loss', color: 'border-purple-400/40 bg-purple-950/30 text-purple-400' },
            { name: 'Legend', range: '2500+ 🏆', protection: 'Elite Top 500', color: 'border-rose-400/40 bg-rose-950/30 text-rose-400' },
          ].map((lg, i) => (
            <div
              key={i}
              className={`p-3.5 rounded-xl border ${lg.color} space-y-1.5 backdrop-blur-sm transition-transform hover:scale-[1.02]`}
            >
              <div className="flex items-center justify-between text-xs font-mono font-bold">
                <span>{lg.name}</span>
                <span>Tier {i + 1}</span>
              </div>
              <div className="text-sm font-black font-mono text-white">{lg.range}</div>
              <div className="text-[10px] text-slate-400 font-mono">{lg.protection}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
