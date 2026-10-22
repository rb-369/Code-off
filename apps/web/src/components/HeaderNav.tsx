'use client';

import React, { useState } from 'react';
import {
  Zap,
  Volume2,
  VolumeX,
  Trophy,
  User,
  Check,
  Edit2,
  Swords,
  Layers,
  Award,
} from 'lucide-react';
import { soundManager } from '../lib/soundManager';

interface HeaderNavProps {
  currentView: 'LOBBY' | 'ARENA' | 'TELEMETRY';
  onViewChange: (view: 'LOBBY' | 'ARENA' | 'TELEMETRY') => void;
  connected: boolean;
  username: string;
  trophies: number;
  mmr: number;
  onUpdateUsername: (newUsername: string) => void;
}

export function getRankTier(trophies: number) {
  if (trophies >= 2500) return { name: 'LEGEND', color: 'bg-[#DFFF4F] text-black border-black', next: null, target: 2500 };
  if (trophies >= 2000) return { name: 'MASTER', color: 'bg-[#FFB7D5] text-black border-black', next: 'LEGEND', target: 2500 };
  if (trophies >= 1500) return { name: 'DIAMOND', color: 'bg-[#BAE6FD] text-black border-black', next: 'MASTER', target: 2000 };
  if (trophies >= 1000) return { name: 'GOLD', color: 'bg-amber-300 text-black border-black', next: 'DIAMOND', target: 1500 };
  if (trophies >= 500) return { name: 'SILVER', color: 'bg-stone-200 text-black border-black', next: 'GOLD', target: 1000 };
  return { name: 'BRONZE', color: 'bg-amber-100 text-amber-900 border-black', next: 'SILVER', target: 500 };
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  currentView,
  onViewChange,
  connected,
  username,
  trophies,
  mmr,
  onUpdateUsername,
}) => {
  const [muted, setMuted] = useState<boolean>(() => soundManager.isMuted());
  const [isEditingUser, setIsEditingUser] = useState<boolean>(false);
  const [tempUsername, setTempUsername] = useState<string>(username);

  const toggleSound = () => {
    const isNowMuted = soundManager.toggleMuted();
    setMuted(isNowMuted);
  };

  const handleSaveUsername = () => {
    if (tempUsername.trim()) {
      onUpdateUsername(tempUsername.trim());
    }
    setIsEditingUser(false);
  };

  const rank = getRankTier(trophies);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#FAF7EE] border-b-2 border-black px-3 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Black-box Monogram & Brand Title */}
        <div
          className="flex items-center gap-2.5 cursor-pointer select-none group"
          onClick={() => onViewChange('LOBBY')}
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 bg-black text-[#DFFF4F] border-2 border-black rounded-lg flex items-center justify-center font-black text-sm brutal-shadow-sm group-hover:translate-x-[-1px] group-hover:translate-y-[-1px] transition-transform">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-base sm:text-lg tracking-tight text-black leading-none uppercase">
                CODE OFF
              </span>
              <span className="brutal-badge brutal-badge-yellow !text-[8.5px] !py-0 !px-1">
                1V1 ARENA
              </span>
            </div>
            <span className="text-[10px] font-mono text-stone-600 uppercase tracking-widest font-bold">
              COMPETITIVE ARENA OS
            </span>
          </div>
        </div>

        {/* Center: Segmented Navigation Tabs */}
        <div className="hidden md:flex items-center border-2 border-black p-1 bg-white rounded-lg brutal-shadow-sm gap-1">
          <button
            onClick={() => onViewChange('LOBBY')}
            className={`px-3 py-1 font-bold text-xs uppercase rounded transition-all flex items-center gap-1.5 ${
              currentView === 'LOBBY'
                ? 'bg-[#DFFF4F] text-black border border-black shadow-[1px_1px_0px_#000]'
                : 'text-stone-700 hover:bg-stone-100 border border-transparent'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>BATTLE LOBBY</span>
          </button>

          <button
            onClick={() => onViewChange('ARENA')}
            className={`px-3 py-1 font-bold text-xs uppercase rounded transition-all flex items-center gap-1.5 ${
              currentView === 'ARENA'
                ? 'bg-[#DFFF4F] text-black border border-black shadow-[1px_1px_0px_#000]'
                : 'text-stone-700 hover:bg-stone-100 border border-transparent'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>DUEL ARENA</span>
          </button>

          <button
            onClick={() => onViewChange('TELEMETRY')}
            className={`px-3 py-1 font-bold text-xs uppercase rounded transition-all flex items-center gap-1.5 ${
              currentView === 'TELEMETRY'
                ? 'bg-[#DFFF4F] text-black border border-black shadow-[1px_1px_0px_#000]'
                : 'text-stone-700 hover:bg-stone-100 border border-transparent'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>TROPHY ROAD & SPECS</span>
          </button>
        </div>

        {/* Right: User Profile Card & Controls */}
        <div className="flex items-center gap-2">
          {/* Audio Synthesizer Toggle */}
          <button
            onClick={toggleSound}
            title={muted ? 'Unmute Web Audio SFX' : 'Mute Web Audio SFX'}
            className={`brutal-btn !py-1 !px-2 brutal-shadow-sm text-xs rounded-md ${
              muted ? 'bg-[#FFB7D5]' : 'bg-[#BBF7D0]'
            }`}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden xl:inline text-[10px] font-mono">
              {muted ? 'MUTED' : 'AUDIO ON'}
            </span>
          </button>

          {/* User Profile Pill with Rank Tier */}
          <div className="flex items-center border-2 border-black bg-white px-2.5 py-1 rounded-lg brutal-shadow-sm gap-2">
            {isEditingUser ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={tempUsername}
                  onChange={(e) => setTempUsername(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveUsername()}
                  className="w-24 text-[11px] font-mono font-bold bg-[#FAF7EE] border border-black rounded px-1 outline-none"
                  autoFocus
                />
                <button
                  onClick={handleSaveUsername}
                  className="p-1 bg-[#BBF7D0] border border-black rounded hover:bg-green-300"
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setTempUsername(username);
                  setIsEditingUser(true);
                }}
                className="flex items-center gap-1.5 text-xs font-bold hover:text-stone-600 transition-colors"
                title="Click to change your battle handle"
              >
                <div className="w-5 h-5 rounded-full bg-black text-[#DFFF4F] flex items-center justify-center text-[10px] font-black">
                  {username.charAt(0).toUpperCase()}
                </div>
                <span className="truncate max-w-[85px] sm:max-w-[120px] font-mono font-black">
                  {username}
                </span>
                <Edit2 className="w-2.5 h-2.5 opacity-50" />
              </button>
            )}

            <div className="h-3.5 w-[1.5px] bg-black/20" />

            {/* Trophy Count & Rank */}
            <div className="flex items-center gap-1.5">
              <span className={`text-[9px] font-mono font-black px-1.5 py-0.5 border rounded uppercase ${rank.color}`}>
                {rank.name}
              </span>
              <div className="flex items-center gap-1 font-mono text-xs font-black text-black">
                <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>{trophies.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Connection Status Indicator */}
          <div className="hidden sm:flex items-center">
            {connected ? (
              <span className="brutal-badge brutal-badge-green brutal-shadow-sm text-[10px] !py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse inline-block" />
                ONLINE
              </span>
            ) : (
              <span className="brutal-badge brutal-badge-pink brutal-shadow-sm text-[10px] !py-1">
                OFFLINE
              </span>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
