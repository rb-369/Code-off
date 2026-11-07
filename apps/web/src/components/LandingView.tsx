'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Swords,
  Trophy,
  Zap,
  Cpu,
  Target,
  ArrowRight,
  Shield,
  Clock,
  Sparkles,
  Flame,
  Award,
  Layers,
  Terminal,
  CheckCircle2,
  Play,
  RotateCcw,
  Compass,
} from 'lucide-react';
import { GameMode } from '@code-off/shared';
import { CodeOffLogo } from './CodeOffLogo';

interface LandingViewProps {
  onEnterLobby: () => void;
  onStartPractice: () => void;
  onJoinQueue: (mode: GameMode, isRanked: boolean) => void;
  connected: boolean;
  username: string;
  trophies: number;
  mmr: number;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onEnterLobby,
  onStartPractice,
  onJoinQueue,
  connected,
  username,
  trophies,
  mmr,
}) => {
  // Interactive Duel Simulator State
  const [simPassedCount, setSimPassedCount] = useState<number>(1);
  const [oppSimPassedCount, setOppSimPassedCount] = useState<number>(0);
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [simTimer, setSimTimer] = useState<number>(842); // 14:02 remaining

  // Simulator clock countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setSimTimer((prev) => (prev > 0 ? prev - 1 : 900));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatClock = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSimulateRun = () => {
    if (isSimRunning) return;
    setIsSimRunning(true);
    setSimPassedCount(1);
    setOppSimPassedCount(0);

    setTimeout(() => {
      setSimPassedCount(2);
      setOppSimPassedCount(1);
    }, 700);

    setTimeout(() => {
      setSimPassedCount(3);
    }, 1400);

    setTimeout(() => {
      setSimPassedCount(4);
      setOppSimPassedCount(2);
      setIsSimRunning(false);
    }, 2100);
  };

  return (
    <div className="space-y-16 select-none pt-2 pb-12">
      {/* 1. Hero Stage: The Live Duel Workbench */}
      <section className="space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Column: Text & CTAs (6 cols) */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="pill-badge badge-orange font-bold">
                <Zap className="w-3.5 h-3.5" />
                <span>Real-time code duels</span>
              </span>
              <span className="text-xs text-ink-muted font-mono">
                Authoritative 500ms draw window
              </span>
            </div>

            <h1 className="hud-display text-3xl sm:text-5xl lg:text-[3.25rem] text-ink font-bold leading-[1.08] tracking-tight">
              Real-time 1v1 competitive coding duels.
            </h1>

            <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-normal max-w-xl">
              Solve algorithmic problems under live fog-of-war telemetry, authoritative 500ms draw arbitration, and seasonal Elo ratings.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={onEnterLobby}
                className="btn-primary group !py-3.5 !px-6 text-sm font-bold flex items-center gap-2"
              >
                <Swords className="w-4 h-4" />
                <span>Enter battle hub</span>
                <ArrowRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                onClick={onStartPractice}
                className="btn-secondary !py-3.5 !px-5 text-sm font-bold flex items-center gap-2"
              >
                <Cpu className="w-4 h-4 text-ink-muted" />
                <span>Launch solo sandbox</span>
              </button>
            </div>

            {/* Quick feature telemetry pills */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-rule max-w-lg">
              <div>
                <div className="text-sm font-mono font-bold text-ink">500ms</div>
                <div className="text-xs text-ink-muted">Draw window</div>
              </div>
              <div>
                <div className="text-sm font-mono font-bold text-ink">6 Tiers</div>
                <div className="text-xs text-ink-muted">Bronze to Legend</div>
              </div>
              <div>
                <div className="text-sm font-mono font-bold text-ink">Live Stream</div>
                <div className="text-xs text-ink-muted">Fog-of-war HUD</div>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual Image (6 cols - stretched to meet text) */}
          <div className="lg:col-span-6 relative w-full">
            <div className="relative w-full rounded-[22px] overflow-hidden border border-rule-2 bg-paper-2 shadow-elevated">
              <Image
                src="/hero-duel.jpg"
                alt="Code Off 1v1 Human Algorithmic Speed Coding Duel Arena"
                width={720}
                height={480}
                priority
                className="w-full h-auto object-cover aspect-[16/10] sm:aspect-[4/3] rounded-[20px]"
              />
              {/* Telemetry status overlay strip */}
              <div className="absolute bottom-3 left-3 right-3 p-2.5 rounded-[12px] bg-paper-2/95 backdrop-blur-md border border-rule flex items-center justify-between text-xs shadow-sm">
                <div className="flex items-center gap-2 font-bold text-ink">
                  <span className="w-2 h-2 rounded-full bg-status-success" />
                  <span>1v1 Speed Duel Circuit</span>
                </div>
                <span className="text-ink-muted font-mono font-bold text-xs">Anti-Cheat Fog-of-War</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Duel Workbench Simulator */}
        <div className="premium-card p-5 sm:p-7 rounded-[20px] shadow-card space-y-5">
          {/* Top Telemetry Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-rule">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-status-success shadow-sm" />
              <div className="text-xs font-bold text-ink">
                <span>Duel arena simulation</span>
                <span className="text-ink-muted font-normal ml-2">Problem: Two Sum Target</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1 rounded-pill bg-paper-3 border border-rule text-xs font-mono font-bold text-ink">
                <Clock className="w-3.5 h-3.5 text-accent2" />
                <span className="telemetry-num">{formatClock(simTimer)}</span>
              </div>
              <button
                onClick={handleSimulateRun}
                disabled={isSimRunning}
                className="btn-primary !py-1.5 !px-3.5 !text-xs font-bold flex items-center gap-1.5"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{isSimRunning ? 'Running tests…' : 'Simulate execution'}</span>
              </button>
            </div>
          </div>

          {/* Dual Combatant Telemetry Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Player 1: You */}
            <div className="p-4 rounded-[14px] bg-paper-3 border border-rule space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-pill text-xs font-bold bg-accent text-accent-ink shadow-sm">
                    YOU
                  </span>
                  <span className="font-bold text-xs text-ink">{username}</span>
                </div>
                <div className="text-xs font-bold text-trophy flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  <span className="telemetry-num">{trophies}</span>
                </div>
              </div>

              {/* Live Code Snapshot */}
              <div className="p-3 rounded-[10px] bg-paper-2 border border-rule font-mono text-xs text-ink-2 space-y-1 shadow-inner">
                <div className="text-ink-muted text-xs">{'// HashMap one-pass solution'}</div>
                <div><span className="text-accent2 font-bold">function</span> twoSum(nums, target) &#123;</div>
                <div className="pl-4">const map = <span className="text-accent2 font-bold">new</span> Map();</div>
                <div className="pl-4"><span className="text-accent font-bold">for</span> (let i = 0; i &lt; nums.length; i++) &#123;</div>
                <div className="pl-8">const diff = target - nums[i];</div>
                <div className="pl-8"><span className="text-accent font-bold">if</span> (map.has(diff)) <span className="text-accent font-bold">return</span> [map.get(diff), i];</div>
                <div className="pl-8">map.set(nums[i], i);</div>
                <div className="pl-4">&#125;</div>
                <div>&#125;</div>
              </div>

              {/* Progress & Assertion Breakdown */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-ink font-bold">Your assertions passed</span>
                  <span className="font-bold text-ink telemetry-num">{simPassedCount} / 4 cases</span>
                </div>
                <div className="h-2 w-full bg-paper rounded-pill overflow-hidden p-[1px] border border-rule">
                  <div
                    className="h-full bg-accent rounded-pill transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${simPassedCount / 4})` }}
                  />
                </div>
              </div>
            </div>

            {/* Player 2: Rival (Fog of War) */}
            <div className="p-4 rounded-[14px] bg-paper-3 border border-rule space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-pill text-xs font-bold bg-accent2 text-accent2-ink shadow-sm">
                    RIVAL
                  </span>
                  <span className="font-bold text-xs text-ink">GhostRival#K9X</span>
                </div>
                <div className="text-xs font-bold text-accent2 flex items-center gap-1 font-mono">
                  <span>1250 MMR</span>
                </div>
              </div>

              {/* Fog-of-War Telemetry View */}
              <div className="p-3 rounded-[10px] bg-paper-2 border border-rule font-mono text-xs text-ink-muted space-y-2.5 shadow-inner">
                <div className="flex items-center justify-between text-xs text-ink font-bold border-b border-rule pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-accent2" />
                    <span>Fog-of-war active</span>
                  </span>
                  <span className="text-accent2 text-xs">Keystroke tempo: 142 wpm</span>
                </div>
                <div className="space-y-1 text-ink-muted text-xs">
                  <div>[Telemetry] Solution buffer streaming encrypted</div>
                  <div>[Telemetry] Memory allocation: 18.4 MB</div>
                  <div>[Telemetry] Last compiler check: clean syntax</div>
                  <div className="text-ink-2 font-bold">[Status] Active code editing in editor pane</div>
                </div>
              </div>

              {/* Rival Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-ink font-bold">Rival assertions passed</span>
                  <span className="font-bold text-ink telemetry-num">{oppSimPassedCount} / 4 cases</span>
                </div>
                <div className="h-2 w-full bg-paper rounded-pill overflow-hidden p-[1px] border border-rule">
                  <div
                    className="h-full bg-accent2 rounded-pill transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${oppSimPassedCount / 4})` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. The Three Combat Formats (Bento Grid) */}
      <section className="space-y-6">
        <div>
          <h2 className="hud-display text-2xl sm:text-3xl text-ink font-bold">
            Three ways to compete.
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-1 max-w-xl">
            Choose your combat format based on stakes, time commitment, and practice goals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Format 1: Ranked 1v1 */}
          <div className="premium-card p-6 rounded-[16px] space-y-4 flex flex-col justify-between shadow-card">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-[12px] bg-accent-soft border border-accent/40 text-accent">
                  <Trophy className="w-5 h-5 text-trophy" />
                </div>
                <span className="pill-badge badge-orange font-bold text-xs">
                  +32 / -20 MMR
                </span>
              </div>
              <h3 className="text-lg font-bold text-ink">
                Ranked 1v1 Arena
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Matched against equal rating combatants within a ±50 MMR window. Earn trophies to reach higher divisions.
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-rule text-xs text-ink-2 font-medium">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Time limit:</span>
                <span className="font-mono font-bold text-ink">15:00 clock</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Draw arbitration:</span>
                <span className="font-mono font-bold text-ink">500ms window</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Loss shield:</span>
                <span className="font-mono font-bold text-status-success">Division protected</span>
              </div>
            </div>
          </div>

          {/* Format 2: Casual Blitz */}
          <div className="premium-card p-6 rounded-[16px] space-y-4 flex flex-col justify-between shadow-card">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-[12px] bg-accent-2-soft border border-accent-2/40 text-accent2">
                  <Target className="w-5 h-5 text-accent2" />
                </div>
                <span className="pill-badge badge-sky font-bold text-xs">
                  Zero risk
                </span>
              </div>
              <h3 className="text-lg font-bold text-ink">
                Casual Blitz Duel
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Live duels against human rivals without rating deductions. Ideal for syntax warmup and algorithm experimentation.
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-rule text-xs text-ink-2 font-medium">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Queue speed:</span>
                <span className="font-mono font-bold text-ink">Instant pairing</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Telemetry:</span>
                <span className="font-mono font-bold text-ink">Full fog-of-war</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Trophy impact:</span>
                <span className="font-mono font-bold text-ink">0 delta</span>
              </div>
            </div>
          </div>

          {/* Format 3: Solo Sandbox Rig */}
          <div className="premium-card p-6 rounded-[16px] space-y-4 flex flex-col justify-between shadow-card">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-[12px] bg-paper-3 border border-rule text-ink-muted">
                  <Cpu className="w-5 h-5 text-ink-muted" />
                </div>
                <span className="pill-badge badge-neutral font-bold text-xs">
                  Offline rig
                </span>
              </div>
              <h3 className="text-lg font-bold text-ink">
                Solo Sandbox Rig
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Offline browser testbed equipped with Monaco editor, starter templates, and an automated test runner.
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-rule text-xs text-ink-2 font-medium">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Execution cap:</span>
                <span className="font-mono font-bold text-ink">5000ms CPU</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Memory limit:</span>
                <span className="font-mono font-bold text-ink">256MB RAM</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Languages:</span>
                <span className="font-mono font-bold text-ink">JS / TS</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. The 6-Tier Seasonal Trophy Circuit */}
      <section className="space-y-6">
        <div>
          <h2 className="hud-display text-2xl sm:text-3xl text-ink font-bold">
            Authoritative seasonal circuit.
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-1 max-w-xl">
            Climb through six competitive divisions. Rating gain scales with opponent MMR, while loss shields protect your floor.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { name: 'Bronze', range: '0–499', icon: Shield, rule: 'Beginner shield (-5 max)' },
            { name: 'Silver', range: '500–999', icon: Swords, rule: 'Challenger base (-12)' },
            { name: 'Gold', range: '1000–1499', icon: Trophy, rule: 'Gladiator base (-20)' },
            { name: 'Diamond', range: '1500–1999', icon: Sparkles, rule: 'Elite tier (-24)' },
            { name: 'Master', range: '2000–2499', icon: Award, rule: 'Champion tier (-26)' },
            { name: 'Legend', range: '2500+', icon: Flame, rule: 'Grandmaster pinnacle' },
          ].map((tier, idx) => {
            const Icon = tier.icon;
            return (
              <div
                key={idx}
                className="premium-card p-4 rounded-[14px] space-y-2 shadow-sm text-left border border-rule hover:border-rule-2"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-4 h-4 text-trophy" />
                  <span className="text-xs font-mono font-bold text-ink">{tier.range}</span>
                </div>
                <div className="text-sm font-bold text-ink mt-1">{tier.name}</div>
                <div className="text-xs text-ink-muted leading-tight font-normal">{tier.rule}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Engine Architecture & Anti-Cheat Specifications */}
      <section className="premium-card p-6 sm:p-8 rounded-[20px] shadow-card space-y-6">
        <div>
          <h2 className="hud-display text-xl sm:text-2xl text-ink font-bold">
            Engine architecture specifications.
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Deterministic arbitration guarantees fair outcomes under variable network latencies.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-[12px] bg-paper-3 border border-rule space-y-1.5 shadow-sm">
            <div className="font-bold text-ink text-sm">500ms Draw Window</div>
            <p className="text-ink-muted leading-relaxed">
              Near-simultaneous passing submissions within 500ms declare a draw with zero rating deduction.
            </p>
          </div>

          <div className="p-4 rounded-[12px] bg-paper-3 border border-rule space-y-1.5 shadow-sm">
            <div className="font-bold text-ink text-sm">Fog-of-War Sockets</div>
            <p className="text-ink-muted leading-relaxed">
              Real-time opponent keystroke velocity and test pass counts stream without exposing raw source code.
            </p>
          </div>

          <div className="p-4 rounded-[12px] bg-paper-3 border border-rule space-y-1.5 shadow-sm">
            <div className="font-bold text-ink text-sm">Sandboxed Runner</div>
            <p className="text-ink-muted leading-relaxed">
              Isolated test execution worker with 5000ms CPU timeout protection and memory limits.
            </p>
          </div>

          <div className="p-4 rounded-[12px] bg-paper-3 border border-rule space-y-1.5 shadow-sm">
            <div className="font-bold text-ink text-sm">Three-Strike Defense</div>
            <p className="text-ink-muted leading-relaxed">
              Anti-cheat monitors window blur events and external paste attempts to enforce fair dueling.
            </p>
          </div>
        </div>
      </section>

      {/* 5. Closing Action Card */}
      <section className="premium-card p-8 sm:p-10 rounded-[20px] shadow-card text-center space-y-5 bg-paper-2 border border-rule">
        <div className="max-w-xl mx-auto space-y-2">
          <h2 className="hud-display text-2xl sm:text-3xl text-ink font-bold">
            Ready to test your algorithms at speed?
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Enter the arena now to find an opponent of equal rating, or launch the sandbox rig to practice offline.
          </p>
        </div>

        <div className="flex flex-wrap justify-center items-center gap-3 pt-2">
          <button
            onClick={onEnterLobby}
            className="btn-primary !py-3.5 !px-8 text-sm font-bold flex items-center gap-2"
          >
            <Swords className="w-4 h-4" />
            <span>Enter battle hub</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>

          <button
            onClick={onStartPractice}
            className="btn-secondary !py-3.5 !px-6 text-sm font-bold flex items-center gap-2"
          >
            <Cpu className="w-4 h-4 text-ink-muted" />
            <span>Practice in sandbox</span>
          </button>
        </div>
      </section>

      {/* 6. Masthead Footer */}
      <footer className="pt-8 border-t border-rule flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
        <div className="flex items-center gap-3">
          <CodeOffLogo size="xs" showWordmark />
          <span>Real-time 1v1 competitive coding arena</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-bold text-ink-2">
          <button onClick={onEnterLobby} className="hover:text-ink transition-colors">
            Battle hub
          </button>
          <button onClick={onStartPractice} className="hover:text-ink transition-colors">
            Solo sandbox
          </button>
        </div>
      </footer>
    </div>
  );
};
