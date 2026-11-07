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
  Flame,
  Radio,
  Clock,
  Compass,
  Cpu,
  Target,
  Copy,
  Check,
  Info,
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
  const [selectedTierIndex, setSelectedTierIndex] = useState<number>(2); // Default to Gold
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const isQueued = queueStatus.status === 'QUEUED';

  // League computation
  const getLeagueInfo = (t: number) => {
    if (t < 500) return { name: 'Bronze', tierName: 'Novice Circuit', min: 0, next: 500, color: 'text-trophy', icon: Shield, badgeClass: 'badge-gold' };
    if (t < 1000) return { name: 'Silver', tierName: 'Challenger Circuit', min: 500, next: 1000, color: 'text-ink-2', icon: Swords, badgeClass: 'badge-neutral' };
    if (t < 1500) return { name: 'Gold', tierName: 'Gladiator Circuit', min: 1000, next: 1500, color: 'text-trophy', icon: Trophy, badgeClass: 'badge-gold' };
    if (t < 2000) return { name: 'Diamond', tierName: 'Elite Circuit', min: 1500, next: 2000, color: 'text-accent2', icon: Sparkles, badgeClass: 'badge-sky' };
    if (t < 2500) return { name: 'Master', tierName: 'Champion Circuit', min: 2000, next: 2500, color: 'text-accent', icon: Award, badgeClass: 'badge-orange' };
    return { name: 'Legend', tierName: 'Grandmaster Pinnacle', min: 2500, next: 3000, color: 'text-accent', icon: Flame, badgeClass: 'badge-orange' };
  };

  const currentLeague = getLeagueInfo(trophies);
  const LeagueIcon = currentLeague.icon;
  const progressToNext = Math.min(
    100,
    Math.max(0, Math.round(((trophies - currentLeague.min) / (currentLeague.next - currentLeague.min)) * 100))
  );

  const tierRoad = [
    {
      name: 'Bronze',
      range: '0–499',
      rule: 'Beginner shield: max -5 loss',
      award: 'Bronze combatant avatar border and novice badge',
      active: trophies < 500,
      icon: Shield,
      color: 'text-trophy',
    },
    {
      name: 'Silver',
      range: '500–999',
      rule: 'Challenger base: -12 loss',
      award: 'Silver sword emblem and dual-pane editor font tuning',
      active: trophies >= 500 && trophies < 1000,
      icon: Swords,
      color: 'text-ink-2',
    },
    {
      name: 'Gold',
      range: '1000–1499',
      rule: 'Gladiator base: -20 loss',
      award: 'Golden gladiator frame and authoritative draw immunity',
      active: trophies >= 1000 && trophies < 1500,
      icon: Trophy,
      color: 'text-trophy',
    },
    {
      name: 'Diamond',
      range: '1500–1999',
      rule: 'Elite tier: -24 loss',
      award: 'Electric prism telemetry trail and instant test runner',
      active: trophies >= 1500 && trophies < 2000,
      icon: Sparkles,
      color: 'text-accent2',
    },
    {
      name: 'Master',
      range: '2000–2499',
      rule: 'Champion tier: -26 loss',
      award: 'Crown callsign badge and tournament scrim privileges',
      active: trophies >= 2000 && trophies < 2500,
      icon: Award,
      color: 'text-accent',
    },
    {
      name: 'Legend',
      range: '2500+',
      rule: 'Grandmaster leaderboard',
      award: 'Grandmaster hall of fame listing and custom arena theme',
      active: trophies >= 2500,
      icon: Flame,
      color: 'text-accent',
    },
  ];

  const selectedTier = tierRoad[selectedTierIndex] || tierRoad[2];
  const SelectedTierIcon = selectedTier.icon;

  const handleCopyRoomCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-8 select-none pt-2">
      {/* 1. Main Action Hub: Game Mode Dispatcher + Combatant Dossier */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Tactical Game Dispatcher (7 cols) */}
        <div className="lg:col-span-7 premium-card p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            {/* Header telemetry tag */}
            <div className="flex items-center gap-2.5">
              <CodeOffLogo size="xs" />
              <span className="pill-badge badge-orange font-bold">
                <Zap className="w-3.5 h-3.5" />
                <span>1v1 Speed duel arena</span>
              </span>
              <span className="text-xs text-ink-muted hidden sm:inline font-mono">
                Authoritative 500ms draw window
              </span>
            </div>

            {/* Headline and pitch */}
            <div>
              <h1 className="hud-display text-2xl sm:text-4xl text-ink font-bold leading-tight">
                Speed chess meets code.
              </h1>
              <p className="text-xs sm:text-sm text-ink-muted mt-2 max-w-lg leading-relaxed font-normal">
                Matched against live opponents of equal rating. Outsolve your rival under fog-of-war telemetry and claim seasonal trophies.
              </p>
            </div>

            {/* Interactive Game Mode Selection Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {/* Mode 1: Ranked 1v1 */}
              <div
                onClick={() => setIsRanked(true)}
                className={`p-4 rounded-[14px] border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                  isRanked
                    ? 'bg-accent-soft border-accent shadow-sm'
                    : 'bg-paper-2 border-rule hover:border-rule-2 hover:bg-paper-3'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Trophy className="w-4 h-4 text-trophy" />
                    <span className="text-xs text-ink font-bold font-mono bg-paper-2 px-2 py-0.5 rounded-pill border border-rule">+32 / -20</span>
                  </div>
                  <div className="text-sm font-bold text-ink mt-2.5">Ranked 1v1</div>
                  <div className="text-xs text-ink-muted mt-1 leading-normal font-normal">
                    Competitive ladder match with trophy stakes
                  </div>
                </div>
                <div className="text-xs text-ink-2 font-mono mt-3 pt-2 border-t border-rule/60">
                  15:00 clock
                </div>
              </div>

              {/* Mode 2: Casual Blitz */}
              <div
                onClick={() => setIsRanked(false)}
                className={`p-4 rounded-[14px] border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                  !isRanked
                    ? 'bg-accent-soft border-accent shadow-sm'
                    : 'bg-paper-2 border-rule hover:border-rule-2 hover:bg-paper-3'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Target className="w-4 h-4 text-accent2" />
                    <span className="text-xs text-accent2 font-bold font-mono bg-paper-2 px-2 py-0.5 rounded-pill border border-rule">Zero risk</span>
                  </div>
                  <div className="text-sm font-bold text-ink mt-2.5">Casual blitz</div>
                  <div className="text-xs text-ink-muted mt-1 leading-normal font-normal">
                    Live duel without rating loss for warmup
                  </div>
                </div>
                <div className="text-xs text-ink-2 font-mono mt-3 pt-2 border-t border-rule/60">
                  Instant pair
                </div>
              </div>

              {/* Mode 3: Solo Sandbox Rig */}
              <div
                onClick={onStartPractice}
                className="p-4 rounded-[14px] border text-left transition-colors flex flex-col justify-between cursor-pointer bg-paper-2 border-rule hover:border-rule-2 hover:bg-paper-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Cpu className="w-4 h-4 text-ink-muted" />
                    <span className="text-xs text-ink-muted font-bold font-mono bg-paper-2 px-2 py-0.5 rounded-pill border border-rule">Offline</span>
                  </div>
                  <div className="text-sm font-bold text-ink mt-2.5">Solo sandbox</div>
                  <div className="text-xs text-ink-muted mt-1 leading-normal font-normal">
                    Isolated rig with automated test runner
                  </div>
                </div>
                <div className="text-xs text-ink-2 font-mono mt-3 pt-2 border-t border-rule/60">
                  Practice mode
                </div>
              </div>
            </div>
          </div>

          {/* Action Row & Live Matchmaking State */}
          {isQueued ? (
            /* Active Matchmaking State */
            <div className="p-5 rounded-[16px] bg-paper-3 border border-accent2 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full border-2 border-accent2/30 border-t-accent2 animate-spin flex items-center justify-center shrink-0 bg-paper-2">
                    <Swords className="w-4 h-4 text-accent2" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-ink flex items-center gap-2">
                      <span className="text-accent2 text-sm font-bold">Searching for combatant</span>
                    </div>
                    <div className="text-xs text-accent2 font-mono mt-0.5">
                      <span>{queueStatus.searchBracket || 'MMR window 50'}</span>
                      <span className="mx-2 text-ink-muted">/</span>
                      <span className="telemetry-num">{queueStatus.elapsedSec}</span>s elapsed
                    </div>
                  </div>
                </div>

                <button
                  onClick={onLeaveQueue}
                  className="btn-secondary !text-xs !py-2 !px-4 text-accent2 hover:text-accent2 border-accent2/40"
                >
                  Cancel matchmaking
                </button>
              </div>

              <div className="text-xs text-ink-muted flex items-center justify-between pt-2 border-t border-rule">
                <span>Cluster: North America East</span>
                <span>Draw window: 500ms authoritative</span>
              </div>
            </div>
          ) : (
            /* Ready to Find Match */
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  onClick={() => onJoinQueue(GameMode.CLASSIC_DUEL, isRanked)}
                  className="btn-primary group !py-3.5 !px-6 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 flex-1"
                >
                  <Swords className="w-4 h-4" />
                  <span>Find match ({isRanked ? 'Ranked' : 'Casual'})</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover:translate-x-0.5" />
                </button>

                <button
                  onClick={onStartPractice}
                  className="btn-secondary !py-3.5 !px-5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
                >
                  <Cpu className="w-4 h-4 text-ink-muted" />
                  <span>Solo rig</span>
                </button>

                <button
                  onClick={() => setShowPrivateInput(!showPrivateInput)}
                  className="btn-secondary !py-3.5 !px-5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
                  title="Create or join private room"
                >
                  <Key className="w-4 h-4 text-accent2" />
                  <span>Private duel</span>
                </button>
              </div>

              {/* Private Duel Sub-Drawer */}
              {showPrivateInput && (
                <div className="p-4 rounded-[14px] bg-paper-3 border border-rule space-y-3 shadow-sm">
                  <div className="flex items-center justify-between text-xs text-ink-muted font-bold">
                    <span>Direct scrimmage with room code</span>
                    <button
                      onClick={() => onCreatePrivateRoom(GameMode.CLASSIC_DUEL)}
                      className="text-accent2 hover:underline font-bold"
                    >
                      Generate new code
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={roomInput}
                      onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                      placeholder="Enter 6-char room code"
                      className="bg-paper-2 border border-rule rounded-pill px-4 py-2 text-xs font-mono text-ink placeholder-ink-muted outline-none focus:border-accent2 w-full shadow-inner"
                    />
                    <button
                      onClick={() => roomInput && onJoinPrivateRoom(roomInput, GameMode.CLASSIC_DUEL)}
                      disabled={!roomInput.trim()}
                      className="btn-primary !py-2 !px-5 text-xs disabled:opacity-40"
                    >
                      Join arena
                    </button>
                  </div>

                  {privateRoomCode && (
                    <div className="text-xs text-ink-2 flex items-center justify-between pt-1">
                      <span>Share code with rival:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-ink bg-paper-2 px-3 py-1 rounded-pill border border-rule text-sm shadow-sm">
                          {privateRoomCode}
                        </span>
                        <button
                          onClick={() => handleCopyRoomCode(privateRoomCode)}
                          className="p-1.5 rounded-pill bg-paper-2 border border-rule hover:text-accent shadow-sm"
                          title="Copy room code"
                        >
                          {copiedCode ? <Check className="w-3.5 h-3.5 text-status-success" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Player Combatant Dossier (5 cols) */}
        <div className="lg:col-span-5 premium-card p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            {/* Dossier Header */}
            <div className="flex items-center justify-between pb-3 border-b border-rule">
              <span className="text-xs font-bold text-ink-muted">
                Combatant dossier
              </span>
              <span className="text-xs font-bold text-accent2 bg-paper-3 px-2.5 py-0.5 rounded-pill border border-rule" suppressHydrationWarning>
                <span className="telemetry-num">{mmr}</span> Elo rating
              </span>
            </div>

            {/* Combatant Avatar and Identity */}
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-[16px] bg-paper-3 border-2 border-trophy flex items-center justify-center font-bold text-2xl text-ink shadow-sm"
                suppressHydrationWarning
              >
                {username.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink tracking-tight" suppressHydrationWarning>
                  {username}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`pill-badge text-xs font-bold flex items-center gap-1 ${currentLeague.badgeClass}`}>
                    <LeagueIcon className="w-3 h-3 text-trophy" />
                    <span>{currentLeague.name}</span>
                  </span>
                  <span className="text-xs text-trophy flex items-center gap-1 font-bold pl-1" suppressHydrationWarning>
                    <Trophy className="w-3.5 h-3.5" />
                    <span className="telemetry-num">{trophies}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Tactical Battle Matrix (4 Metrics) */}
            <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
              <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
                <span className="text-ink-muted block text-xs font-medium">Win rate</span>
                <span className="text-ink font-bold text-base block mt-0.5">68.2%</span>
                <span className="text-ink-muted block text-xs mt-0.5">28W / 13L</span>
              </div>
              <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
                <span className="text-ink-muted block text-xs font-medium">Active streak</span>
                <span className="text-accent2 font-bold text-base block mt-0.5 flex items-center gap-1">
                  <Flame className="w-4 h-4 text-accent" />
                  <span>3 duel streak</span>
                </span>
                <span className="text-ink-muted block text-xs mt-0.5">Hot combatant</span>
              </div>
              <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
                <span className="text-ink-muted block text-xs font-medium">Active circuit</span>
                <span className="text-ink font-bold text-sm block mt-0.5">{currentLeague.tierName}</span>
                <span className="text-ink-muted block text-xs mt-0.5">Gladiator division</span>
              </div>
              <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
                <span className="text-ink-muted block text-xs font-medium">Loss shield</span>
                <span className="text-accent font-bold text-sm block mt-0.5">-20 max loss</span>
                <span className="text-ink-muted block text-xs mt-0.5">Shield armed</span>
              </div>
            </div>
          </div>

          {/* Trophy Road Progress Track */}
          <div className="space-y-2 bg-paper-3 p-4 rounded-[14px] border border-rule">
            <div className="flex justify-between items-center text-xs">
              <span className="text-ink-muted font-bold">
                Road to {currentLeague.next} trophies
              </span>
              <span className="text-ink-2 font-bold flex items-center gap-1" suppressHydrationWarning>
                <span className="telemetry-num">{trophies}</span> / <span className="telemetry-num">{currentLeague.next}</span>
                <Trophy className="w-3.5 h-3.5 text-trophy" />
              </span>
            </div>

            <div className="h-3 w-full bg-paper rounded-pill overflow-hidden p-[2px] border border-rule shadow-inner">
              <div
                className="h-full w-full bg-accent rounded-pill origin-left transition-transform duration-300"
                style={{ transform: `scaleX(${progressToNext / 100})` }}
              />
            </div>

            <div className="flex justify-between text-xs text-ink-muted font-bold">
              <span>Division: {currentLeague.tierName}</span>
              <span>Next tier: <span className="telemetry-num">{currentLeague.next}</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Seasonal Trophy Circuit & Tier Ladder */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-trophy" />
            <h2 className="text-sm font-bold text-ink tracking-tight">
              Seasonal trophy circuit & tiers
            </h2>
          </div>
          <span className="text-xs text-ink-muted font-bold">
            Select a tier to inspect tier criteria
          </span>
        </div>

        {/* 6 Clickable Tier Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {tierRoad.map((lg, i) => {
            const Icon = lg.icon;
            const isSelected = selectedTierIndex === i;
            return (
              <div
                key={i}
                onClick={() => setSelectedTierIndex(i)}
                className={`p-4 rounded-[14px] border text-left transition-colors relative cursor-pointer ${
                  isSelected
                    ? 'bg-accent-soft border-accent shadow-sm ring-1 ring-accent/30'
                    : lg.active
                    ? 'bg-paper-2 border-accent shadow-sm'
                    : 'bg-paper-2 border-rule hover:border-rule-2 hover:bg-paper-3'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Icon className={`w-4 h-4 ${lg.color}`} />
                    <span className={lg.active ? 'text-accent font-bold' : 'text-ink'}>
                      {lg.name}
                    </span>
                  </div>
                  {lg.active && (
                    <span className="w-2.5 h-2.5 rounded-full bg-accent shadow-sm" title="Your current league" />
                  )}
                </div>
                <div className="text-xs font-bold text-ink mt-2.5 flex items-center gap-1">
                  <span className="telemetry-num">{lg.range}</span>
                  <Trophy className="w-3 h-3 text-trophy" />
                </div>
                <div className="text-xs text-ink-muted mt-1 leading-normal font-medium">{lg.rule}</div>
              </div>
            );
          })}
        </div>

        {/* Selected Tier Detail Inspector */}
        <div className="p-5 rounded-[16px] bg-paper-2 border border-rule shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-[12px] bg-paper-3 border border-rule shrink-0 shadow-sm">
              <SelectedTierIcon className={`w-5 h-5 ${selectedTier.color}`} />
            </div>
            <div>
              <div className="text-xs text-ink-muted font-bold">
                Tier details: {selectedTier.name} Circuit
              </div>
              <div className="text-sm font-bold text-ink mt-0.5 flex items-center gap-2">
                <span>{selectedTier.range} Trophies</span>
                <span className="text-xs text-ink-muted">/</span>
                <span className="text-xs text-accent font-bold">{selectedTier.rule}</span>
              </div>
              <div className="text-xs text-ink-2 mt-1">
                Circuit reward: {selectedTier.award}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            {selectedTier.active ? (
              <span className="pill-badge badge-orange font-bold text-xs">
                Your active league
              </span>
            ) : (
              <span className="text-xs text-ink-muted font-mono bg-paper-3 px-3 py-1 rounded-pill border border-rule">
                {trophies < parseInt(selectedTier.range) ? 'Upcoming tier' : 'Passed tier'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Tactical Engine Specifications Hub */}
      <div className="p-5 rounded-[16px] bg-paper-2 border border-rule shadow-card space-y-3">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-accent2" />
          <h3 className="text-xs font-bold text-ink">
            Authoritative arena engine rules
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
            <div className="font-bold text-ink">500ms Draw arbitration</div>
            <div className="text-xs text-ink-muted mt-1 leading-normal">
              Near-simultaneous passing submissions within 500ms declare a draw with zero rating deduction.
            </div>
          </div>
          <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
            <div className="font-bold text-ink">Fog-of-war telemetry</div>
            <div className="text-xs text-ink-muted mt-1 leading-normal">
              Opponent HUD displays real-time keystroke tempo and test pass counts without exposing code.
            </div>
          </div>
          <div className="bg-paper-3 p-3.5 rounded-[12px] border border-rule">
            <div className="font-bold text-ink">Dockerized test runner</div>
            <div className="text-xs text-ink-muted mt-1 leading-normal">
              Code executes in sandboxed workers with memory limits and a strict 5000ms CPU timeout ceiling.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
