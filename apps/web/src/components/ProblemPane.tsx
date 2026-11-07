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
        return <span className="pill-badge badge-sky font-bold">Easy</span>;
      case 'MEDIUM':
        return <span className="pill-badge badge-gold font-bold">Medium</span>;
      case 'HARD':
        return <span className="pill-badge badge-orange font-bold">Hard</span>;
      default:
        return <span className="pill-badge badge-neutral font-bold">{diff}</span>;
    }
  };

  return (
    <div className="premium-card flex flex-col h-full overflow-hidden">
      {/* Problem Header */}
      <div className="p-4 border-b border-rule bg-paper-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted bg-paper-3 border border-rule px-2.5 py-0.5 rounded-pill font-bold">
              Problem specification
            </span>
            {getDifficultyBadge(problem.difficulty)}
          </div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-ink mt-1">
            {problem.title}
          </h2>
        </div>

        {/* Resource limits */}
        <div className="flex items-center gap-2 text-xs text-ink-muted font-bold">
          <div className="flex items-center gap-1.5 bg-paper-3 border border-rule px-3 py-1 rounded-pill">
            <Clock className="w-3 h-3 text-ink-muted" />
            <span><span className="telemetry-num">{problem.timeLimitSec}</span>s limit</span>
          </div>
          <div className="flex items-center gap-1.5 bg-paper-3 border border-rule px-3 py-1 rounded-pill">
            <HardDrive className="w-3 h-3 text-ink-muted" />
            <span><span className="telemetry-num">{problem.memoryLimitMb}</span>MB ram</span>
          </div>
        </div>
      </div>

      {/* Pane Segmented Tab Control */}
      <div className="flex border-b border-rule bg-paper-subtle px-4 pt-2 gap-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('DESCRIPTION')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-[8px] border-t border-x transition-colors ${
            activeTab === 'DESCRIPTION'
              ? 'border-rule bg-paper-2 text-ink border-b-2 border-b-accent'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Description</span>
        </button>
        <button
          onClick={() => setActiveTab('TEST_CASES')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-[8px] border-t border-x transition-colors ${
            activeTab === 'TEST_CASES'
              ? 'border-rule bg-paper-2 text-ink border-b-2 border-b-accent'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>Sample cases (<span className="telemetry-num">{problem.sampleCases?.length || 0}</span>)</span>
        </button>
      </div>

      {/* Pane Body */}
      <div className="p-4 sm:p-5 overflow-y-auto flex-1 text-sm text-ink-2 space-y-4 leading-relaxed">
        {activeTab === 'DESCRIPTION' ? (
          <div className="space-y-4">
            <div className="prose prose-invert max-w-none text-ink-2 leading-relaxed font-normal whitespace-pre-line text-xs sm:text-sm">
              {problem.description}
            </div>

            {/* Quick Sample Preview Card */}
            {problem.sampleCases && problem.sampleCases.length > 0 && (
              <div className="mt-5 pt-4 border-t border-rule">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="text-xs font-bold text-ink flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-accent" />
                    Example 1
                  </h4>
                  <button
                    onClick={() => setActiveTab('TEST_CASES')}
                    className="text-xs text-accent hover:underline font-bold"
                  >
                    View all {problem.sampleCases.length} examples
                  </button>
                </div>

                <div className="bg-paper-3 border border-rule rounded-[2px] p-3 space-y-2 text-xs">
                  <div>
                    <span className="text-xs text-ink-muted block mb-1 font-bold">
                      Input:
                    </span>
                    <pre className="bg-paper border border-rule rounded-[2px] p-2 overflow-x-auto text-ink font-mono text-xs">
                      {typeof problem.sampleCases[0].input === 'object'
                        ? JSON.stringify(problem.sampleCases[0].input, null, 2)
                        : String(problem.sampleCases[0].input)}
                    </pre>
                  </div>
                  <div>
                    <span className="text-xs text-ink-muted block mb-1 font-bold">
                      Expected output:
                    </span>
                    <pre className="bg-paper border border-rule rounded-[2px] p-2 overflow-x-auto text-accent2 font-mono text-xs font-bold">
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
          <div className="space-y-3.5">
            <div className="flex items-center justify-between text-xs text-ink-muted font-bold">
              <span>Public sample test cases</span>
              <span>Input & expected output</span>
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
                  className="border border-rule bg-paper-3 rounded-[2px] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-rule pb-2">
                    <span className="text-xs font-bold text-accent">
                      Case <span className="telemetry-num font-mono">#{idx + 1}</span>
                    </span>
                    <button
                      onClick={() => copyToClipboard(inputStr, idx)}
                      className="flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] bg-paper hover:bg-paper-2 text-xs text-ink-2 border border-rule transition-colors"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <CheckCircle className="w-3 h-3 text-accent2" />
                          <span className="text-accent2 text-xs font-bold">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-ink-muted" />
                          <span className="text-xs font-medium">Copy input</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <span className="text-xs text-ink-muted block mb-1 font-bold">
                      Input arguments:
                    </span>
                    <pre className="bg-paper border border-rule rounded-[2px] p-2 font-mono text-xs overflow-x-auto text-ink">
                      {inputStr}
                    </pre>
                  </div>

                  <div>
                    <span className="text-xs text-ink-muted block mb-1 font-bold">
                      Expected output:
                    </span>
                    <pre className="bg-paper border border-rule rounded-[2px] p-2 font-mono text-xs overflow-x-auto text-accent2 font-bold">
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