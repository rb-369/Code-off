'use client';

import React, { useState } from 'react';
import {
  Swords,
  Volume2,
  VolumeX,
  User,
  Check,
  Edit2,
  Radio,
  Trophy,
  Shield,
  Zap,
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
    if (t < 500) return { name: 'BRONZE', color: 'text-amber-600 bg-amber-500/10 border-amber-500/30' };
    if (t < 1000) return { name: 'SILVER', color: 'text-slate-300 bg-slate-400/10 border-slate-400/30' };
    if (t < 1500) return { name: 'GOLD', color: 'text-amber-400 bg-amber-400/10 border-amber-400/30' };
    if (t < 2000) return { name: 'DIAMOND', color: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/30' };
    if (t < 2500) return { name: 'MASTER', color: 'text-purple-400 bg-purple-400/10 border-purple-400/30' };
    return { name: 'LEGEND', color: 'text-rose-400 bg-rose-400/10 border-rose-400/30 glow-crimson' };
  };

  const tier = getTier(trophies);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#080A0F]/90 backdrop-blur-md border-b border-white/10 select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6">
          <div
            onClick={() => onViewChange('LOBBY')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 p-[1px] shadow-[0_0_15px_rgba(0,242,254,0.35)] transition-transform group-hover:scale-105">
              <div className="w-full h-full bg-[#0B0F19] rounded-lg flex items-center justify-center">
                <Swords className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-mono font-black text-lg tracking-wider text-white flex items-center gap-1.5 leading-none">
                CODE<span className="text-cyan-400">OFF</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono tracking-widest uppercase mt-0.5">
                ESPORTS ARENA
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-white/[0.03] p-1 rounded-lg border border-white/5">
            <button
              onClick={() => onViewChange('LOBBY')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                currentView === 'LOBBY'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_12px_rgba(0,242,254,0.15)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              LOBBY
            </button>
            <button
              onClick={() => onViewChange('ARENA')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                currentView === 'ARENA'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_12px_rgba(0,242,254,0.15)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              ARENA
            </button>
            <button
              onClick={() => onViewChange('TELEMETRY')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                currentView === 'TELEMETRY'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_12px_rgba(0,242,254,0.15)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              SYSTEM
            </button>
          </nav>
        </div>

        {/* User Card & Controls */}
        <div className="flex items-center gap-3">
          {/* Connection Status Pill */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border transition-colors ${
              connected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-emerald-400 shadow-[0_0_8px_#10B981]' : 'bg-rose-400 animate-ping'
              }`}
            />
            <span>{connected ? 'ONLINE' : 'RECONNECTING'}</span>
          </div>

          {/* Player Stats & Handle */}
          <div className="flex items-center gap-2 bg-[#0F141F] border border-white/10 rounded-lg p-1.5 pr-3 shadow-inner">
            {/* Rank Tier Badge */}
            <div
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-black border uppercase tracking-wider ${tier.color}`}
            >
              {tier.name}
            </div>

            {/* Editable Handle */}
            {isEditingName ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  className="bg-[#161C2A] text-white text-xs px-2 py-0.5 rounded border border-cyan-500/50 outline-none w-28 font-mono"
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="p-1 text-cyan-400 hover:text-white"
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
                className="flex items-center gap-1 text-xs font-bold text-slate-200 cursor-pointer hover:text-cyan-400 transition-colors"
                title="Click to change handle"
              >
                <span className="truncate max-w-[110px] font-mono">{username}</span>
                <Edit2 className="w-3 h-3 text-slate-500" />
              </div>
            )}

            {/* Trophy & MMR Count */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10 text-xs font-mono">
              <span className="flex items-center gap-1 text-amber-400 font-bold">
                <Trophy className="w-3.5 h-3.5" />
                {trophies}
              </span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">{mmr} MMR</span>
            </div>
          </div>

          {/* Sound FX Toggle */}
          <button
            onClick={handleToggleSound}
            title={isMuted ? 'Unmute Sound FX' : 'Mute Sound FX'}
            className={`p-2 rounded-lg border transition-all ${
              isMuted
                ? 'bg-white/5 border-white/10 text-slate-500 hover:text-slate-300'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 shadow-[0_0_10px_rgba(0,242,254,0.2)]'
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
