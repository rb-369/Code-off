'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { ProblemData } from '@code-off/shared';
import {
  Code2,
  AlertTriangle,
  RotateCcw,
  EyeOff,
  Copy,
  Terminal,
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
  { id: 63, name: 'JavaScript (Node)', monacoLang: 'javascript', starterKey: 'starterJs' },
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
        setPasteWarning(`External paste of ${pastedText.length} chars intercepted`);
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
    const starter = (problem as any)[selectedLanguage.starterKey] || '';
    onChangeCode(starter);
  };

  return (
    <div className="bg-white border-2 border-black brutal-shadow flex flex-col h-full overflow-hidden">
      {/* Editor Header Bar */}
      <div className="p-3 border-b-2 border-black bg-[#FAF7EE] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-black text-[#DFFF4F] flex items-center justify-center font-black text-xs border border-black">
            <Terminal className="w-3.5 h-3.5" />
          </div>
          <span className="font-mono font-black text-xs uppercase tracking-tight text-black">
            HARDWARE BUFFER // MONACO
          </span>
        </div>

        {/* Language selector & reset buttons */}
        <div className="flex items-center gap-2">
          <label className="text-[10px] font-mono font-bold text-stone-600 uppercase hidden sm:inline">
            SYNTAX:
          </label>
          <select
            value={selectedLanguage.id}
            onChange={(e) => {
              const lang = SUPPORTED_LANGUAGES.find((l) => l.id === Number(e.target.value));
              if (lang) onChangeLanguage(lang);
            }}
            className="brutal-input !py-1 !px-2 text-xs font-mono font-black bg-white cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.name}
              </option>
            ))}
          </select>

          <button
            onClick={handleResetStarter}
            title="Reset code to original starter template"
            className="brutal-btn brutal-btn-white !py-1 !px-2.5 text-xs brutal-shadow-sm"
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            <span className="hidden sm:inline">RESET</span>
          </button>
        </div>
      </div>

      {/* Anti-Cheat Alert Banners */}
      {blurWarning && (
        <div className="bg-[#FFB7D5] border-b-2 border-black px-3 py-1.5 flex items-center justify-between text-xs font-mono font-black animate-pulse">
          <div className="flex items-center gap-2 text-black">
            <EyeOff className="w-4 h-4 text-black" />
            <span>[FOCUS LOST] Return to duel arena window — focus deviation logged.</span>
          </div>
          <span className="brutal-badge brutal-badge-black !text-[9px]">TELEMETRY ACTIVE</span>
        </div>
      )}

      {pasteWarning && (
        <div className="bg-[#FFB7D5] border-b-2 border-black px-3 py-1.5 flex items-center justify-between text-xs font-mono font-black">
          <div className="flex items-center gap-2 text-black">
            <AlertTriangle className="w-4 h-4 text-black" />
            <span>[PASTE FLAG] {pasteWarning}</span>
          </div>
          <span className="brutal-badge bg-black text-[#FFB7D5] !text-[9px]">STRIKE EVAL</span>
        </div>
      )}

      {/* Monaco Container */}
      <div className="flex-1 min-h-[360px] bg-white relative">
        <Monaco
          height="100%"
          language={selectedLanguage.monacoLang}
          value={code}
          onChange={handleEditorChange}
          onMount={handleEditorDidMount}
          theme="vs-light"
          options={{
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: 13,
            fontWeight: '600',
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
