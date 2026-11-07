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
          <span className="pill-badge badge-sky flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Accepted (100% passed)</span>
          </span>
        );
      case SubmissionStatus.WRONG_ANSWER:
      case 41:
        return (
          <span className="pill-badge badge-orange flex items-center gap-1.5 font-bold">
            <XCircle className="w-3.5 h-3.5" />
            <span>Wrong answer</span>
          </span>
        );
      case SubmissionStatus.TIME_LIMIT_EXCEEDED:
      case 42:
        return (
          <span className="pill-badge badge-orange flex items-center gap-1.5 font-bold">
            <Clock className="w-3.5 h-3.5" />
            <span>Time limit exceeded</span>
          </span>
        );
      case SubmissionStatus.COMPILATION_ERROR:
      case 44:
        return (
          <span className="pill-badge badge-orange flex items-center gap-1.5 font-bold">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Compilation error</span>
          </span>
        );
      case SubmissionStatus.JUDGE_ERROR:
      case 45:
        return (
          <span className="pill-badge badge-orange flex items-center gap-1.5 font-bold">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Execution engine alert</span>
          </span>
        );
      case SubmissionStatus.RUNNING:
      case SubmissionStatus.QUEUED:
        return (
          <span className="pill-badge badge-sky animate-pulse flex items-center gap-1.5 font-bold">
            <Cpu className="w-3.5 h-3.5 animate-spin" />
            <span>Evaluating submission…</span>
          </span>
        );
      default:
        return (
          <span className="pill-badge badge-neutral font-bold">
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
      <div className="p-3 bg-paper-2 border-b border-rule flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 text-xs font-bold text-ink hover:text-accent transition-colors"
          >
            <Layers className="w-4 h-4 text-accent2" />
            <span className="text-xs font-bold">Submission diagnostics</span>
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
            className="btn-secondary !text-xs !py-2 !px-4 disabled:opacity-40 flex items-center gap-1.5 font-bold"
          >
            <Play className="w-3.5 h-3.5 fill-current text-ink-muted" />
            <span>Run sample tests</span>
          </button>

          <button
            onClick={onSubmitSolution}
            disabled={isEvaluating || cooldownSec > 0}
            className="btn-primary !text-xs !py-2 !px-5 disabled:opacity-40 flex items-center gap-1.5 font-bold"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {cooldownSec > 0
                ? `Cooldown (${cooldownSec}s)`
                : isEvaluating
                ? 'Evaluating…'
                : 'Submit solution'}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Console Body */}
      {isExpanded && (
        <div className="p-4 bg-paper text-xs space-y-4">
          {latestSubmission ? (
            <div className="space-y-4">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-paper-2 border border-rule rounded-[12px] p-3 shadow-sm">
                  <span className="text-xs text-ink-muted block font-bold">
                    Passed test cases
                  </span>
                  <span className="text-sm sm:text-base font-bold text-ink mt-0.5 block">
                    <span className="telemetry-num">{latestSubmission.passedCount}</span> / <span className="telemetry-num">{latestSubmission.totalCount}</span>
                  </span>
                </div>

                <div className="bg-paper-2 border border-rule rounded-[12px] p-3 shadow-sm">
                  <span className="text-xs text-ink-muted block font-bold">
                    Execution runtime
                  </span>
                  <span className="text-sm sm:text-base font-bold text-accent2 mt-0.5 block">
                    {latestSubmission.runtimeSec !== undefined && latestSubmission.runtimeSec !== null ? (
                      <span><span className="telemetry-num font-mono">{Math.round(latestSubmission.runtimeSec * 1000)}</span> ms</span>
                    ) : (
                      'N/A'
                    )}
                  </span>
                </div>

                <div className="bg-paper-2 border border-rule rounded-[12px] p-3 shadow-sm">
                  <span className="text-xs text-ink-muted block font-bold">
                    Memory consumed
                  </span>
                  <span className="text-sm sm:text-base font-bold text-ink-2 mt-0.5 block">
                    {latestSubmission.memoryKb ? (
                      <span><span className="telemetry-num font-mono">{Math.round(latestSubmission.memoryKb / 1024)}</span> MB</span>
                    ) : (
                      'N/A'
                    )}
                  </span>
                </div>

                <div className="bg-paper-2 border border-rule rounded-[12px] p-3 shadow-sm">
                  <span className="text-xs text-ink-muted block font-bold">
                    Failure assertion
                  </span>
                  <span className="text-sm sm:text-base font-bold mt-0.5 block">
                    {latestSubmission.failedCaseIndex !== null &&
                    latestSubmission.failedCaseIndex !== undefined ? (
                      <span className="text-status-error font-bold">Failed on case <span className="telemetry-num font-mono">#{latestSubmission.failedCaseIndex}</span></span>
                    ) : (
                      <span className="text-status-success font-bold">100% Passed ✓</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Visual Test Case Badges */}
              {totalCount > 0 && (
                <div className="bg-paper-2 border border-rule rounded-[12px] p-3.5 space-y-2.5 shadow-sm">
                  <div className="flex items-center justify-between text-xs text-ink-muted font-bold">
                    <span>Test assertion breakdown</span>
                    <span><span className="telemetry-num">{passedCount}</span> passed of <span className="telemetry-num">{totalCount}</span></span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: totalCount }).map((_, i) => {
                      const caseNum = i + 1;
                      const isPass = caseNum <= passedCount;
                      const isFailedFirst = latestSubmission.failedCaseIndex === caseNum;

                      return (
                        <div
                          key={i}
                          className={`px-2.5 py-1 rounded-[6px] border text-xs font-mono font-bold flex items-center gap-1.5 transition-colors ${
                            isPass
                              ? 'bg-accent2/15 border-accent2 text-accent2'
                              : isFailedFirst
                              ? 'bg-status-error/15 border-status-error text-status-error'
                              : 'bg-paper-3 border-rule text-ink-muted'
                          }`}
                        >
                          <span>#{caseNum}</span>
                          <span>{isPass ? '✓' : isFailedFirst ? '✕' : '–'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compiler Error / Diagnostics Box */}
              {latestSubmission.compilerOutput && (
                <div className="border border-status-error/30 rounded-[12px] bg-status-error/5 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-status-error font-bold">
                    <AlertOctagon className="w-4 h-4 shrink-0" />
                    <span>Compiler diagnostic trace:</span>
                  </div>
                  <pre className="font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed text-ink bg-paper p-3.5 rounded-[8px] border border-rule shadow-inner">
                    {latestSubmission.compilerOutput}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="text-ink-muted flex items-center gap-3 py-2">
              <Terminal className="w-4 h-4 text-accent2 shrink-0" />
              <p className="text-xs text-ink-muted">
                Duel execution engine ready. Test against sample cases with <strong className="text-ink-2">&quot;Run sample tests&quot;</strong>, or submit for authoritative scoring with <strong className="text-accent">&quot;Submit solution&quot;</strong>.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};