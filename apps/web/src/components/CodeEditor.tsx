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
      // 1000ms cooldown coalesces simultaneous window.onblur and document.visibilitychange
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
      // Clear warning after 3 seconds back in window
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

      // Check against internal buffer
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

    // Leading-edge typing indicator guard: only emit onTyping(true) when starting a typing burst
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
    <div className="bg-white border-2 border-black brutal-shadow rounded-xl flex flex-col h-full overflow-hidden">
      {/* Editor Header Bar */}
      <div className="p-3 border-b-2 border-black bg-[#FAF7EE] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-black text-[#DFFF4F] rounded flex items-center justify-center font-black text-xs border border-black">
            <Terminal className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-xs uppercase tracking-wider text-black">
            CODE EDITOR
          </span>
          <span className="text-[11px] font-mono font-bold text-stone-500 bg-white border border-black px-1.5 py-0.5 rounded">
            {lineCount} lines
          </span>
        </div>

        {/* Language selector & reset buttons */}
        <div className="flex items-center gap-2">
          {/* Language selector pills */}
          <div className="inline-flex rounded-md border-2 border-black bg-white p-0.5">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = selectedLanguage.id === lang.id;
              return (
                <button
                  key={lang.id}
                  onClick={() => onChangeLanguage(lang)}
                  className={`px-2.5 py-1 text-xs font-bold rounded transition-all ${
                    isSelected
                      ? 'bg-[#DFFF4F] text-black font-black'
                      : 'text-stone-600 hover:text-black hover:bg-stone-100'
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
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border-2 border-black bg-white hover:bg-stone-100 font-bold text-xs text-stone-700 transition-colors brutal-shadow-sm"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Anti-Cheat Alert Banners */}
      {blurWarning && (
        <div className="bg-[#FFB7D5] border-b-2 border-black px-3.5 py-2 flex items-center justify-between text-xs font-bold text-black animate-pulse">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-black shrink-0" />
            <span>Window focus lost. Return to the duel arena — activity has been logged.</span>
          </div>
          <span className="text-[10px] font-mono font-black uppercase bg-black text-[#FFB7D5] px-2 py-0.5 rounded">
            TELEMETRY ACTIVE
          </span>
        </div>
      )}

      {pasteWarning && (
        <div className="bg-[#FFB7D5] border-b-2 border-black px-3.5 py-2 flex items-center justify-between text-xs font-bold text-black">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-black shrink-0" />
            <span>[ANTI-CHEAT] {pasteWarning}</span>
          </div>
          <span className="text-[10px] font-mono font-black uppercase bg-black text-[#FFB7D5] px-2 py-0.5 rounded">
            STRIKE EVALUATED
          </span>
        </div>
      )}

      {/* Monaco Container */}
      <div className="flex-1 min-h-[380px] bg-white relative">
        <Monaco
          height="100%"
          language={selectedLanguage.monacoLang}
          value={code}
          onChange={handleEditorChange}
          onMount={handleEditorDidMount}
          theme="vs-light"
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
