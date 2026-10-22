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
  ArrowRight,
  ChevronRight,
  Flame,
  Radio,
  Clock,
  Compass,
  Cpu,
} from 'lucide-react';
import { GameMode } from '@code-off/shared';
import { QueueStatusState } from '../lib/useBattleSocket';
import { CodeOffLogo } from './CodeOffLogo';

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
  const [isRanked, setIsRanked] = useState<boolean>(true);
  const [roomInput, setRoomInput] = useState<string>('');
  const [showPrivateInput, setShowPrivateInput] = useState<boolean>(false);

  const isQueued = queueStatus.status === 'QUEUED';

  // League computation
  const getLeagueInfo = (t: number) => {
    if (t < 500) return { name: 'Bronze', min: 0, next: 500, color: 'text-amber-500' };
    if (t < 1000) return { name: 'Silver', min: 500, next: 1000, color: 'text-slate-300' };
    if (t < 1500) return { name: 'Gold', min: 1000, next: 1500, color: 'text-amber-400' };
    if (t < 2000) return { name: 'Diamond', min: 1500, next: 2000, color: 'text-sky-400' };
    if (t < 2500) return { name: 'Master', min: 2000, next: 2500, color: 'text-indigo-400' };
    return { name: 'Legend', min: 2500, next: 3000, color: 'text-rose-400' };
  };

  const currentLeague = getLeagueInfo(trophies);
  const progressToNext = Math.min(
    100,
    Math.max(0, Math.round(((trophies - currentLeague.min) / (currentLeague.next - currentLeague.min)) * 100))
  );

  return (
    <div className="space-y-10 select-none pt-4">
      {/* 1. Main Action Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Primary Duel Dispatcher (7 cols) */}
        <div className="lg:col-span-7 premium-card p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <CodeOffLogo size="xs" />
              <span className="pill-badge pill-cyan">
                1v1 Competitive Arena
              </span>
              <span className="text-xs text-slate-500 hidden sm:inline">
                Authoritative 500ms Draw Window
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                Real-time algorithmic speed duels.
              </h1>
              <p className="text-sm text-slate-400 mt-2 max-w-lg leading-relaxed">
                Matched against live peers of equal rating. Solve problems, outpace your rival, and climb the seasonal league ladder.
              </p>
            </div>

            {/* Mode Selector Pill Strip */}
            <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
              <button
                onClick={() => setIsRanked(true)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  isRanked
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ranked Match
              </button>
              <button
                onClick={() => setIsRanked(false)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  !isRanked
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Casual (No Stakes)
              </button>
            </div>
          </div>

          {/* Action Row */}
          {isQueued ? (
            /* Active Matchmaking State */
            <div className="p-4 rounded-xl bg-sky-950/20 border border-sky-500/20 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-sky-400/30 border-t-sky-400 animate-spin flex items-center justify-center shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Searching for opponent...
                  </div>
                  <div className="text-[11px] text-sky-400 font-mono">
                    {queueStatus.searchBracket || 'MMR ±50'} · {queueStatus.elapsedSec}s elapsed
                  </div>
                </div>
              </div>

              <button
                onClick={onLeaveQueue}
                className="btn-secondary !text-xs !py-1.5 !px-4 text-rose-400 hover:text-rose-300 hover:border-rose-500/30"
              >
                Cancel Search
              </button>
            </div>
          ) : (
            /* Ready to Find Match */
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                onClick={() => onJoinQueue(GameMode.CLASSIC_DUEL, isRanked)}
                className="btn-primary group !py-3 !px-6 text-sm"
              >
                <span>Find Match ({isRanked ? 'Ranked' : 'Casual'})</span>
                <span className="w-6 h-6 rounded-full bg-black/10 flex items-center justify-center ml-2.5 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                onClick={onStartPractice}
                className="btn-secondary !py-3 !px-5 text-sm"
              >
                <Cpu className="w-4 h-4 mr-2 text-slate-400" />
                <span>Solo Practice Rig</span>
              </button>

              <button
                onClick={() => setShowPrivateInput(!showPrivateInput)}
                className="btn-secondary !py-3 !px-4 text-sm text-slate-400 hover:text-white"
                title="Create or join private room"
              >
                <Key className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Private Room Sub-Drawer */}
          {showPrivateInput && (
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Private Scrimmage with a Friend</span>
                <button
                  onClick={() => onCreatePrivateRoom(GameMode.CLASSIC_DUEL)}
                  className="text-sky-400 hover:underline font-medium"
                >
                  Generate Room Code
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  placeholder="ENTER 6-CHAR CODE"
                  className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-white placeholder-slate-600 outline-none focus:border-sky-400 w-full uppercase"
                />
                <button
                  onClick={() => roomInput && onJoinPrivateRoom(roomInput, GameMode.CLASSIC_DUEL)}
                  disabled={!roomInput.trim()}
                  className="btn-secondary !py-2 !px-4 text-xs disabled:opacity-40"
                >
                  Join
                </button>
              </div>

              {privateRoomCode && (
                <div className="text-xs text-slate-300 flex items-center justify-between pt-1">
                  <span>Share this code:</span>
                  <span className="font-mono font-bold text-sky-400 bg-black/60 px-2 py-0.5 rounded border border-sky-500/30">
                    {privateRoomCode}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Player Dossier & League Standing (5 cols) */}
        <div className="lg:col-span-5 premium-card p-6 sm:p-8 flex flex-col justify-between space-y-6 relative overflow-hidden">
          <CodeOffLogo
            size={130}
            withPlate={false}
            className="absolute -right-6 -bottom-6 opacity-[0.04] pointer-events-none"
          />
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <span className="text-xs font-medium text-slate-400">
                Player Profile
              </span>
              <span className="text-xs font-mono font-bold text-sky-400" suppressHydrationWarning>
                {mmr} Elo Rating
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center font-bold text-xl text-white" suppressHydrationWarning>
                {username.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight" suppressHydrationWarning>
                  {username}
                </h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`text-xs font-semibold ${currentLeague.color}`}>
                    {currentLeague.name} League
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-xs text-amber-400 flex items-center gap-1 font-semibold" suppressHydrationWarning>
                    <Trophy className="w-3 h-3" />
                    {trophies} 🏆
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Trophy Road Progress Track */}
          <div className="space-y-2 bg-white/[0.02] p-4 rounded-xl border border-white/[0.05]">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">
                Road to next league
              </span>
              <span className="text-slate-300 font-mono font-semibold" suppressHydrationWarning>
                {trophies} / {currentLeague.next} 🏆
              </span>
            </div>

            <div className="h-2 w-full bg-white/[0.06] rounded-full overflow-hidden p-[1px]">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${progressToNext}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] text-slate-500">
              <span>{currentLeague.name} ({currentLeague.min} 🏆)</span>
              <span>Next: {currentLeague.next} 🏆</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Clean League Tier Road */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300">
            Seasonal League System
          </h2>
          <span className="text-xs text-slate-500">
            Includes close-match loss mitigations
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { name: 'Bronze', range: '0 - 499 🏆', rule: 'Beginner loss protection (max -5)', active: trophies < 500 },
            { name: 'Silver', range: '500 - 999 🏆', rule: 'Base -12 loss', active: trophies >= 500 && trophies < 1000 },
            { name: 'Gold', range: '1000 - 1499 🏆', rule: 'Base -20 loss', active: trophies >= 1000 && trophies < 1500 },
            { name: 'Diamond', range: '1500 - 1999 🏆', rule: 'Base -24 loss', active: trophies >= 1500 && trophies < 2000 },
            { name: 'Master', range: '2000 - 2499 🏆', rule: 'Base -26 loss', active: trophies >= 2000 && trophies < 2500 },
            { name: 'Legend', range: '2500+ 🏆', rule: 'Top 500 leaderboard', active: trophies >= 2500 },
          ].map((lg, i) => (
            <div
              key={i}
              className={`p-3.5 rounded-xl border transition-all ${
                lg.active
                  ? 'bg-sky-500/[0.06] border-sky-500/30 shadow-sm'
                  : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.12]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-semibold ${lg.active ? 'text-sky-400' : 'text-slate-300'}`}>
                  {lg.name}
                </span>
                {lg.active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                )}
              </div>
              <div className="text-xs font-semibold text-white mt-1">{lg.range}</div>
              <div className="text-[10px] text-slate-500 mt-1 leading-tight">{lg.rule}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
