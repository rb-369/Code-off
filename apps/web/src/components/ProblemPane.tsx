'use client';

import React, { useState } from 'react';
import { ProblemData } from '@code-off/shared';
import {
  BookOpen,
  CheckCircle,
  Copy,
  Clock,
  HardDrive,
  Code2,
  ListChecks,
} from 'lucide-react';

interface ProblemPaneProps {
  problem: ProblemData;
}

export const ProblemPane: React.FC<ProblemPaneProps> = ({ problem }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'DESCRIPTION' | 'TEST_CASES'>('DESCRIPTION');

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'EASY':
        return <span className="cyber-badge cyber-badge-emerald">EASY</span>;
      case 'MEDIUM':
        return <span className="cyber-badge cyber-badge-gold">MEDIUM</span>;
      case 'HARD':
        return <span className="cyber-badge cyber-badge-crimson">HARD</span>;
      default:
        return <span className="cyber-badge cyber-badge-cyan">{diff}</span>;
    }
  };

  return (
    <div className="cyber-card flex flex-col h-full overflow-hidden bg-[#0F141F]">
      {/* Problem Header */}
      <div className="p-4 border-b border-white/10 bg-[#0B0F19] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-black bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded uppercase tracking-wider">
              PROBLEM SPEC
            </span>
            {getDifficultyBadge(problem.difficulty)}
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1 font-mono">
            {problem.title}
          </h2>
        </div>

        {/* Resource limits */}
        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="flex items-center gap-1.5 bg-[#161C2A] border border-white/10 px-2.5 py-1 rounded-md text-slate-300">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>{problem.timeLimitSec}s limit</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#161C2A] border border-white/10 px-2.5 py-1 rounded-md text-slate-300">
            <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
            <span>{problem.memoryLimitMb}MB ram</span>
          </div>
        </div>
      </div>

      {/* Pane Segmented Tab Control */}
      <div className="flex border-b border-white/10 bg-[#080A0F] px-3 pt-2 gap-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('DESCRIPTION')}
          className={`flex items-center gap-1.5 pb-2.5 px-3.5 border-b-2 transition-all font-mono ${
            activeTab === 'DESCRIPTION'
              ? 'border-cyan-400 text-cyan-400 font-black'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Description</span>
        </button>
        <button
          onClick={() => setActiveTab('TEST_CASES')}
          className={`flex items-center gap-1.5 pb-2.5 px-3.5 border-b-2 transition-all font-mono ${
            activeTab === 'TEST_CASES'
              ? 'border-cyan-400 text-cyan-400 font-black'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <ListChecks className="w-4 h-4" />
          <span>Sample Cases</span>
          <span className="ml-1 text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            {problem.sampleCases?.length || 0}
          </span>
        </button>
      </div>

      {/* Pane Body */}
      <div className="p-4 sm:p-6 overflow-y-auto flex-1 text-sm text-slate-300 space-y-4 leading-relaxed">
        {activeTab === 'DESCRIPTION' ? (
          <div className="space-y-4">
            {/* Formatted Problem Statement */}
            <div className="prose prose-invert max-w-none text-slate-200 leading-relaxed font-normal whitespace-pre-line text-sm sm:text-base">
              {problem.description}
            </div>

            {/* Quick Sample Preview Card */}
            {problem.sampleCases && problem.sampleCases.length > 0 && (
              <div className="mt-6 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-cyan-400" />
                    Example 1
                  </h4>
                  <button
                    onClick={() => setActiveTab('TEST_CASES')}
                    className="text-xs font-mono font-bold text-cyan-400 hover:text-cyan-300 hover:underline"
                  >
                    View all {problem.sampleCases.length} examples &rarr;
                  </button>
                </div>

                <div className="bg-[#080A0F] border border-white/10 rounded-lg p-3.5 space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Input:
                    </span>
                    <pre className="bg-[#121620] border border-white/5 rounded p-2 overflow-x-auto text-slate-200">
                      {typeof problem.sampleCases[0].input === 'object'
                        ? JSON.stringify(problem.sampleCases[0].input, null, 2)
                        : String(problem.sampleCases[0].input)}
                    </pre>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Expected Output:
                    </span>
                    <pre className="bg-[#121620] border border-white/5 rounded p-2 overflow-x-auto text-emerald-400 font-bold">
                      {typeof problem.sampleCases[0].expected === 'object'
                        ? JSON.stringify(problem.sampleCases[0].expected, null, 2)
                        : String(problem.sampleCases[0].expected)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono font-bold uppercase tracking-tight">
              <span>Public Sample Test Cases</span>
              <span>Input & Expected Output</span>
            </div>

            {problem.sampleCases?.map((tc, idx) => {
              const inputStr =
                typeof tc.input === 'object'
                  ? JSON.stringify(tc.input, null, 2)
                  : String(tc.input);
              const outputStr =
                typeof tc.expected === 'object'
                  ? JSON.stringify(tc.expected, null, 2)
                  : String(tc.expected);

              return (
                <div
                  key={idx}
                  className="border border-white/10 bg-[#080A0F] rounded-lg p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/30 uppercase">
                      Case #{idx + 1}
                    </span>
                    <button
                      onClick={() => copyToClipboard(inputStr, idx)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#161C2A] hover:bg-[#1E2536] border border-white/10 font-mono text-xs text-slate-300 transition-colors"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400 text-[11px]">COPIED</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-[11px]">Copy Input</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-mono font-bold uppercase tracking-wider block mb-1">
                      Input Arguments:
                    </span>
                    <pre className="bg-[#121620] border border-white/5 rounded p-2.5 font-mono text-xs overflow-x-auto text-slate-200">
                      {inputStr}
                    </pre>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-mono font-bold uppercase tracking-wider block mb-1">
                      Expected Result:
                    </span>
                    <pre className="bg-[#121620] border border-white/5 rounded p-2.5 font-mono text-xs overflow-x-auto text-emerald-400 font-bold">
                      {outputStr}
                    </pre>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
