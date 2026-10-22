'use client';

import React, { useState } from 'react';
import {
  Play,
  Send,
  CheckCircle2,
  XCircle,
  AlertOctagon,
  Clock,
  Cpu,
  Layers,
  ChevronDown,
  ChevronUp,
  Terminal,
  Zap,
} from 'lucide-react';
import { SubmissionResult, SubmissionStatus } from '@code-off/shared';

interface TestConsoleProps {
  onRunSampleTests: () => void;
  onSubmitSolution: () => void;
  latestSubmission: SubmissionResult | null;
  isEvaluating: boolean;
  cooldownSec: number;
}

export const TestConsole: React.FC<TestConsoleProps> = ({
  onRunSampleTests,
  onSubmitSolution,
  latestSubmission,
  isEvaluating,
  cooldownSec,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const getStatusBadge = (status: SubmissionStatus | number) => {
    switch (status) {
      case SubmissionStatus.ACCEPTED:
      case 40:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#BBF7D0] text-emerald-950 border-2 border-black">
            <CheckCircle2 className="w-4 h-4 text-emerald-800" />
            ACCEPTED (100% PASSED)
          </span>
        );
      case SubmissionStatus.WRONG_ANSWER:
      case 41:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#FFB7D5] text-rose-950 border-2 border-black">
            <XCircle className="w-4 h-4 text-rose-800" />
            WRONG ANSWER
          </span>
        );
      case SubmissionStatus.TIME_LIMIT_EXCEEDED:
      case 42:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#FFB7D5] text-rose-950 border-2 border-black">
            <Clock className="w-4 h-4 text-rose-800" />
            TIME LIMIT EXCEEDED
          </span>
        );
      case SubmissionStatus.COMPILATION_ERROR:
      case 44:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-black text-[#FFB7D5] border-2 border-black">
            <AlertOctagon className="w-4 h-4 text-[#FFB7D5]" />
            COMPILATION ERROR
          </span>
        );
      case SubmissionStatus.RUNNING:
      case SubmissionStatus.QUEUED:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#DFFF4F] text-black border-2 border-black animate-pulse">
            <Cpu className="w-4 h-4 text-black animate-spin" />
            RUNNING IN SANDBOX...
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#BAE6FD] text-blue-950 border-2 border-black">
            STATUS: {String(status)}
          </span>
        );
    }
  };

  const totalCount = latestSubmission?.totalCount || 0;
  const passedCount = latestSubmission?.passedCount || 0;

  return (
    <div className="bg-white border-2 border-black brutal-shadow rounded-xl overflow-hidden transition-all">
      {/* Console Top Action Bar */}
      <div className="p-3 sm:p-4 bg-[#FAF7EE] border-b-2 border-black flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider text-stone-800 hover:text-black"
          >
            <Layers className="w-4 h-4 text-stone-600" />
            <span>Test Console</span>
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>
          {latestSubmission && getStatusBadge(latestSubmission.status)}
        </div>

        {/* Action Buttons: Run & Submit */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={onRunSampleTests}
            disabled={isEvaluating}
            className="brutal-btn brutal-btn-white text-xs !py-2 !px-3.5 brutal-shadow-sm disabled:opacity-50 flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-black" />
            <span>RUN TESTS</span>
          </button>

          <button
            onClick={onSubmitSolution}
            disabled={isEvaluating || cooldownSec > 0}
            className="brutal-btn brutal-btn-yellow text-xs !py-2 !px-4.5 brutal-shadow-sm disabled:opacity-50 flex items-center gap-2 font-black"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {cooldownSec > 0
                ? `COOLDOWN (${cooldownSec}s)`
                : isEvaluating
                ? 'EVALUATING...'
                : 'SUBMIT SOLUTION'}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Console Body */}
      {isExpanded && (
        <div className="p-4 sm:p-5 bg-stone-50 text-xs space-y-4">
          {latestSubmission ? (
            <div className="space-y-4">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border-2 border-black rounded-lg p-2.5 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">
                    Passed Tests
                  </span>
                  <span className="text-base font-black text-black font-mono">
                    {latestSubmission.passedCount} / {latestSubmission.totalCount}
                  </span>
                </div>

                <div className="bg-white border-2 border-black rounded-lg p-2.5 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">
                    Execution Time
                  </span>
                  <span className="text-base font-black text-black font-mono">
                    {latestSubmission.runtimeSec !== undefined && latestSubmission.runtimeSec !== null
                      ? `${Math.round(latestSubmission.runtimeSec * 1000)} ms`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-white border-2 border-black rounded-lg p-2.5 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">
                    Memory Peak
                  </span>
                  <span className="text-base font-black text-black font-mono">
                    {latestSubmission.memoryKb
                      ? `${Math.round(latestSubmission.memoryKb / 1024)} MB`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-white border-2 border-black rounded-lg p-2.5 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase tracking-wider block">
                    First Failure
                  </span>
                  <span className="text-base font-black font-mono">
                    {latestSubmission.failedCaseIndex !== null &&
                    latestSubmission.failedCaseIndex !== undefined ? (
                      <span className="text-rose-600">Case #{latestSubmission.failedCaseIndex}</span>
                    ) : (
                      <span className="text-emerald-600">All Passed ✅</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Visual Test Case Badges (Visual progress bar across test cases) */}
              {totalCount > 0 && (
                <div className="bg-white border-2 border-black rounded-lg p-3 space-y-2">
                  <span className="text-[11px] font-bold text-stone-600 uppercase tracking-tight block">
                    Test Case Breakdown:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: totalCount }).map((_, i) => {
                      const caseNum = i + 1;
                      const isPass = caseNum <= passedCount;
                      const isFailedFirst = latestSubmission.failedCaseIndex === caseNum;

                      return (
                        <div
                          key={i}
                          className={`px-2 py-1 rounded border text-[11px] font-mono font-bold flex items-center gap-1 ${
                            isPass
                              ? 'bg-[#BBF7D0] border-emerald-700 text-emerald-950'
                              : isFailedFirst
                              ? 'bg-[#FFB7D5] border-rose-700 text-rose-950 font-black'
                              : 'bg-stone-100 border-stone-300 text-stone-400'
                          }`}
                        >
                          <span>#{caseNum}</span>
                          <span>{isPass ? '✓' : isFailedFirst ? '✗' : '–'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compiler Error / Diagnostics Box */}
              {latestSubmission.compilerOutput && (
                <div className="border-2 border-black rounded-lg bg-black text-[#FFB7D5] p-3.5 brutal-shadow-sm space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-white pb-1.5 border-b border-white/20">
                    <AlertOctagon className="w-4 h-4 text-[#FFB7D5]" />
                    <span>Compiler Diagnostics / Error Trace:</span>
                  </div>
                  <pre className="font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed text-[#FFB7D5]">
                    {latestSubmission.compilerOutput}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="text-stone-500 flex items-center gap-3 py-3">
              <div className="w-8 h-8 rounded-full bg-white border-2 border-black flex items-center justify-center shrink-0">
                <Terminal className="w-4 h-4 text-stone-700" />
              </div>
              <div>
                <p className="font-bold text-stone-800 text-xs sm:text-sm">
                  Ready to test your algorithm.
                </p>
                <p className="text-stone-500 text-xs">
                  Click <strong className="text-black font-black">&quot;RUN TESTS&quot;</strong> to evaluate against sample cases, or <strong className="text-black font-black">&quot;SUBMIT SOLUTION&quot;</strong> to run the full hidden test suite.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
