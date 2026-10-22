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
          <span className="pill-badge pill-emerald">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Accepted (100% Passed)
          </span>
        );
      case SubmissionStatus.WRONG_ANSWER:
      case 41:
        return (
          <span className="pill-badge pill-rose">
            <XCircle className="w-3.5 h-3.5" />
            Wrong Answer
          </span>
        );
      case SubmissionStatus.TIME_LIMIT_EXCEEDED:
      case 42:
        return (
          <span className="pill-badge pill-rose">
            <Clock className="w-3.5 h-3.5" />
            Time Limit Exceeded
          </span>
        );
      case SubmissionStatus.COMPILATION_ERROR:
      case 44:
        return (
          <span className="pill-badge pill-amber">
            <AlertOctagon className="w-3.5 h-3.5" />
            Compilation Error
          </span>
        );
      case SubmissionStatus.RUNNING:
      case SubmissionStatus.QUEUED:
        return (
          <span className="pill-badge pill-cyan animate-pulse">
            <Cpu className="w-3.5 h-3.5 animate-spin" />
            Evaluating...
          </span>
        );
      default:
        return (
          <span className="pill-badge bg-white/[0.05] text-slate-400">
            Status: {String(status)}
          </span>
        );
    }
  };

  const totalCount = latestSubmission?.totalCount || 0;
  const passedCount = latestSubmission?.passedCount || 0;

  return (
    <div className="premium-card overflow-hidden">
      {/* Console Top Action Bar */}
      <div className="p-3 bg-white/[0.01] border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <Layers className="w-4 h-4 text-slate-400" />
            <span>Diagnostics</span>
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          {latestSubmission && getStatusBadge(latestSubmission.status)}
        </div>

        {/* Action Buttons: Run & Submit */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRunSampleTests}
            disabled={isEvaluating}
            className="btn-secondary !text-xs !py-1.5 !px-3.5 disabled:opacity-40 flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-current text-slate-400" />
            <span>Run Tests</span>
          </button>

          <button
            onClick={onSubmitSolution}
            disabled={isEvaluating || cooldownSec > 0}
            className="btn-primary !text-xs !py-1.5 !px-4 disabled:opacity-40 flex items-center gap-1.5 font-bold"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {cooldownSec > 0
                ? `Cooldown (${cooldownSec}s)`
                : isEvaluating
                ? 'Evaluating...'
                : 'Submit Solution'}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Console Body */}
      {isExpanded && (
        <div className="p-4 bg-black/40 text-xs space-y-4">
          {latestSubmission ? (
            <div className="space-y-4">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white/[0.02] border border-white/[0.06] rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 uppercase font-medium block">
                    Passed Tests
                  </span>
                  <span className="text-sm font-semibold text-white font-mono mt-0.5 block">
                    {latestSubmission.passedCount} / {latestSubmission.totalCount}
                  </span>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.06] rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 uppercase font-medium block">
                    Runtime
                  </span>
                  <span className="text-sm font-semibold text-slate-200 font-mono mt-0.5 block">
                    {latestSubmission.runtimeSec !== undefined && latestSubmission.runtimeSec !== null
                      ? `${Math.round(latestSubmission.runtimeSec * 1000)} ms`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.06] rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 uppercase font-medium block">
                    Memory
                  </span>
                  <span className="text-sm font-semibold text-slate-200 font-mono mt-0.5 block">
                    {latestSubmission.memoryKb
                      ? `${Math.round(latestSubmission.memoryKb / 1024)} MB`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-white/[0.02] border border-white/[0.06] rounded-lg p-2.5">
                  <span className="text-[10px] text-slate-500 uppercase font-medium block">
                    Failure Point
                  </span>
                  <span className="text-sm font-semibold font-mono mt-0.5 block">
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
                <div className="bg-white/[0.015] border border-white/[0.05] rounded-lg p-3 space-y-2">
                  <span className="text-[11px] text-slate-400 font-medium block">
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
                          className={`px-2 py-0.5 rounded border text-[11px] font-mono font-medium flex items-center gap-1 ${
                            isPass
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                              : isFailedFirst
                              ? 'bg-rose-500/20 border-rose-500/30 text-rose-300 font-semibold'
                              : 'bg-white/[0.02] border-white/[0.04] text-slate-600'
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
                <div className="border border-rose-500/20 rounded-lg bg-black/60 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-rose-400 font-medium">
                    <AlertOctagon className="w-3.5 h-3.5" />
                    <span>Compiler Trace:</span>
                  </div>
                  <pre className="font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed text-rose-300/90">
                    {latestSubmission.compilerOutput}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="text-slate-500 flex items-center gap-3 py-2">
              <Terminal className="w-4 h-4 text-slate-400 shrink-0" />
              <p className="text-xs text-slate-400">
                Ready to evaluate. Click <strong className="text-slate-200">&quot;Run Tests&quot;</strong> to test sample cases, or <strong className="text-white">&quot;Submit Solution&quot;</strong> for full evaluation.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
