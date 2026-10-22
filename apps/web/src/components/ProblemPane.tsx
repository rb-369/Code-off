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
        return <span className="brutal-badge brutal-badge-green">EASY</span>;
      case 'MEDIUM':
        return <span className="brutal-badge brutal-badge-yellow">MEDIUM</span>;
      case 'HARD':
        return <span className="brutal-badge brutal-badge-pink">HARD</span>;
      default:
        return <span className="brutal-badge brutal-badge-blue">{diff}</span>;
    }
  };

  return (
    <div className="bg-white border-2 border-black brutal-shadow flex flex-col h-full overflow-hidden">
      {/* Problem Header */}
      <div className="p-4 border-b-2 border-black bg-[#FAF7EE] flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-black bg-black text-[#DFFF4F] px-1.5 py-0.5 uppercase">
              SPEC 01 // MISSION
            </span>
            {getDifficultyBadge(problem.difficulty)}
          </div>
          <h2 className="text-xl font-black uppercase tracking-tight text-black mt-1 font-mono">
            {problem.title}
          </h2>
        </div>

        {/* Resource limits */}
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
          <div className="flex items-center gap-1 bg-white border border-black px-2 py-1 brutal-shadow-sm">
            <Clock className="w-3 h-3 text-stone-600" />
            <span>{problem.timeLimitSec}s</span>
          </div>
          <div className="flex items-center gap-1 bg-white border border-black px-2 py-1 brutal-shadow-sm">
            <HardDrive className="w-3 h-3 text-stone-600" />
            <span>{problem.memoryLimitMb}MB</span>
          </div>
        </div>
      </div>

      {/* Pane Segmented Tab Control */}
      <div className="flex border-b-2 border-black bg-white px-3 pt-2 gap-2 text-xs font-mono font-black">
        <button
          onClick={() => setActiveTab('DESCRIPTION')}
          className={`pb-2 px-3 border-b-2 uppercase transition-all ${
            activeTab === 'DESCRIPTION'
              ? 'border-black text-black bg-[#DFFF4F]'
              : 'border-transparent text-stone-600 hover:text-black'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 inline mr-1" />
          DESCRIPTION
        </button>
        <button
          onClick={() => setActiveTab('TEST_CASES')}
          className={`pb-2 px-3 border-b-2 uppercase transition-all ${
            activeTab === 'TEST_CASES'
              ? 'border-black text-black bg-[#DFFF4F]'
              : 'border-transparent text-stone-600 hover:text-black'
          }`}
        >
          <Code2 className="w-3.5 h-3.5 inline mr-1" />
          SAMPLE CASES ({problem.sampleCases?.length || 0})
        </button>
      </div>

      {/* Pane Body */}
      <div className="p-4 sm:p-5 overflow-y-auto flex-1 font-mono text-xs sm:text-sm text-stone-900 space-y-4">
        {activeTab === 'DESCRIPTION' ? (
          <div className="space-y-4 leading-relaxed whitespace-pre-line">
            {problem.description}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-[11px] text-stone-600 font-bold uppercase">
              PUBLIC TEST CASSETTES // VERIFY BEHAVIOR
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
                  className="border-2 border-black bg-[#FAF7EE] p-3 brutal-shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-black/15 pb-1 text-[11px] font-bold">
                    <span className="text-black bg-[#BAE6FD] px-1.5 py-0.5 border border-black uppercase">
                      SAMPLE CASE {idx + 1}
                    </span>
                    <button
                      onClick={() => copyToClipboard(inputStr, idx)}
                      className="flex items-center gap-1 hover:text-stone-600 uppercase text-[10px]"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <CheckCircle className="w-3 h-3 text-green-700" />
                          <span className="text-green-700">COPIED</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>COPY INPUT</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <span className="text-[10px] text-stone-500 font-bold uppercase">
                      INPUT:
                    </span>
                    <pre className="bg-white border border-black p-2 mt-1 font-mono text-[11px] overflow-x-auto">
                      {inputStr}
                    </pre>
                  </div>

                  <div>
                    <span className="text-[10px] text-stone-500 font-bold uppercase">
                      EXPECTED OUTPUT:
                    </span>
                    <pre className="bg-white border border-black p-2 mt-1 font-mono text-[11px] overflow-x-auto">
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
