'use client';

import React, { useState } from 'react';
import {
  Code2,
  Volume2,
  VolumeX,
  User,
  Check,
  Edit2,
  Trophy,
  Swords,
  Layers,
  Activity,
} from 'lucide-react';
import { soundManager } from '../lib/soundManager';

interface HeaderNavProps {
  currentView: 'LOBBY' | 'ARENA' | 'TELEMETRY';
  onViewChange: (view: 'LOBBY' | 'ARENA' | 'TELEMETRY') => void;
  connected: boolean;
  username: string;
  trophies: number;
  mmr: number;
  onUpdateUsername: (name: string) => void;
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
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [nameInput, setNameInput] = useState<string>(username);
  const [isMuted, setIsMuted] = useState<boolean>(soundManager.isMuted());

  const handleToggleSound = () => {
    const muted = soundManager.toggleMuted();
    setIsMuted(muted);
  };

  const handleSaveName = () => {
    if (nameInput.trim()) {
      onUpdateUsername(nameInput.trim());
      setIsEditingName(false);
    }
  };

  // Determine League Tier
  const getTier = (t: number) => {
    if (t < 500) return { name: 'Bronze', color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
    if (t < 1000) return { name: 'Silver', color: 'text-slate-300 bg-slate-400/10 border-slate-400/20' };
    if (t < 1500) return { name: 'Gold', color: 'text-amber-400 bg-amber-400/10 border-amber-400/20' };
    if (t < 2000) return { name: 'Diamond', color: 'text-sky-400 bg-sky-400/10 border-sky-400/20' };
    if (t < 2500) return { name: 'Master', color: 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20' };
    return { name: 'Legend', color: 'text-rose-400 bg-rose-400/10 border-rose-400/20' };
  };

  const tier = getTier(trophies);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 px-4 sm:px-6 pt-3 select-none">
      <div className="max-w-5xl mx-auto h-13 px-4 rounded-full bg-[#0C0F17]/90 backdrop-blur-xl border border-white/[0.08] shadow-2xl flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6">
          <div
            onClick={() => onViewChange('LOBBY')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400 transition-colors group-hover:border-sky-400">
              <Swords className="w-4 h-4" />
            </div>
            <span className="font-semibold text-sm tracking-tight text-white flex items-center gap-1">
              CodeOff
            </span>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden sm:flex items-center gap-1">
            <button
              onClick={() => onViewChange('LOBBY')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                currentView === 'LOBBY'
                  ? 'bg-white/10 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Lobby
            </button>
            <button
              onClick={() => onViewChange('ARENA')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                currentView === 'ARENA'
                  ? 'bg-white/10 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Arena
            </button>
            <button
              onClick={() => onViewChange('TELEMETRY')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                currentView === 'TELEMETRY'
                  ? 'bg-white/10 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Specs
            </button>
          </nav>
        </div>

        {/* User Card & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Connection Status Indicator */}
          <div
            title={connected ? 'Connected to live battle cluster' : 'Reconnecting to server...'}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium text-slate-400"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                connected ? 'bg-emerald-400' : 'bg-rose-400 animate-ping'
              }`}
            />
            <span className="hidden md:inline text-[11px]">
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>

          {/* Player Stats & Handle */}
          <div className="flex items-center gap-2 bg-white/[0.03] border border-white/[0.06] rounded-full py-1 px-3">
            {/* Rank Tier Badge */}
            <span
              className={`px-2 py-0.2 rounded-full text-[10px] font-semibold border ${tier.color}`}
            >
              {tier.name}
            </span>

            {/* Editable Handle */}
            {isEditingName ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  className="bg-black/50 text-white text-xs px-2 py-0.5 rounded border border-sky-500/50 outline-none w-24 font-medium"
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="p-0.5 text-sky-400 hover:text-white"
                  title="Save handle"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => {
                  setNameInput(username);
                  setIsEditingName(true);
                }}
                className="flex items-center gap-1 text-xs font-medium text-slate-200 cursor-pointer hover:text-sky-400 transition-colors"
                title="Click to change handle"
              >
                <span className="truncate max-w-[100px]">{username}</span>
                <Edit2 className="w-3 h-3 text-slate-500" />
              </div>
            )}

            {/* Trophy Count */}
            <div className="flex items-center gap-1 pl-2 border-l border-white/[0.08] text-xs font-semibold text-amber-400">
              <Trophy className="w-3 h-3" />
              <span>{trophies}</span>
            </div>
          </div>

          {/* Sound FX Toggle */}
          <button
            onClick={handleToggleSound}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
