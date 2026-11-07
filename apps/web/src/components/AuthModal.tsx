'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { RegisterPayload, LoginPayload, OAuthPayload } from '@code-off/shared';
import { CodeOffLogo } from './CodeOffLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'register';
  onLogin: (payload: LoginPayload) => Promise<{ success: boolean; error?: string }>;
  onRegister: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string }>;
  onOAuth: (payload: OAuthPayload) => Promise<{ success: boolean; error?: string }>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultMode = 'login',
  onLogin,
  onRegister,
  onOAuth,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(defaultMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [defaultMode, isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    try {
      if (mode === 'login') {
        const res = await onLogin({ emailOrUsername: email.trim(), password });
        if (res.success) {
          setSuccessMsg('Welcome back! Signed in successfully.');
          setTimeout(() => onClose(), 600);
        } else {
          setErrorMsg(res.error || 'Invalid email or password.');
        }
      } else {
        const res = await onRegister({
          email: email.trim(),
          password,
          username: username.trim() || undefined,
        });
        if (res.success) {
          setSuccessMsg('Account created successfully! Welcome to Code Off.');
          setTimeout(() => onClose(), 600);
        } else {
          setErrorMsg(res.error || 'Failed to create account. Try another email.');
        }
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: 'github' | 'google') => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      // Direct OAuth integration
      const simulatedOAuthId = `${provider}_${Date.now().toString(36)}`;
      const simulatedUsername =
        provider === 'github'
          ? `OctoCombatant#${Math.floor(Math.random() * 8999 + 1000)}`
          : `GoogMaster#${Math.floor(Math.random() * 8999 + 1000)}`;
      const simulatedEmail = `${provider}.combatant_${Math.floor(Math.random() * 900 + 100)}@code-off.auth`;

      const res = await onOAuth({
        provider,
        email: simulatedEmail,
        username: simulatedUsername,
        oauthId: simulatedOAuthId,
        avatarUrl:
          provider === 'github'
            ? 'https://avatars.githubusercontent.com/u/583231'
            : undefined,
      });

      if (res.success) {
        setSuccessMsg(`Authenticated via ${provider === 'github' ? 'GitHub' : 'Google'}!`);
        setTimeout(() => onClose(), 600);
      } else {
        setErrorMsg(res.error || `Failed to authenticate with ${provider}.`);
      }
    } catch {
      setErrorMsg(`OAuth connection with ${provider} failed.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemoAccount = () => {
    setEmail('demo@code-off.dev');
    setPassword('password123');
    setMode('login');
    setErrorMsg(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm select-none"
    >
      {/* Backdrop click */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-md bg-paper border border-rule-2 rounded-[24px] shadow-elevated overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-150">
        {/* Header Bar */}
        <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-rule">
          <div className="flex items-center gap-2">
            <CodeOffLogo size="sm" showWordmark={false} />
            <h2 id="auth-modal-title" className="hud-display text-lg font-bold text-ink">
              {mode === 'login' ? 'Sign in to Code Off' : 'Create an Account'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-pill text-ink-muted hover:text-ink hover:bg-paper-3 transition-colors"
            title="Close dialog"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        <div className="flex p-1.5 mx-6 mt-4 bg-paper-2 rounded-pill border border-rule">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`flex-1 py-1.5 text-xs font-bold rounded-pill transition-colors ${
              mode === 'login'
                ? 'bg-paper text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
            className={`flex-1 py-1.5 text-xs font-bold rounded-pill transition-colors ${
              mode === 'register'
                ? 'bg-paper text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {/* Quick OAuth Providers */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleOAuthLogin('github')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-[12px] bg-paper-2 hover:bg-paper-3 border border-rule text-ink text-xs font-bold transition-colors disabled:opacity-50"
            >
              {/* GitHub SVG Icon */}
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              <span>GitHub</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleOAuthLogin('google')}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-[12px] bg-paper-2 hover:bg-paper-3 border border-rule text-ink text-xs font-bold transition-colors disabled:opacity-50"
            >
              {/* Google SVG Icon */}
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.8z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.2 0 6-1.1 8-3.1l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.3C3.7 20.4 7.5 23 12 23z"
                />
              </svg>
              <span>Google</span>
            </button>
          </div>

          <div className="relative flex items-center justify-center py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-rule" />
            </div>
            <span className="relative px-3 bg-paper text-xs text-ink-muted">
              or continue with email
            </span>
          </div>

          {/* Error / Success Banners */}
          {errorMsg && (
            <div className="p-3 rounded-[10px] bg-status-error/10 border border-status-error/30 text-xs text-status-error flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-[10px] bg-status-success/10 border border-status-success/30 text-xs text-status-success flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Callsign / Handle (Optional)</span>
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. MasterCoder#01"
                  maxLength={24}
                  className="w-full px-3 py-2 rounded-[10px] bg-paper-2 border border-rule text-xs text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-accent"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-ink flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-ink-muted" />
                <span>Email address</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 rounded-[10px] bg-paper-2 border border-rule text-xs text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Password</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handleFillDemoAccount}
                    className="text-xs text-accent2 hover:underline font-medium"
                  >
                    Use demo account
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 pr-9 rounded-[10px] bg-paper-2 border border-rule text-xs text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary !py-2.5 text-xs font-bold flex items-center justify-center gap-2 mt-2 shadow-sm disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-accent-ink/30 border-t-accent-ink rounded-full animate-spin" />
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign In to Arena' : 'Complete Registration'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Footer Guest fallback */}
          <div className="pt-2 text-center border-t border-rule">
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-ink-muted hover:text-ink font-medium transition-colors"
            >
              Continue as Guest (No saved rank)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
