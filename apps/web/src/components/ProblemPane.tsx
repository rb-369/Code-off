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
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-[#BBF7D0] text-emerald-900 border-2 border-black">
            EASY
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-[#DFFF4F] text-amber-950 border-2 border-black">
            MEDIUM
          </span>
        );
      case 'HARD':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-[#FFB7D5] text-rose-950 border-2 border-black">
            HARD
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-[#BAE6FD] text-blue-950 border-2 border-black">
            {diff}
          </span>
        );
    }
  };

  return (
    <div className="bg-white border-2 border-black brutal-shadow rounded-xl flex flex-col h-full overflow-hidden">
      {/* Problem Header */}
      <div className="p-4 border-b-2 border-black bg-[#FAF7EE] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-2 py-0.5 rounded uppercase tracking-wider">
              PROBLEM SPEC
            </span>
            {getDifficultyBadge(problem.difficulty)}
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-black mt-1">
            {problem.title}
          </h2>
        </div>

        {/* Resource limits */}
        <div className="flex items-center gap-2 text-xs font-bold font-mono">
          <div className="flex items-center gap-1.5 bg-white border-2 border-black px-2.5 py-1 rounded-md brutal-shadow-sm">
            <Clock className="w-3.5 h-3.5 text-stone-600" />
            <span>{problem.timeLimitSec}s limit</span>
          </div>
          <div className="flex items-center gap-1.5 bg-white border-2 border-black px-2.5 py-1 rounded-md brutal-shadow-sm">
            <HardDrive className="w-3.5 h-3.5 text-stone-600" />
            <span>{problem.memoryLimitMb}MB ram</span>
          </div>
        </div>
      </div>

      {/* Pane Segmented Tab Control */}
      <div className="flex border-b-2 border-black bg-stone-50 px-3 pt-2 gap-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('DESCRIPTION')}
          className={`flex items-center gap-1.5 pb-2.5 px-3.5 border-b-2 transition-all rounded-t-md ${
            activeTab === 'DESCRIPTION'
              ? 'border-black text-black bg-white font-black border-t-2 border-x-2 -mb-[2px]'
              : 'border-transparent text-stone-600 hover:text-black hover:bg-stone-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Description</span>
        </button>
        <button
          onClick={() => setActiveTab('TEST_CASES')}
          className={`flex items-center gap-1.5 pb-2.5 px-3.5 border-b-2 transition-all rounded-t-md ${
            activeTab === 'TEST_CASES'
              ? 'border-black text-black bg-white font-black border-t-2 border-x-2 -mb-[2px]'
              : 'border-transparent text-stone-600 hover:text-black hover:bg-stone-100'
          }`}
        >
          <ListChecks className="w-4 h-4" />
          <span>Sample Cases</span>
          <span className="ml-1 text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-[#BAE6FD] border border-black">
            {problem.sampleCases?.length || 0}
          </span>
        </button>
      </div>

      {/* Pane Body */}
      <div className="p-4 sm:p-6 overflow-y-auto flex-1 text-sm text-stone-800 space-y-4 leading-relaxed">
        {activeTab === 'DESCRIPTION' ? (
          <div className="space-y-4">
            {/* Formatted Problem Statement */}
            <div className="prose prose-stone max-w-none text-stone-900 leading-relaxed font-normal whitespace-pre-line text-sm sm:text-base">
              {problem.description}
            </div>

            {/* Quick Sample Preview Card in Description View */}
            {problem.sampleCases && problem.sampleCases.length > 0 && (
              <div className="mt-6 pt-4 border-t-2 border-black/10">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                    <Code2 className="w-4 h-4" />
                    Example 1
                  </h4>
                  <button
                    onClick={() => setActiveTab('TEST_CASES')}
                    className="text-xs font-bold text-stone-800 hover:underline"
                  >
                    View all {problem.sampleCases.length} examples &rarr;
                  </button>
                </div>

                <div className="bg-[#FAF7EE] border-2 border-black rounded-lg p-3.5 space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-[11px] font-bold text-stone-500 uppercase block mb-1">
                      Input:
                    </span>
                    <pre className="bg-white border border-black rounded p-2 overflow-x-auto text-black">
                      {typeof problem.sampleCases[0].input === 'object'
                        ? JSON.stringify(problem.sampleCases[0].input, null, 2)
                        : String(problem.sampleCases[0].input)}
                    </pre>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-stone-500 uppercase block mb-1">
                      Expected Output:
                    </span>
                    <pre className="bg-white border border-black rounded p-2 overflow-x-auto text-black font-bold">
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
            <div className="flex items-center justify-between text-xs text-stone-600 font-bold uppercase tracking-tight">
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
                  className="border-2 border-black bg-[#FAF7EE] rounded-lg p-3.5 brutal-shadow-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-black/15 pb-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-black bg-[#BAE6FD] text-black px-2 py-0.5 rounded border border-black uppercase">
                      Case #{idx + 1}
                    </span>
                    <button
                      onClick={() => copyToClipboard(inputStr, idx)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-stone-100 border border-black font-bold text-xs transition-colors"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700 text-[11px]">COPIED</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-stone-700" />
                          <span className="text-[11px]">Copy Input</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block mb-1">
                      Input Arguments:
                    </span>
                    <pre className="bg-white border border-black rounded p-2.5 font-mono text-xs overflow-x-auto text-black">
                      {inputStr}
                    </pre>
                  </div>

                  <div>
                    <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block mb-1">
                      Expected Result:
                    </span>
                    <pre className="bg-white border border-black rounded p-2.5 font-mono text-xs overflow-x-auto text-emerald-900 font-bold">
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
