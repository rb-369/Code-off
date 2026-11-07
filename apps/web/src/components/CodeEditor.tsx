'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { ProblemData } from '@code-off/shared';
import {
  Code2,
  AlertTriangle,
  RotateCcw,
  EyeOff,
  Copy,
  Terminal,
  CheckCircle2,
  Cpu,
} from 'lucide-react';

// Dynamically import Monaco Editor to avoid SSR hydration issues
const Monaco = dynamic(() => import('@monaco-editor/react'), { ssr: false });

export interface LanguageOption {
  id: number;
  name: string;
  monacoLang: string;
  starterKey: 'starterPython' | 'starterJs' | 'starterCpp' | 'starterJava';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { id: 71, name: 'Python 3', monacoLang: 'python', starterKey: 'starterPython' },
  { id: 63, name: 'JavaScript', monacoLang: 'javascript', starterKey: 'starterJs' },
  { id: 54, name: 'C++ 17', monacoLang: 'cpp', starterKey: 'starterCpp' },
  { id: 62, name: 'Java 17', monacoLang: 'java', starterKey: 'starterJava' },
];

interface CodeEditorProps {
  problem: ProblemData;
  code: string;
  selectedLanguage: LanguageOption;
  onChangeLanguage: (lang: LanguageOption) => void;
  onChangeCode: (code: string) => void;
  onTyping: (isTyping: boolean) => void;
  onExternalPaste: (text: string) => void;
  onWindowBlur: () => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  problem,
  code,
  selectedLanguage,
  onChangeLanguage,
  onChangeCode,
  onTyping,
  onExternalPaste,
  onWindowBlur,
}) => {
  // Internal clipboard buffer to detect external pastes
  const internalClipboardRef = useRef<string>('');
  const [blurWarning, setBlurWarning] = useState<boolean>(false);
  const [pasteWarning, setPasteWarning] = useState<string | null>(null);

  // Typing debounce & leading-edge state refs
  const isTypingActiveRef = useRef<boolean>(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Focus / blur telemetry coalescing refs
  const lastBlurTimeRef = useRef<number>(0);
  const focusClearTimerRef = useRef<NodeJS.Timeout | null>(null);
  const editorRef = useRef<any>(null);

  // Focus / Blur anti-cheat tracking with 1000ms cooldown coalescing
  useEffect(() => {
    const triggerBlurEvent = () => {
      const now = Date.now();
      if (now - lastBlurTimeRef.current > 1000) {
        lastBlurTimeRef.current = now;
        setBlurWarning(true);
        onWindowBlur();
      }
    };

    const handleBlur = () => {
      triggerBlurEvent();
    };

    const handleFocus = () => {
      if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
      focusClearTimerRef.current = setTimeout(() => setBlurWarning(false), 3000);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerBlurEvent();
      } else {
        if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
        focusClearTimerRef.current = setTimeout(() => setBlurWarning(false), 3000);
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (focusClearTimerRef.current) clearTimeout(focusClearTimerRef.current);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [onWindowBlur]);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;

    // Track internal copy cuts to prevent false paste detections
    editor.onKeyDown((e: any) => {
      // Cmd/Ctrl + C or Cmd/Ctrl + X
      if ((e.ctrlKey || e.metaKey) && (e.keyCode === 33 || e.keyCode === 54)) {
        const selection = editor.getModel().getValueInRange(editor.getSelection());
        if (selection) {
          internalClipboardRef.current = selection;
        }
      }
    });

    // Intercept Monaco paste events
    editor.onDidPaste((e: any) => {
      const pastedRange = e.range;
      const pastedText = editor.getModel().getValueInRange(pastedRange);

      // Check if pasted text matches internal copy buffer
      if (pastedText && pastedText.trim() !== internalClipboardRef.current.trim()) {
        setPasteWarning('External clipboard injection logged');
        onExternalPaste(pastedText);

        setTimeout(() => {
          setPasteWarning(null);
        }, 4000);
      }
    });
  };

  const handleEditorChange = (value: string | undefined) => {
    const val = value || '';
    onChangeCode(val);

    // Immediate leading-edge typing event
    if (!isTypingActiveRef.current) {
      isTypingActiveRef.current = true;
      onTyping(true);
    }

    // Debounce the trailing-edge stop typing event
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingActiveRef.current = false;
      onTyping(false);
    }, 1500);
  };

  const handleResetStarter = () => {
    const starter = (problem as any)[selectedLanguage.starterKey] || '';
    onChangeCode(starter);
    if (editorRef.current) {
      editorRef.current.setValue(starter);
    }
  };

  const lineCount = code.split('\n').length;

  return (
    <div className="premium-card flex flex-col h-full overflow-hidden">
      {/* Editor Top Control Bar */}
      <div className="p-3 bg-paper-2 border-b border-rule flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-accent" />
          <span className="text-xs font-bold text-ink">
            Solution editor
          </span>
          <span className="text-xs text-ink-muted hidden sm:inline font-mono">
            <span className="telemetry-num">{lineCount}</span> lines
          </span>
        </div>

        {/* Language selector & reset buttons */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-[2px] border border-rule bg-paper p-0.5">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = selectedLanguage.id === lang.id;
              return (
                <button
                  key={lang.id}
                  onClick={() => onChangeLanguage(lang)}
                  className={`px-2.5 py-0.5 text-xs font-bold rounded-[2px] transition-colors ${
                    isSelected
                      ? 'bg-accent text-accent-ink shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {lang.name}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleResetStarter}
            title="Reset code to original starter template"
            className="flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-rule bg-paper hover:bg-paper-3 text-xs text-ink-muted hover:text-ink font-bold transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-ink-muted" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Anti-Cheat Alert Banners */}
      {blurWarning && (
        <div className="bg-paper-3 border-b border-accent px-3.5 py-2 flex items-center justify-between text-xs text-accent font-bold">
          <div className="flex items-center gap-2">
            <EyeOff className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Window focus lost. Please stay in the duel arena.</span>
          </div>
          <span className="text-xs font-bold">Telemetry active</span>
        </div>
      )}

      {pasteWarning && (
        <div className="bg-paper-3 border-b border-accent px-3.5 py-2 flex items-center justify-between text-xs text-accent font-bold">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Anti-cheat notice: {pasteWarning}</span>
          </div>
          <span className="text-xs font-bold">Strike logged</span>
        </div>
      )}

      {/* Monaco Container */}
      <div className="flex-1 min-h-[380px] bg-paper relative">
        <Monaco
          height="100%"
          language={selectedLanguage.monacoLang}
          value={code}
          onChange={handleEditorChange}
          onMount={handleEditorDidMount}
          theme="vs-dark"
          options={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: 13,
            fontWeight: '400',
            lineNumbers: 'on',
            lineNumbersMinChars: 3,
            glyphMargin: false,
            folding: true,
            lineDecorationsWidth: 4,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            bracketPairColorization: { enabled: true },
            renderLineHighlight: 'all',
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  );
};