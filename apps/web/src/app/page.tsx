import React from 'react';
import {
  CONFIG_DRAW_WINDOW_MS,
  CONFIG_RECONNECT_GRACE_SEC,
  CONFIG_MAX_STRIKES,
  CONFIG_SUBMISSION_COOLDOWN_SEC,
  CONFIG_MAX_SUBMISSIONS_PER_MATCH,
  GameMode,
  AccountType,
  MatchStatus,
  ResultVerdict,
  SubmissionStatus,
} from '@code-off/shared';
import {
  Terminal,
  Cpu,
  Layers,
  ShieldAlert,
  Zap,
  Activity,
  CheckCircle2,
  Server,
  Code2,
} from 'lucide-react';

export default function HomePage() {
  const systemSpecs = [
    {
      spec: 'Draw Resolution Window',
      value: `${CONFIG_DRAW_WINDOW_MS} ms`,
      policy: 'Atomic Draw Threshold (PRD 5.3)',
      status: 'VERIFIED',
    },
    {
      spec: 'Reconnect Grace Period',
      value: `${CONFIG_RECONNECT_GRACE_SEC} sec`,
      policy: 'Clock Never Pauses (PRD 5.2)',
      status: 'ACTIVE',
    },
    {
      spec: 'Strike Deterrence Limit',
      value: `${CONFIG_MAX_STRIKES} Strikes`,
      policy: 'Monaco Blur & Paste Guard (PRD 8)',
      status: 'ARMED',
    },
    {
      spec: 'Submission Cooldown',
      value: `${CONFIG_SUBMISSION_COOLDOWN_SEC} sec`,
      policy: 'Rate Limiter & Judge0 Queue Guard',
      status: 'ACTIVE',
    },
    {
      spec: 'Max Submissions / Match',
      value: `${CONFIG_MAX_SUBMISSIONS_PER_MATCH} Submissions`,
      policy: 'Anti-Brute-Force Quota',
      status: 'ENFORCED',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7EE] text-black">
      {/* 1. Fixed Hardware Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#FAF7EE] border-b-2 border-black px-4 sm:px-8 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Black-box Monogram */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-black text-[#DFFF4F] border-2 border-black flex items-center justify-center font-black text-sm brutal-shadow-sm">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-sm uppercase tracking-tight text-black leading-none">
                CODE_OFF
              </span>
              <span className="text-[9px] font-mono text-stone-600 uppercase tracking-widest font-bold">
                FIELD_GUIDE_OS // V1.0
              </span>
            </div>
          </div>

          {/* Segmented Pill Navigation */}
          <div className="hidden md:flex items-center border-2 border-black p-0.5 bg-white brutal-shadow-sm">
            <button className="px-3 py-1 bg-[#DFFF4F] text-black font-mono font-black text-xs uppercase border border-black shadow-[1px_1px_0px_#000]">
              DIAGNOSTICS
            </button>
            <button className="px-3 py-1 bg-transparent text-black font-mono font-bold text-xs uppercase hover:bg-stone-100">
              ARENA
            </button>
            <button className="px-3 py-1 bg-transparent text-black font-mono font-bold text-xs uppercase hover:bg-stone-100">
              MATCHMAKING
            </button>
            <button className="px-3 py-1 bg-transparent text-black font-mono font-bold text-xs uppercase hover:bg-stone-100">
              TELEMETRY
            </button>
          </div>

          {/* Status Badges */}
          <div className="flex items-center gap-2">
            <span className="brutal-badge brutal-badge-green brutal-shadow-sm">
              ● MONOREPO: READY
            </span>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="pt-20 pb-16 max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
        {/* 2. Hero Section */}
        <section className="border-2 border-black bg-white p-6 sm:p-10 brutal-shadow mt-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-black">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-stone-600">
              <Terminal className="w-4 h-4 text-black" />
              <span>SYSTEM SPECIFICATION: TASK-1-SCAFFOLD</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="brutal-badge brutal-badge-yellow">PHASE 1 MVP</span>
              <span className="brutal-badge brutal-badge-blue">WS: NPM</span>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-black leading-none">
              REAL-TIME 1V1 <span className="brutal-highlight">CODE DUEL</span> PLATFORM
            </h1>
            <p className="font-mono text-sm sm:text-base text-stone-800 max-w-3xl leading-relaxed">
              Fast-paced competitive algorithmic arena powered by a <span className="brutal-highlight">Brawl Stars-inspired</span> progression loop. 
              Featuring head-to-head duels, <span className="brutal-highlight">fog-of-war HUD</span>, dual-tier MMR ladder, and server-authoritative Judge0 execution.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-4 items-center">
            <button className="brutal-btn brutal-btn-yellow">
              <Zap className="w-4 h-4 mr-1 fill-current" />
              LAUNCH PRACTICE ARENA
            </button>
            <button className="brutal-btn brutal-btn-white">
              <Activity className="w-4 h-4 mr-1" />
              SYSTEM DIAGNOSTICS &rarr;
            </button>
          </div>
        </section>

        {/* 3. Monorepo Modules Matrix */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black uppercase font-mono tracking-wider flex items-center gap-2">
              <Layers className="w-5 h-5 text-black" />
              MONOREPO ARCHITECTURE CLUSTER
            </h2>
            <span className="text-xs font-mono font-bold text-stone-600">[3 WORKSPACES LOADED]</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Module 1: packages/shared */}
            <div className="bg-white border-2 border-black p-5 brutal-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                  <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-2 py-0.5 uppercase">
                    PACKAGES / SHARED
                  </span>
                  <span className="brutal-badge brutal-badge-green">COMPILED</span>
                </div>
                <h3 className="font-black text-sm uppercase tracking-tight text-black mt-3 flex items-center gap-2">
                  <Code2 className="w-4 h-4" />
                  @code-off/shared
                </h3>
                <p className="text-xs text-stone-700 mt-2 font-mono leading-relaxed">
                  Canonical contracts, enums ({Object.keys(GameMode).length} modes, {Object.keys(MatchStatus).length} states), socket event registry, and timing constants.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-black/15 font-mono text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-600">Export:</span>
                  <span className="font-bold">Enums & Types</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Status:</span>
                  <span className="text-green-700 font-bold">100% Type-Safe</span>
                </div>
              </div>
            </div>

            {/* Module 2: apps/server */}
            <div className="bg-white border-2 border-black p-5 brutal-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                  <span className="text-[10px] font-mono font-black bg-black text-white px-2 py-0.5 uppercase">
                    APPS / SERVER
                  </span>
                  <span className="brutal-badge brutal-badge-green">CONFIGURED</span>
                </div>
                <h3 className="font-black text-sm uppercase tracking-tight text-black mt-3 flex items-center gap-2">
                  <Server className="w-4 h-4" />
                  Node / Express / Socket.IO
                </h3>
                <p className="text-xs text-stone-700 mt-2 font-mono leading-relaxed">
                  Real-time match coordinator with authoritative clock, WebSocket multiplexing, CORS configuration, and /health diagnostic endpoint.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-black/15 font-mono text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-600">Port Target:</span>
                  <span className="font-bold">4000 (HTTP/WS)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Health Check:</span>
                  <span className="font-bold">GET /health</span>
                </div>
              </div>
            </div>

            {/* Module 3: apps/web */}
            <div className="bg-white border-2 border-black p-5 brutal-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                  <span className="text-[10px] font-mono font-black bg-[#DFFF4F] text-black px-2 py-0.5 uppercase">
                    APPS / WEB
                  </span>
                  <span className="brutal-badge brutal-badge-green">ACTIVE</span>
                </div>
                <h3 className="font-black text-sm uppercase tracking-tight text-black mt-3 flex items-center gap-2">
                  <Cpu className="w-4 h-4" />
                  Next.js 14 + Tailwind
                </h3>
                <p className="text-xs text-stone-700 mt-2 font-mono leading-relaxed">
                  Neo-Brutalist Hardware & Technical Field Guide design system with zero-blur shadows, parchment canvas, and tactile button feedback.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-black/15 font-mono text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-600">Style Engine:</span>
                  <span className="font-bold">Neo-Brutalist</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Canvas Base:</span>
                  <span className="font-bold">#FAF7EE Parchment</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. High-Density System Specification Matrix */}
        <section className="bg-[#BAE6FD] border-2 border-black p-6 brutal-shadow space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-black">
            <div>
              <span className="text-[11px] font-mono font-black uppercase text-stone-700">
                [MATRIX 01 // OPERATIONAL RULES]
              </span>
              <h2 className="text-lg font-black uppercase tracking-tight text-black">
                FIELD GUIDE SYSTEM READINESS MATRIX
              </h2>
            </div>
            <span className="brutal-badge brutal-badge-green">PASS: ALL SPECS MET</span>
          </div>

          <div className="bg-white border-2 border-black brutal-shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-[#DFFF4F] text-black border-b-2 border-black uppercase font-black text-[11px]">
                    <th className="py-2.5 px-4 border-r-2 border-black">SPECIFICATION / RULE</th>
                    <th className="py-2.5 px-4 border-r-2 border-black">CONFIG VALUE</th>
                    <th className="py-2.5 px-4 border-r-2 border-black">POLICY REFERENCE</th>
                    <th className="py-2.5 px-4">VERDICT</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-black">
                  {systemSpecs.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#FAF7EE] transition-colors">
                      <td className="py-3 px-4 border-r-2 border-black font-black uppercase">
                        {row.spec}
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-bold">
                        <span className="bg-[#FAF7EE] border border-black px-1.5 py-0.5">
                          {row.value}
                        </span>
                      </td>
                      <td className="py-3 px-4 border-r-2 border-black font-mono text-stone-700">
                        {row.policy}
                      </td>
                      <td className="py-3 px-4">
                        <span className="brutal-badge brutal-badge-green">
                          <CheckCircle2 className="w-3 h-3 inline mr-1" />
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Stepped Progress Track */}
          <div className="bg-white border-2 border-black p-4 brutal-shadow space-y-2">
            <div className="flex justify-between items-center text-xs font-mono font-black">
              <span className="uppercase">SCAFFOLD VERIFICATION READINESS:</span>
              <span className="brutal-highlight">100% COMPLETE</span>
            </div>
            <div className="brutal-progress">
              <div className="brutal-progress-fill" style={{ width: '100%' }} />
            </div>
          </div>
        </section>

        {/* 5. Stepped Pipeline Flow Card */}
        <section className="bg-white border-2 border-black p-6 brutal-shadow space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-black">
            <span className="text-[11px] font-mono font-black uppercase text-stone-600">
              [SPEC 02 // DUEL PIPELINE]
            </span>
            <span className="brutal-badge brutal-badge-yellow">STEPPED ARCHITECTURE</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#FAF7EE] border-2 border-black brutal-shadow-sm space-y-2">
              <span className="text-[10px] font-mono font-black text-black bg-[#BBF7D0] px-1.5 py-0.5 border border-black uppercase">
                01 // QUEUE & DISCOVERY
              </span>
              <h4 className="font-black text-xs uppercase text-black pt-1">Matchmaking Core</h4>
              <p className="text-[11px] text-stone-700 leading-relaxed font-mono">
                Players submit tickets with MMR ratings. Expands search band every 5s; matches in synchronized rooms.
              </p>
            </div>

            <div className="p-4 bg-[#FAF7EE] border-2 border-black brutal-shadow-sm space-y-2">
              <span className="text-[10px] font-mono font-black text-black bg-[#DFFF4F] px-1.5 py-0.5 border border-black uppercase">
                02 // LIVE DUEL ENGINE
              </span>
              <h4 className="font-black text-xs uppercase text-black pt-1">Fog-of-War HUD</h4>
              <p className="text-[11px] text-stone-700 leading-relaxed font-mono">
                Monaco code editor with external paste deterrence. Real-time opponent test-case progress bars via Socket.IO.
              </p>
            </div>

            <div className="p-4 bg-[#FAF7EE] border-2 border-black brutal-shadow-sm space-y-2">
              <span className="text-[10px] font-mono font-black text-black bg-[#FFB7D5] px-1.5 py-0.5 border border-black uppercase">
                03 // JUDGING & ELO
              </span>
              <h4 className="font-black text-xs uppercase text-black pt-1">Atomic Resolution</h4>
              <p className="text-[11px] text-stone-700 leading-relaxed font-mono">
                Judge0 execution with 500ms draw window. Elo recalculation updates trophies and rating ledger idempotently.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
