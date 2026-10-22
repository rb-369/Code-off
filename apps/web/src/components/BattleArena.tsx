'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ProblemData, SubmissionResult, OpponentTelemetry } from '@code-off/shared';
import { AlertTriangle, X } from 'lucide-react';
import { OpponentHUD } from './OpponentHUD';
import { ProblemPane } from './ProblemPane';
import { CodeEditor, SUPPORTED_LANGUAGES, LanguageOption } from './CodeEditor';
import { TestConsole } from './TestConsole';
import { CONFIG_SUBMISSION_COOLDOWN_SEC } from '@code-off/shared';

interface BattleArenaProps {
  myUsername: string;
  myTrophies: number;
  myMmr: number;
  myPassedCount: number;
  myTotalCount: number;
  myStrikes: number;
  opponentUsername: string;
  opponentTrophies: number;
  opponentMmr: number;
  opponentTelemetry: OpponentTelemetry;
  startedAt: number;
  deadlineAt: number;
  timeLimitSec: number;
  isRanked: boolean;
  problem: ProblemData;
  latestSubmission: SubmissionResult | null;
  socketError?: string | null;
  onClearSocketError?: () => void;
  onSubmit: (languageId: number, code: string) => void;
  onTyping: (isTyping: boolean) => void;
  onExternalPaste: (text: string) => void;
  onWindowBlur: () => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  myUsername,
  myTrophies,
  myMmr,
  myPassedCount,
  myTotalCount,
  myStrikes,
  opponentUsername,
  opponentTrophies,
  opponentMmr,
  opponentTelemetry,
  startedAt,
  deadlineAt,
  timeLimitSec,
  isRanked,
  problem,
  latestSubmission,
  socketError,
  onClearSocketError,
  onSubmit,
  onTyping,
  onExternalPaste,
  onWindowBlur,
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(
    SUPPORTED_LANGUAGES[0] // Python 3
  );

  const [code, setCode] = useState<string>(() => {
    return (problem as any)[selectedLanguage.starterKey] || problem.starterPython || '';
  });

  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [submissionTimeoutWarning, setSubmissionTimeoutWarning] = useState<string | null>(null);
  const submissionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // When problem or language changes, update starter code
  useEffect(() => {
    const starter = (problem as any)[selectedLanguage.starterKey] || '';
    setCode(starter);
  }, [problem, selectedLanguage]);

  // Handle cooldown countdown
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const interval = setInterval(() => {
      setCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownSec]);

  // When a new submission result arrives, clear fallback timer and turn off evaluating flag
  useEffect(() => {
    if (latestSubmission) {
      if (submissionTimeoutRef.current) {
        clearTimeout(submissionTimeoutRef.current);
        submissionTimeoutRef.current = null;
      }
      setIsEvaluating(false);
      setSubmissionTimeoutWarning(null);
    }
  }, [latestSubmission]);

  // When socket surfaces an authoritative error event, unlock evaluation state
  useEffect(() => {
    if (socketError) {
      if (submissionTimeoutRef.current) {
        clearTimeout(submissionTimeoutRef.current);
        submissionTimeoutRef.current = null;
      }
      setIsEvaluating(false);
    }
  }, [socketError]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (submissionTimeoutRef.current) {
        clearTimeout(submissionTimeoutRef.current);
      }
    };
  }, []);

  const handleSubmit = () => {
    if (cooldownSec > 0 || isEvaluating) return;
    setIsEvaluating(true);
    setSubmissionTimeoutWarning(null);
    setCooldownSec(CONFIG_SUBMISSION_COOLDOWN_SEC || 5);
    onSubmit(selectedLanguage.id, code);

    // 15-second safety fallback timer to prevent deadlock lockout
    if (submissionTimeoutRef.current) {
      clearTimeout(submissionTimeoutRef.current);
    }
    submissionTimeoutRef.current = setTimeout(() => {
      setIsEvaluating(false);
      setSubmissionTimeoutWarning(
        'Submission evaluation timed out after 15s. Safety lockout released — please verify connection and retry.'
      );
    }, 15000);
  };

  const handleRunSampleTests = () => {
    handleSubmit();
  };

  return (
    <div className="space-y-4">
      {/* 1. Top Fog-of-War Opponent HUD */}
      <OpponentHUD
        myUsername={myUsername}
        myTrophies={myTrophies}
        myMmr={myMmr}
        myPassedCount={myPassedCount}
        myTotalCount={myTotalCount}
        myStrikes={myStrikes}
        opponentUsername={opponentUsername}
        opponentTrophies={opponentTrophies}
        opponentMmr={opponentMmr}
        opponentTelemetry={opponentTelemetry}
        startedAt={startedAt}
        deadlineAt={deadlineAt}
        timeLimitSec={timeLimitSec}
        isRanked={isRanked}
      />

      {/* Fallback Warning / Engine Error Banner */}
      {(submissionTimeoutWarning || socketError) && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3.5 flex items-center justify-between text-xs font-mono font-bold text-rose-300 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{submissionTimeoutWarning || `[ENGINE ERROR] ${socketError}`}</span>
          </div>
          <button
            onClick={() => {
              setSubmissionTimeoutWarning(null);
              onClearSocketError?.();
            }}
            className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] uppercase cursor-pointer hover:bg-rose-500/30 transition-colors"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* 2. Split-Pane Arena (Problem Left vs Code & Console Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Problem Statement (5/12 cols on desktop) */}
        <div className="lg:col-span-5 h-[620px] lg:h-[750px]">
          <ProblemPane problem={problem} />
        </div>

        {/* Right Column: Code Editor & Docked Test Console (7/12 cols on desktop) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <div className="h-[430px] lg:h-[480px]">
            <CodeEditor
              problem={problem}
              code={code}
              selectedLanguage={selectedLanguage}
              onChangeLanguage={setSelectedLanguage}
              onChangeCode={setCode}
              onTyping={onTyping}
              onExternalPaste={onExternalPaste}
              onWindowBlur={onWindowBlur}
            />
          </div>

          <div>
            <TestConsole
              onRunSampleTests={handleRunSampleTests}
              onSubmitSolution={handleSubmit}
              latestSubmission={latestSubmission}
              isEvaluating={isEvaluating}
              cooldownSec={cooldownSec}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
