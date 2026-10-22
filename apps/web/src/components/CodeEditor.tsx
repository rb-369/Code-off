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

  // Handle Monaco Mount
  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;

    // Track internal copy/cut actions
    editor.onKeyDown((e: any) => {
      const isCopy = (e.ctrlKey || e.metaKey) && e.code === 'KeyC';
      const isCut = (e.ctrlKey || e.metaKey) && e.code === 'KeyX';

      if (isCopy || isCut) {
        const selection = editor.getModel()?.getValueInRange(editor.getSelection());
        if (selection) {
          internalClipboardRef.current = selection;
        }
      }
    });

    // Monaco onPaste intercept
    editor.onDidPaste((e: any) => {
      const pastedRange = e.range;
      const model = editor.getModel();
      if (!model) return;

      const pastedText = model.getValueInRange(pastedRange);

      if (pastedText && pastedText !== internalClipboardRef.current) {
        setPasteWarning(`External paste of ${pastedText.length} characters detected`);
        setTimeout(() => setPasteWarning(null), 4000);
        onExternalPaste(pastedText);
      }
    });
  };

  const handleEditorChange = (value: string | undefined) => {
    const nextCode = value || '';
    onChangeCode(nextCode);

    // Leading-edge typing indicator guard
    if (!isTypingActiveRef.current) {
      isTypingActiveRef.current = true;
      onTyping(true);
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingActiveRef.current = false;
      onTyping(false);
    }, 1500);
  };

  const handleResetStarter = () => {
    if (confirm('Reset your code back to the initial starter template? Current edits will be replaced.')) {
      const starter = (problem as any)[selectedLanguage.starterKey] || '';
      onChangeCode(starter);
    }
  };

  const lineCount = (code || '').split('\n').length;

  return (
    <div className="cyber-card flex flex-col h-full overflow-hidden bg-[#0F141F]">
      {/* Editor Header Bar */}
      <div className="p-3 border-b border-white/10 bg-[#0B0F19] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono">
          <div className="w-6 h-6 bg-cyan-500/10 text-cyan-400 rounded flex items-center justify-center font-bold text-xs border border-cyan-500/30">
            <Terminal className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-xs uppercase tracking-wider text-white">
            HARDWARE EDITOR
          </span>
          <span className="text-[11px] text-slate-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
            {lineCount} lines
          </span>
        </div>

        {/* Language selector & reset buttons */}
        <div className="flex items-center gap-2">
          {/* Language selector pills */}
          <div className="inline-flex rounded-lg border border-white/10 bg-[#080A0F] p-0.5">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = selectedLanguage.id === lang.id;
              return (
                <button
                  key={lang.id}
                  onClick={() => onChangeLanguage(lang)}
                  className={`px-2.5 py-1 text-xs font-mono font-bold rounded transition-all ${
                    isSelected
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(0,242,254,0.2)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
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
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#161C2A] hover:bg-[#1E2536] font-mono font-bold text-xs text-slate-300 transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Anti-Cheat Alert Banners */}
      {blurWarning && (
        <div className="bg-amber-950/40 border-b border-amber-500/30 px-3.5 py-2 flex items-center justify-between text-xs font-mono text-amber-300 animate-pulse">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Window focus lost. Return to the duel arena — activity has been logged.</span>
          </div>
          <span className="cyber-badge cyber-badge-gold !text-[9px]">TELEMETRY ACTIVE</span>
        </div>
      )}

      {pasteWarning && (
        <div className="bg-rose-950/40 border-b border-rose-500/30 px-3.5 py-2 flex items-center justify-between text-xs font-mono text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>[ANTI-CHEAT] {pasteWarning}</span>
          </div>
          <span className="cyber-badge cyber-badge-crimson !text-[9px]">STRIKE EVALUATED</span>
        </div>
      )}

      {/* Monaco Container with Dark Theme */}
      <div className="flex-1 min-h-[380px] bg-[#1E1E1E] relative">
        <Monaco
          height="100%"
          language={selectedLanguage.monacoLang}
          value={code}
          onChange={handleEditorChange}
          onMount={handleEditorDidMount}
          theme="vs-dark"
          options={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: 13.5,
            fontWeight: '500',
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
