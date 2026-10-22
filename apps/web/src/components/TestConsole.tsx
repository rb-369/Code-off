'use client';

import React, { useState, useEffect } from 'react';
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
          <span className="brutal-badge brutal-badge-green text-xs font-black">
            <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
            ACCEPTED (100% PASSED)
          </span>
        );
      case SubmissionStatus.WRONG_ANSWER:
      case 41:
        return (
          <span className="brutal-badge brutal-badge-pink text-xs font-black">
            <XCircle className="w-3.5 h-3.5 inline mr-1" />
            WRONG ANSWER
          </span>
        );
      case SubmissionStatus.TIME_LIMIT_EXCEEDED:
      case 42:
        return (
          <span className="brutal-badge brutal-badge-pink text-xs font-black">
            <Clock className="w-3.5 h-3.5 inline mr-1" />
            TIME LIMIT EXCEEDED
          </span>
        );
      case SubmissionStatus.COMPILATION_ERROR:
      case 44:
        return (
          <span className="brutal-badge bg-black text-[#FFB7D5] border-black text-xs font-black">
            <AlertOctagon className="w-3.5 h-3.5 inline mr-1" />
            COMPILATION ERROR
          </span>
        );
      case SubmissionStatus.RUNNING:
      case SubmissionStatus.QUEUED:
        return (
          <span className="brutal-badge brutal-badge-yellow text-xs font-black animate-pulse">
            <Cpu className="w-3.5 h-3.5 inline mr-1" />
            EVALUATING IN SANDBOX...
          </span>
        );
      default:
        return (
          <span className="brutal-badge brutal-badge-blue text-xs font-black">
            STATUS: {String(status)}
          </span>
        );
    }
  };

  return (
    <div className="bg-white border-2 border-black brutal-shadow">
      {/* Console Top Action Bar */}
      <div className="p-3 bg-[#FAF7EE] border-b-2 border-black flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 font-mono font-black text-xs uppercase hover:text-stone-600"
          >
            <Layers className="w-4 h-4" />
            <span>DIAGNOSTIC TEST CONSOLE</span>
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
            className="brutal-btn brutal-btn-white text-xs brutal-shadow-sm disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-black" />
            <span>RUN TESTS</span>
          </button>

          <button
            onClick={onSubmitSolution}
            disabled={isEvaluating || cooldownSec > 0}
            className="brutal-btn brutal-btn-yellow text-xs brutal-shadow-sm disabled:opacity-50 relative"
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
        <div className="p-4 bg-stone-50 font-mono text-xs space-y-3">
          {latestSubmission ? (
            <div className="space-y-3">
              {/* Telemetry Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="bg-white border border-black p-2 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase block">
                    TESTS PASSED
                  </span>
                  <span className="text-sm font-black text-black">
                    {latestSubmission.passedCount} / {latestSubmission.totalCount}
                  </span>
                </div>

                <div className="bg-white border border-black p-2 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase block">
                    RUNTIME
                  </span>
                  <span className="text-sm font-black text-black">
                    {latestSubmission.runtimeSec !== undefined && latestSubmission.runtimeSec !== null
                      ? `${Math.round(latestSubmission.runtimeSec * 1000)} ms`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-white border border-black p-2 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase block">
                    MEMORY
                  </span>
                  <span className="text-sm font-black text-black">
                    {latestSubmission.memoryKb
                      ? `${Math.round(latestSubmission.memoryKb / 1024)} MB`
                      : 'N/A'}
                  </span>
                </div>

                <div className="bg-white border border-black p-2 brutal-shadow-sm">
                  <span className="text-[10px] text-stone-500 font-bold uppercase block">
                    FAIL POINT
                  </span>
                  <span className="text-sm font-black text-black">
                    {latestSubmission.failedCaseIndex !== null &&
                    latestSubmission.failedCaseIndex !== undefined
                      ? `Case #${latestSubmission.failedCaseIndex + 1}`
                      : 'None (Clean)'}
                  </span>
                </div>
              </div>

              {/* Compiler Error / Diagnostics Box */}
              {latestSubmission.compilerOutput && (
                <div className="border-2 border-black bg-black text-[#FFB7D5] p-3 brutal-shadow-sm space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-white pb-1 border-b border-white/20">
                    <AlertOctagon className="w-3.5 h-3.5 text-[#FFB7D5]" />
                    <span>SANITIZED COMPILER DIAGNOSTIC OUTPUT</span>
                  </div>
                  <pre className="font-mono text-[11px] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {latestSubmission.compilerOutput}
                  </pre>
                </div>
              )}
            </div>
          ) : (
            <div className="text-stone-500 italic flex items-center gap-2 py-2">
              <Terminal className="w-4 h-4" />
              <span>
                Ready to execute. Click &quot;RUN TESTS&quot; or &quot;SUBMIT SOLUTION&quot; to test your implementation.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
