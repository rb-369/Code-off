'use client';

import React, { useState } from 'react';
import {
  Zap,
  Volume2,
  VolumeX,
  Trophy,
  ShieldAlert,
  User,
  Check,
  Edit2,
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

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#FAF7EE] border-b-2 border-black px-4 sm:px-8 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Black-box Monogram & Brand Title */}
        <div
          className="flex items-center gap-2.5 cursor-pointer select-none"
          onClick={() => onViewChange('LOBBY')}
        >
          <div className="w-8 h-8 bg-black text-[#DFFF4F] border-2 border-black flex items-center justify-center font-black text-sm brutal-shadow-sm">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-sm sm:text-base uppercase tracking-tight text-black leading-none">
                CODE OFF
              </span>
              <span className="brutal-badge brutal-badge-yellow !text-[9px] !py-0 !px-1">
                ARENA OS
              </span>
            </div>
            <span className="text-[9px] font-mono text-stone-600 uppercase tracking-widest font-bold">
              FIELD_GUIDE_OS // V1.0
            </span>
          </div>
        </div>

        {/* Center: Segmented Pill Navigation */}
        <div className="hidden md:flex items-center border-2 border-black p-0.5 bg-white brutal-shadow-sm">
          <button
            onClick={() => onViewChange('LOBBY')}
            className={`px-3 py-1 font-mono font-black text-xs uppercase border transition-all ${
              currentView === 'LOBBY'
                ? 'bg-[#DFFF4F] text-black border-black shadow-[1px_1px_0px_#000]'
                : 'bg-transparent text-black border-transparent hover:bg-stone-100'
            }`}
          >
            MISSION CONTROL
          </button>
          <button
            onClick={() => onViewChange('ARENA')}
            className={`px-3 py-1 font-mono font-black text-xs uppercase border transition-all ${
              currentView === 'ARENA'
                ? 'bg-[#DFFF4F] text-black border-black shadow-[1px_1px_0px_#000]'
                : 'bg-transparent text-black border-transparent hover:bg-stone-100'
            }`}
          >
            DUEL ARENA
          </button>
          <button
            onClick={() => onViewChange('TELEMETRY')}
            className={`px-3 py-1 font-mono font-black text-xs uppercase border transition-all ${
              currentView === 'TELEMETRY'
                ? 'bg-[#DFFF4F] text-black border-black shadow-[1px_1px_0px_#000]'
                : 'bg-transparent text-black border-transparent hover:bg-stone-100'
            }`}
          >
            TELEMETRY
          </button>
        </div>

        {/* Right: User Profile Badge, Status & Audio Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Audio Synthesizer Toggle */}
          <button
            onClick={toggleSound}
            title={muted ? 'Unmute Web Audio FX' : 'Mute Web Audio FX'}
            className={`brutal-btn !py-1 !px-2 brutal-shadow-sm text-xs ${
              muted ? 'bg-[#FFB7D5]' : 'bg-[#BBF7D0]'
            }`}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline text-[10px]">
              {muted ? 'MUTED' : 'AUDIO'}
            </span>
          </button>

          {/* User Profile Pill */}
          <div className="flex items-center border-2 border-black bg-white px-2.5 py-1 brutal-shadow-sm gap-2">
            {isEditingUser ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={tempUsername}
                  onChange={(e) => setTempUsername(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveUsername()}
                  className="w-24 text-[11px] font-mono font-bold bg-[#FAF7EE] border border-black px-1 outline-none"
                  autoFocus
                />
                <button
                  onClick={handleSaveUsername}
                  className="p-0.5 bg-[#BBF7D0] border border-black hover:bg-green-300"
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
                className="flex items-center gap-1 font-mono text-[11px] font-black hover:text-stone-600 uppercase"
                title="Click to rename"
              >
                <User className="w-3 h-3" />
                <span className="truncate max-w-[80px] sm:max-w-[120px]">
                  {username}
                </span>
                <Edit2 className="w-2.5 h-2.5 opacity-50" />
              </button>
            )}

            <div className="h-3 w-[1.5px] bg-black/20" />

            <div className="flex items-center gap-1 font-mono text-[11px] font-black">
              <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
              <span>{trophies.toLocaleString()}</span>
            </div>
          </div>

          {/* Connection Status Pill */}
          <div className="hidden sm:block">
            {connected ? (
              <span className="brutal-badge brutal-badge-green brutal-shadow-sm text-[10px]">
                ● ONLINE: 100%
              </span>
            ) : (
              <span className="brutal-badge brutal-badge-pink brutal-shadow-sm text-[10px]">
                ○ OFFLINE (STANDALONE)
              </span>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
