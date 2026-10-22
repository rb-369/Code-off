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
        return <span className="pill-badge pill-emerald">Easy</span>;
      case 'MEDIUM':
        return <span className="pill-badge pill-amber">Medium</span>;
      case 'HARD':
        return <span className="pill-badge pill-rose">Hard</span>;
      default:
        return <span className="pill-badge pill-cyan">{diff}</span>;
    }
  };

  return (
    <div className="premium-card flex flex-col h-full overflow-hidden">
      {/* Problem Header */}
      <div className="p-4 border-b border-white/[0.07] bg-white/[0.01] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-medium text-slate-400 bg-white/[0.05] border border-white/[0.08] px-2 py-0.2 rounded-full uppercase">
              Spec 01
            </span>
            {getDifficultyBadge(problem.difficulty)}
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-1">
            {problem.title}
          </h2>
        </div>

        {/* Resource limits */}
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.06] px-2.5 py-1 rounded-full">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>{problem.timeLimitSec}s</span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.06] px-2.5 py-1 rounded-full">
            <HardDrive className="w-3 h-3 text-slate-400" />
            <span>{problem.memoryLimitMb}MB</span>
          </div>
        </div>
      </div>

      {/* Pane Segmented Tab Control */}
      <div className="flex border-b border-white/[0.06] bg-white/[0.005] px-4 pt-2 gap-3 text-xs font-medium">
        <button
          onClick={() => setActiveTab('DESCRIPTION')}
          className={`flex items-center gap-1.5 pb-2.5 border-b-2 transition-all ${
            activeTab === 'DESCRIPTION'
              ? 'border-sky-400 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Description</span>
        </button>
        <button
          onClick={() => setActiveTab('TEST_CASES')}
          className={`flex items-center gap-1.5 pb-2.5 border-b-2 transition-all ${
            activeTab === 'TEST_CASES'
              ? 'border-sky-400 text-white font-semibold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>Sample Cases ({problem.sampleCases?.length || 0})</span>
        </button>
      </div>

      {/* Pane Body */}
      <div className="p-4 sm:p-6 overflow-y-auto flex-1 text-sm text-slate-300 space-y-4 leading-relaxed">
        {activeTab === 'DESCRIPTION' ? (
          <div className="space-y-4">
            <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed font-normal whitespace-pre-line text-sm sm:text-base">
              {problem.description}
            </div>

            {/* Quick Sample Preview Card */}
            {problem.sampleCases && problem.sampleCases.length > 0 && (
              <div className="mt-6 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-sky-400" />
                    Example 1
                  </h4>
                  <button
                    onClick={() => setActiveTab('TEST_CASES')}
                    className="text-xs text-sky-400 hover:underline"
                  >
                    All {problem.sampleCases.length} examples &rarr;
                  </button>
                </div>

                <div className="bg-black/30 border border-white/[0.06] rounded-xl p-3.5 space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-[11px] text-slate-500 uppercase block mb-1">
                      Input:
                    </span>
                    <pre className="bg-black/40 border border-white/[0.04] rounded-lg p-2.5 overflow-x-auto text-slate-200">
                      {typeof problem.sampleCases[0].input === 'object'
                        ? JSON.stringify(problem.sampleCases[0].input, null, 2)
                        : String(problem.sampleCases[0].input)}
                    </pre>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 uppercase block mb-1">
                      Expected Output:
                    </span>
                    <pre className="bg-black/40 border border-white/[0.04] rounded-lg p-2.5 overflow-x-auto text-emerald-400 font-semibold">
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
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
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
                  className="border border-white/[0.06] bg-black/30 rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                    <span className="text-xs font-mono font-semibold text-sky-400">
                      Case #{idx + 1}
                    </span>
                    <button
                      onClick={() => copyToClipboard(inputStr, idx)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] text-xs text-slate-300 transition-colors"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400 text-[11px]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-400" />
                          <span className="text-[11px]">Copy Input</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase block mb-1">
                      Input Arguments:
                    </span>
                    <pre className="bg-black/40 border border-white/[0.04] rounded-lg p-2.5 font-mono text-xs overflow-x-auto text-slate-200">
                      {inputStr}
                    </pre>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 font-mono uppercase block mb-1">
                      Expected Output:
                    </span>
                    <pre className="bg-black/40 border border-white/[0.04] rounded-lg p-2.5 font-mono text-xs overflow-x-auto text-emerald-400 font-semibold">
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
