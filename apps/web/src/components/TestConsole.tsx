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
          <span className="cyber-badge cyber-badge-emerald shadow-[0_0_12px_rgba(16,185,129,0.3)]">
            <CheckCircle2 className="w-4 h-4" />
            ACCEPTED (100% PASSED)
          </span>
        );
      case SubmissionStatus.WRONG_ANSWER:
      case 41:
        return (
          <span className="cyber-badge cyber-badge-crimson shadow-[0_0_12px_rgba(255,42,95,0.3)]">
            <XCircle className="w-4 h-4" />
            WRONG ANSWER
          </span>
        );
      case SubmissionStatus.TIME_LIMIT_EXCEEDED:
      case 42:
        return (
          <span className="cyber-badge cyber-badge-crimson">
            <Clock className="w-4 h-4" />
            TIME LIMIT EXCEEDED
          </span>
        );
      case SubmissionStatus.COMPILATION_ERROR:
      case 44:
        return (
          <span className="cyber-badge cyber-badge-gold">
            <AlertOctagon className="w-4 h-4" />
            COMPILATION ERROR
          </span>
        );
      case SubmissionStatus.RUNNING:
      case SubmissionStatus.QUEUED:
        return (
          <span className="cyber-badge cyber-badge-cyan animate-pulse">
            <Cpu className="w-4 h-4 animate-spin" />
            SANDBOX EVALUATION IN FLIGHT...
          </span>
        );
      default:
        return (
          <span className="cyber-badge cyber-badge-purple">
            STATUS: {String(status)}
          </span>
        );
    }
  };

  const totalCount = latestSubmission?.totalCount || 0;
  const passedCount = latestSubmission?.passedCount || 0;

  return (
    <div className="cyber-card overflow-hidden bg-[#0F141F]">
      {/* Console Top Action Bar */}
      <div className="p-3 sm:p-4 bg-[#0B0F19] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 font-mono font-bold text-xs uppercase tracking-wider text-slate-300 hover:text-cyan-400 transition-colors"
          >
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>DIAGNOSTIC CONSOLE</span>
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          {latestSubmission && getStatusBadge(latestSubmission.status)}
        </div>

        {/* Action Buttons: Run & Submit */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={onRunSampleTests}
            disabled={isEvaluating}
            className="cyber-btn cyber-btn-glass text-xs !py-2 !px-4 disabled:opacity-40 flex items-center gap-1.5 font-mono"
          >
            <Play className="w-3.5 h-3.5 fill-current text-cyan-400" />
            <span>RUN TESTS</span>
          </button>

          <button
            onClick={onSubmitSolution}
            disabled={isEvaluating || cooldownSec > 0}
            className="cyber-btn cyber-btn-cyan text-xs !py-2 !px-5 disabled:opacity-40 flex items-center gap-2 font-mono font-black"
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
        <div className="p-4 sm:p-5 bg-[#080A0F] text-xs space-y-4">
          {latestSubmission ? (
            <div className="space-y-4 font-mono">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#121620] border border-white/10 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Passed Tests
                  </span>
                  <span className="text-base font-black text-white mt-0.5 block">
                    {latestSubmission.passedCount} / {latestSubmission.totalCount}
                  </span>
                </div>

                <div className="bg-[#121620] border border-white/10 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Execution Time
                  </span>
                  <span className="text-base font-black text-cyan-400 mt-0.5 block">
                    {latestSubmission.runtimeSec !== undefined && latestSubmission.runtimeSec !== null
                      ? `${Math.round(latestSubmission.runtimeSec * 1000)} ms`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-[#121620] border border-white/10 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    Memory Peak
                  </span>
                  <span className="text-base font-black text-slate-200 mt-0.5 block">
                    {latestSubmission.memoryKb
                      ? `${Math.round(latestSubmission.memoryKb / 1024)} MB`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-[#121620] border border-white/10 rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                    First Failure
                  </span>
                  <span className="text-base font-black mt-0.5 block">
                    {latestSubmission.failedCaseIndex !== null &&
                    latestSubmission.failedCaseIndex !== undefined ? (
                      <span className="text-rose-400">Case #{latestSubmission.failedCaseIndex}</span>
                    ) : (
                      <span className="text-emerald-400">All Passed ✓</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Visual Test Case Badges */}
              {totalCount > 0 && (
                <div className="bg-[#121620] border border-white/10 rounded-lg p-3 space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tight block">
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
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.2)]'
                              : isFailedFirst
                              ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 font-black shadow-[0_0_8px_rgba(255,42,95,0.3)]'
                              : 'bg-white/5 border-white/5 text-slate-600'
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
                <div className="border border-rose-500/30 rounded-lg bg-black p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-rose-400 pb-1.5 border-b border-rose-500/20">
                    <AlertOctagon className="w-4 h-4" />
                    <span>Compiler Trace & Diagnostics:</span>
                  </div>
                  <pre className="font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed text-rose-300">
                    {latestSubmission.compilerOutput}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="text-slate-500 flex items-center gap-3 py-3">
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                <Terminal className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <p className="font-bold text-slate-200 text-xs sm:text-sm">
                  Ready to test your algorithm.
                </p>
                <p className="text-slate-500 text-xs mt-0.5">
                  Click <strong className="text-slate-300 font-mono">&quot;RUN TESTS&quot;</strong> to evaluate against sample cases, or <strong className="text-cyan-400 font-mono">&quot;SUBMIT SOLUTION&quot;</strong> to verify against the authoritative hidden test suite.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
