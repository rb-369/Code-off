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
  Bot,
  Copy,
  Check,
  Award,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Layers,
} from 'lucide-react';
import { GameMode } from '@code-off/shared';
import { QueueStatusState } from '../lib/useBattleSocket';
import { getRankTier } from './HeaderNav';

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
  const [selectedMode, setSelectedMode] = useState<'RANKED' | 'CASUAL' | 'PRIVATE'>('RANKED');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [showPrivateModal, setShowPrivateModal] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const isQueued = queueStatus.status === 'QUEUED';
  const rank = getRankTier(trophies);

  const handleCopyCode = () => {
    if (privateRoomCode) {
      navigator.clipboard.writeText(privateRoomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleStartMatch = () => {
    if (selectedMode === 'RANKED') {
      onJoinQueue(GameMode.CLASSIC_DUEL, true);
    } else if (selectedMode === 'CASUAL') {
      onJoinQueue(GameMode.CLASSIC_DUEL, false);
    } else if (selectedMode === 'PRIVATE') {
      setShowPrivateModal(true);
    }
  };

  const handleJoinPrivateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCodeInput.trim()) {
      onJoinPrivateRoom(joinCodeInput.trim().toUpperCase(), GameMode.CLASSIC_DUEL);
      setShowPrivateModal(false);
    }
  };

  // Rank Progress calculation towards next tier
  const tierFloor =
    rank.name === 'LEGEND' ? 2500 :
    rank.name === 'MASTER' ? 2000 :
    rank.name === 'DIAMOND' ? 1500 :
    rank.name === 'GOLD' ? 1000 :
    rank.name === 'SILVER' ? 500 : 0;
  const tierTarget = rank.target || 2500;
  const tierProgressPct = Math.min(
    100,
    Math.max(0, Math.round(((trophies - tierFloor) / (tierTarget - tierFloor)) * 100))
  );

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* 1. Player Combat Station Hero Card */}
      <div className="brutal-card p-5 sm:p-7 relative overflow-hidden bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Player Profile & Rank Status */}
          <div className="lg:col-span-5 space-y-4 pr-0 lg:pr-4 border-b lg:border-b-0 lg:border-r-2 border-black/15 pb-5 lg:pb-0">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-black text-[#DFFF4F] rounded-xl border-2 border-black flex items-center justify-center text-xl font-black brutal-shadow-sm shrink-0">
                {username.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-black font-mono">
                    {username}
                  </h2>
                  <span className={`text-[10px] font-mono font-black px-1.5 py-0.5 border rounded uppercase ${rank.color}`}>
                    {rank.name}
                  </span>
                </div>
                <p className="text-xs font-mono text-stone-500 font-bold">
                  MMR: {mmr.toFixed(1)} · Competitive Duelist
                </p>
              </div>
            </div>

            {/* Trophy Progress Road */}
            <div className="bg-[#FAF7EE] border-2 border-black rounded-lg p-3 brutal-shadow-sm space-y-2">
              <div className="flex justify-between items-center text-xs font-bold font-mono">
                <div className="flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <span className="font-black text-sm">{trophies.toLocaleString()} Trophies</span>
                </div>
                {rank.next && (
                  <span className="text-[11px] text-stone-600">
                    Next: <strong className="text-black">{rank.next}</strong> ({tierTarget})
                  </span>
                )}
              </div>
              <div className="brutal-progress h-3 bg-white">
                <div
                  className="brutal-progress-fill bg-[#DFFF4F]"
                  style={{ width: `${rank.next ? tierProgressPct : 100}%` }}
                />
              </div>
            </div>

            {/* Quick Practice Pill */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-stone-600 font-bold">Warm-up sparring:</span>
              <button
                onClick={onStartPractice}
                disabled={isQueued}
                className="brutal-btn brutal-btn-white !py-1 !px-2.5 text-xs rounded-md"
              >
                <Bot className="w-3.5 h-3.5 mr-1" />
                PLAY VS BOT (SOLO)
              </button>
            </div>
          </div>

          {/* Right: Main Combat Mode Select & Play Button */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-stone-600">
                SELECT BATTLE ARENA
              </span>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-black leading-none">
                HEAD-TO-HEAD <span className="brutal-highlight">ALGORITHMIC DUEL</span>
              </h1>
            </div>

            {/* Mode Segmented Selectors */}
            <div className="grid grid-cols-3 gap-2">
              {/* Ranked Button */}
              <button
                type="button"
                onClick={() => setSelectedMode('RANKED')}
                disabled={isQueued}
                className={`p-3 border-2 border-black rounded-lg text-left transition-all ${
                  selectedMode === 'RANKED'
                    ? 'bg-[#DFFF4F] brutal-shadow translate-x-[-1px] translate-y-[-1px]'
                    : 'bg-white hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Trophy className="w-4 h-4 text-black" />
                  <span className="text-[9px] font-mono font-black uppercase bg-black text-white px-1 rounded">
                    HOT
                  </span>
                </div>
                <div className="font-black text-xs uppercase text-black leading-tight">
                  RANKED DUEL
                </div>
                <div className="text-[10px] text-stone-700 font-medium mt-0.5">
                  Trophies & Elo at stake
                </div>
              </button>

              {/* Casual Button */}
              <button
                type="button"
                onClick={() => setSelectedMode('CASUAL')}
                disabled={isQueued}
                className={`p-3 border-2 border-black rounded-lg text-left transition-all ${
                  selectedMode === 'CASUAL'
                    ? 'bg-[#BAE6FD] brutal-shadow translate-x-[-1px] translate-y-[-1px]'
                    : 'bg-white hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Swords className="w-4 h-4 text-black" />
                  <span className="text-[9px] font-mono font-black uppercase bg-white border border-black text-black px-1 rounded">
                    CASUAL
                  </span>
                </div>
                <div className="font-black text-xs uppercase text-black leading-tight">
                  UNRANKED
                </div>
                <div className="text-[10px] text-stone-700 font-medium mt-0.5">
                  Zero trophy risk
                </div>
              </button>

              {/* Private Button */}
              <button
                type="button"
                onClick={() => setSelectedMode('PRIVATE')}
                disabled={isQueued}
                className={`p-3 border-2 border-black rounded-lg text-left transition-all ${
                  selectedMode === 'PRIVATE'
                    ? 'bg-[#FFB7D5] brutal-shadow translate-x-[-1px] translate-y-[-1px]'
                    : 'bg-white hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <KeyRound className="w-4 h-4 text-black" />
                  <span className="text-[9px] font-mono font-black uppercase bg-white border border-black text-black px-1 rounded">
                    FRIEND
                  </span>
                </div>
                <div className="font-black text-xs uppercase text-black leading-tight">
                  PRIVATE ROOM
                </div>
                <div className="text-[10px] text-stone-700 font-medium mt-0.5">
                  6-digit room code
                </div>
              </button>
            </div>

            {/* Big Launch Call-To-Action Button */}
            <div>
              {isQueued ? (
                <button
                  onClick={onLeaveQueue}
                  className="brutal-btn brutal-btn-pink w-full !py-3.5 text-sm sm:text-base tracking-wide rounded-lg"
                >
                  <X className="w-5 h-5 mr-1" />
                  CANCEL MATCHMAKING SEARCH
                </button>
              ) : selectedMode === 'PRIVATE' && privateRoomCode ? (
                <div className="bg-[#FAF7EE] border-2 border-black rounded-lg p-3.5 brutal-shadow-sm flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono text-stone-600 uppercase font-black block">
                      YOUR PRIVATE ROOM CODE:
                    </span>
                    <span className="text-xl font-mono font-black tracking-widest text-black">
                      {privateRoomCode}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="brutal-btn brutal-btn-yellow !py-1.5 !px-3 text-xs rounded-md"
                  >
                    {copiedCode ? <Check className="w-4 h-4 mr-1 text-green-700" /> : <Copy className="w-4 h-4 mr-1" />}
                    {copiedCode ? 'COPIED!' : 'COPY CODE'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleStartMatch}
                  className="brutal-btn brutal-btn-yellow w-full !py-4 text-base sm:text-lg tracking-wider rounded-lg brutal-shadow-lg flex items-center justify-center gap-2"
                >
                  <Play className="w-5 h-5 fill-black" />
                  <span>
                    {selectedMode === 'RANKED'
                      ? 'ENTER RANKED DUEL'
                      : selectedMode === 'CASUAL'
                      ? 'ENTER CASUAL ARENA'
                      : 'SETUP PRIVATE MATCH'}
                  </span>
                  <ArrowRight className="w-5 h-5 ml-1" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Dynamic Matchmaking Radar Card (Active when searching) */}
      {isQueued && (
        <div className="brutal-card p-6 bg-[#BAE6FD] border-3 border-black brutal-shadow-lg animate-in fade-in">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-black">
            <div className="flex items-center gap-3">
              <div className="relative w-8 h-8 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border-2 border-black animate-ping opacity-75" />
                <Search className="w-5 h-5 text-black" />
              </div>
              <div>
                <h3 className="text-base font-black uppercase text-black font-mono leading-none">
                  SEARCHING FOR COMPATIBLE OPPONENT...
                </h3>
                <p className="text-xs font-mono text-stone-800 mt-0.5">
                  Dynamic MMR expansion active · Live matchmaking pool
                </p>
              </div>
            </div>

            <button
              onClick={onLeaveQueue}
              className="brutal-btn brutal-btn-pink !py-1.5 !px-3 text-xs rounded-md"
            >
              <X className="w-4 h-4 mr-1" />
              CANCEL
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
            <div className="bg-white border-2 border-black p-3 rounded-md brutal-shadow-sm">
              <span className="text-[10px] text-stone-500 font-bold uppercase block">
                SEARCH BRACKET
              </span>
              <span className="text-sm font-black text-black">
                {queueStatus.searchBracket || 'MMR ±50 (0-10s)'}
              </span>
            </div>

            <div className="bg-white border-2 border-black p-3 rounded-md brutal-shadow-sm">
              <span className="text-[10px] text-stone-500 font-bold uppercase block">
                TIME ELAPSED
              </span>
              <span className="text-sm font-black text-black">
                {queueStatus.elapsedSec} seconds
              </span>
            </div>

            <div className="bg-white border-2 border-black p-3 rounded-md brutal-shadow-sm">
              <span className="text-[10px] text-stone-500 font-bold uppercase block">
                DUELING POOL
              </span>
              <span className="text-sm font-black text-black">
                {queueStatus.queueSize} Queued Player(s)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Three-Step How It Works Field Guide */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-black" />
          <h3 className="text-base font-black uppercase tracking-wider text-black">
            ARENA RULES & GAMEPLAY MANUAL
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="brutal-card p-4 space-y-2 bg-white">
            <div className="flex items-center justify-between pb-1.5 border-b border-black/15">
              <span className="text-[10px] font-mono font-black bg-[#BBF7D0] text-black px-1.5 py-0.5 rounded border border-black uppercase">
                STEP 01
              </span>
              <span className="text-xs font-mono font-bold text-stone-500">15-MIN DUEL</span>
            </div>
            <h4 className="font-bold text-sm text-black">Synchronized Match Release</h4>
            <p className="text-xs text-stone-700 leading-relaxed">
              Both combatants receive the identical DSA problem with an authoritative server clock.
              Supports Python 3, JavaScript, C++, and Java.
            </p>
          </div>

          <div className="brutal-card p-4 space-y-2 bg-white">
            <div className="flex items-center justify-between pb-1.5 border-b border-black/15">
              <span className="text-[10px] font-mono font-black bg-[#DFFF4F] text-black px-1.5 py-0.5 rounded border border-black uppercase">
                STEP 02
              </span>
              <span className="text-xs font-mono font-bold text-stone-500">TELEMETRY</span>
            </div>
            <h4 className="font-bold text-sm text-black">Fog-of-War Opponent HUD</h4>
            <p className="text-xs text-stone-700 leading-relaxed">
              Track opponent typing status and test case progress in real-time. Code remains confidential;
              anti-cheat guards prevent external pasting.
            </p>
          </div>

          <div className="brutal-card p-4 space-y-2 bg-white">
            <div className="flex items-center justify-between pb-1.5 border-b border-black/15">
              <span className="text-[10px] font-mono font-black bg-[#FFB7D5] text-black px-1.5 py-0.5 rounded border border-black uppercase">
                STEP 03
              </span>
              <span className="text-xs font-mono font-bold text-stone-500">500MS DRAW WINDOW</span>
            </div>
            <h4 className="font-bold text-sm text-black">Fair Authoritative Victory</h4>
            <p className="text-xs text-stone-700 leading-relaxed">
              First to pass 100% of hidden test cases wins. Submissions within 500ms of each other resolve
              as an official Draw with zero trophy deductions.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Trophy Road League Tiers Showcase */}
      <div className="brutal-card p-5 sm:p-6 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-black">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-black" />
            <h3 className="text-base font-black uppercase text-black font-mono">
              RANKED LADDER & TROPHY TIERS
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-stone-600">
            Current Tier: <strong className="text-black uppercase">{rank.name}</strong> ({trophies} 🏆)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
          {[
            { name: 'BRONZE', range: '0 - 499', win: '+32', loss: '0 to -5', note: 'Beginner Loss Protection' },
            { name: 'SILVER', range: '500 - 999', win: '+30', loss: '-12', note: '50% Near-Miss Reduction' },
            { name: 'GOLD', range: '1000 - 1499', win: '+28', loss: '-20', note: 'Standard Competitive' },
            { name: 'DIAMOND', range: '1500 - 1999', win: '+25', loss: '-24', note: 'High Skill Bracket' },
            { name: 'MASTER', range: '2000 - 2499', win: '+22', loss: '-26', note: 'Win Streaks Rewarded' },
            { name: 'LEGEND', range: '2500+', win: '+18', loss: '-28', note: 'Global Elite Ladder' },
          ].map((tier) => {
            const isCurrent = rank.name === tier.name;
            return (
              <div
                key={tier.name}
                className={`p-3 border-2 border-black rounded-lg transition-all ${
                  isCurrent
                    ? 'bg-[#DFFF4F] brutal-shadow translate-x-[-1px] translate-y-[-1px]'
                    : 'bg-[#FAF7EE] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-black uppercase">
                  <span>{tier.name}</span>
                  {isCurrent && <span className="bg-black text-[#DFFF4F] px-1 rounded">YOU</span>}
                </div>
                <div className="text-sm font-black mt-1 text-black">{tier.range}</div>
                <div className="text-[10px] font-bold text-stone-600 mt-1 flex justify-between">
                  <span className="text-green-700">{tier.win}</span>
                  <span className="text-red-700">{tier.loss}</span>
                </div>
                <div className="text-[9px] text-stone-500 font-medium mt-1 leading-tight">
                  {tier.note}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Private Room Modal */}
      {showPrivateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FAF7EE] border-3 border-black p-6 rounded-xl brutal-shadow-lg max-w-md w-full space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b-2 border-black">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-black" />
                <h3 className="font-mono font-black text-sm uppercase">
                  PRIVATE CUSTOM DUEL
                </h3>
              </div>
              <button
                onClick={() => setShowPrivateModal(false)}
                className="p-1 rounded hover:bg-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-700">
              Create a custom match with a 6-digit code or enter a code from a friend.
            </p>

            {/* Option A: Create Room */}
            <div className="space-y-2 p-3 bg-white border-2 border-black rounded-lg">
              <span className="text-xs font-bold block text-black">HOST A NEW MATCH</span>
              <button
                onClick={() => {
                  onCreatePrivateRoom(GameMode.CLASSIC_DUEL);
                  setShowPrivateModal(false);
                }}
                className="brutal-btn brutal-btn-yellow w-full text-xs rounded-md"
              >
                GENERATE 6-CHARACTER ROOM CODE
              </button>
            </div>

            <div className="text-center text-xs font-bold text-stone-400 font-mono">— OR —</div>

            {/* Option B: Join Existing Code */}
            <form onSubmit={handleJoinPrivateSubmit} className="space-y-3 p-3 bg-white border-2 border-black rounded-lg">
              <span className="text-xs font-bold block text-black">ENTER FRIEND&apos;S CODE</span>
              <input
                type="text"
                maxLength={6}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="E.G. A8X9K2"
                className="brutal-input w-full text-center tracking-widest text-lg font-black uppercase"
                autoFocus
              />
              <button
                type="submit"
                disabled={!joinCodeInput.trim()}
                className="brutal-btn brutal-btn-white w-full text-xs rounded-md disabled:opacity-50"
              >
                JOIN PRIVATE ARENA
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
