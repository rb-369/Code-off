'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Code2,
  Volume2,
  VolumeX,
  User,
  Check,
  Edit2,
  Trophy,
  Swords,
  Layers,
  Activity,
  Shield,
  Sparkles,
  Award,
  Flame,
  Palette,
  Compass,
  LogIn,
  LogOut,
  UserCheck,
  ChevronDown,
} from 'lucide-react';
import { UserSession, AccountType } from '@code-off/shared';
import { soundManager } from '../lib/soundManager';
import { CodeOffLogo } from './CodeOffLogo';

interface HeaderNavProps {
  currentView: 'LANDING' | 'LOBBY' | 'ARENA' | 'TELEMETRY';
  onViewChange: (view: 'LANDING' | 'LOBBY' | 'ARENA' | 'TELEMETRY') => void;
  connected: boolean;
  user: UserSession;
  username: string;
  trophies: number;
  mmr: number;
  onUpdateUsername: (name: string) => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onLogout?: () => void;
}

export const THEMES = [
  { id: 'playful-hum', label: 'Sunny Game', desc: 'Luminous cream, pear gold and sky blue' },
  { id: 'sticker', label: 'Pop Sticker', desc: 'Die-cut pop magenta and lime' },
  { id: 'piste', label: 'Snow Duel', desc: 'Snow white and royal racing cobalt' },
  { id: 'mint', label: 'Arcade Mint', desc: 'Fresh spearmint and candy coral' },
] as const;

export const HeaderNav: React.FC<HeaderNavProps> = ({
  currentView,
  onViewChange,
  connected,
  user,
  username,
  trophies,
  mmr,
  onUpdateUsername,
  onOpenAuth,
  onLogout,
}) => {
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [nameInput, setNameInput] = useState<string>(username);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeTheme, setActiveTheme] = useState<string>('playful-hum');
  const [showThemeMenu, setShowThemeMenu] = useState<boolean>(false);
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMuted(soundManager.isMuted());
    const rawSaved = localStorage.getItem('code_off_theme');
    // Sanitize theme: if not in current light playful themes, purge old dark themes and default to playful-hum
    const validTheme = THEMES.some((t) => t.id === rawSaved) ? (rawSaved as string) : 'playful-hum';
    setActiveTheme(validTheme);
    localStorage.setItem('code_off_theme', validTheme);
    if (validTheme === 'playful-hum') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', validTheme);
    }
  }, []);

  useEffect(() => {
    setNameInput(username);
  }, [username]);

  // Click outside to close menus
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setShowThemeMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    if (showThemeMenu || showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showThemeMenu, showUserMenu]);

  const handleSelectTheme = (themeId: string) => {
    setActiveTheme(themeId);
    setShowThemeMenu(false);
    localStorage.setItem('code_off_theme', themeId);
    if (themeId === 'playful-hum') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', themeId);
    }
  };

  const handleToggleSound = () => {
    const muted = soundManager.toggleMuted();
    setIsMuted(muted);
  };

  const handleSaveName = () => {
    if (nameInput.trim()) {
      onUpdateUsername(nameInput.trim());
      setIsEditingName(false);
    }
  };

  // Determine League Tier
  const getTier = (t: number) => {
    if (t < 500) return { name: 'Bronze', badgeClass: 'badge-gold', icon: Shield };
    if (t < 1000) return { name: 'Silver', badgeClass: 'badge-neutral', icon: Swords };
    if (t < 1500) return { name: 'Gold', badgeClass: 'badge-gold', icon: Trophy };
    if (t < 2000) return { name: 'Diamond', badgeClass: 'badge-sky', icon: Sparkles };
    if (t < 2500) return { name: 'Master', badgeClass: 'badge-orange', icon: Award };
    return { name: 'Legend', badgeClass: 'badge-orange', icon: Flame };
  };

  const tier = getTier(trophies);
  const TierIcon = tier.icon;

  return (
    <header className="sticky top-0 z-40 w-full bg-paper/95 backdrop-blur-md border-b border-rule select-none">
      <div className="max-w-[1440px] mx-auto h-16 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6">
          <div
            onClick={() => onViewChange('LANDING')}
            className="flex items-center cursor-pointer group"
          >
            <CodeOffLogo size="sm" showWordmark />
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden sm:flex items-center gap-1.5">
            <button
              onClick={() => onViewChange('LANDING')}
              className={`px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 ${
                currentView === 'LANDING'
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-paper-3'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => onViewChange('LOBBY')}
              className={`px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 ${
                currentView === 'LOBBY'
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-paper-3'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Battle hub</span>
            </button>
            <button
              onClick={() => onViewChange('ARENA')}
              className={`px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 ${
                currentView === 'ARENA'
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-paper-3'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Duel arena</span>
            </button>
            <button
              onClick={() => onViewChange('TELEMETRY')}
              className={`px-3.5 py-1.5 rounded-pill text-xs font-bold transition-colors flex items-center gap-1.5 ${
                currentView === 'TELEMETRY'
                  ? 'bg-accent text-accent-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-paper-3'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Engine rules</span>
            </button>
          </nav>
        </div>

        {/* User Card & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Theme Palette Switcher */}
          <div className="relative" ref={themeMenuRef}>
            <button
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              title="Change arena color theme"
              className="p-2 rounded-pill bg-paper-2 border border-rule shadow-sm text-ink-muted hover:text-ink hover:border-rule-2 transition-colors flex items-center gap-1.5"
            >
              <Palette className="w-4 h-4 text-accent2" />
              <span className="hidden lg:inline text-xs font-bold text-ink">
                {THEMES.find((t) => t.id === activeTheme)?.label || 'Theme'}
              </span>
            </button>

            {showThemeMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-[12px] bg-paper-2 border border-rule-2 shadow-elevated p-2 z-50">
                <div className="text-xs text-ink-muted font-bold px-2.5 py-1">
                  Arena color themes
                </div>
                <div className="space-y-1">
                  {THEMES.map((theme) => {
                    const isSelected = activeTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        onClick={() => handleSelectTheme(theme.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-[8px] text-xs transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-accent-soft text-ink font-bold border border-accent/40'
                            : 'text-ink-2 hover:bg-paper-3 hover:text-ink'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-ink">{theme.label}</div>
                          <div className="text-xs text-ink-muted font-normal mt-0.5">{theme.desc}</div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-accent2 shrink-0 ml-2" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Connection Status Indicator */}
          <div
            title={connected ? 'Connected to live battle cluster' : 'Reconnecting to server...'}
            className="flex items-center gap-1.5 px-3 py-1 rounded-pill bg-paper-2 border border-rule shadow-sm text-xs font-medium text-ink-muted"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-status-success shadow-sm' : 'bg-status-error animate-pulse'
              }`}
            />
            <span className="hidden md:inline text-xs font-bold">
              {connected ? 'Cluster online' : 'Offline'}
            </span>
          </div>

          {/* Player Stats & Handle */}
          <div className="relative" ref={userMenuRef}>
            <div className="flex items-center gap-2 bg-paper-2 border border-rule shadow-sm rounded-pill py-1 px-3">
              {/* Rank Tier Badge */}
              <span
                suppressHydrationWarning
                className={`pill-badge text-xs font-bold flex items-center gap-1 ${tier.badgeClass}`}
              >
                <TierIcon className="w-3 h-3 text-trophy" />
                <span>{tier.name}</span>
              </span>

              {/* Handle Display */}
              {user.accountType === AccountType.REGISTERED ? (
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-1 text-xs font-bold text-ink hover:text-accent2 transition-colors cursor-pointer"
                  title="View account profile"
                >
                  <UserCheck className="w-3.5 h-3.5 text-status-success shrink-0" />
                  <span className="truncate max-w-[110px]" suppressHydrationWarning>{user.username}</span>
                  <ChevronDown className="w-3 h-3 text-ink-muted" />
                </button>
              ) : isEditingName ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                    className="bg-paper text-ink text-xs px-2 py-0.5 rounded-pill border border-accent outline-none w-24 font-bold"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveName}
                    className="p-1 text-accent hover:text-ink transition-colors"
                    title="Save handle"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => {
                    setNameInput(username);
                    setIsEditingName(true);
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-ink cursor-pointer hover:text-accent2 transition-colors"
                  title="Click to change handle"
                >
                  <span className="truncate max-w-[100px]" suppressHydrationWarning>{username}</span>
                  <Edit2 className="w-3 h-3 text-ink-muted" />
                </div>
              )}

              {/* Trophy Count */}
              <div className="flex items-center gap-1.5 pl-2 border-l border-rule text-xs font-bold text-trophy">
                <Trophy className="w-3.5 h-3.5" />
                <span className="telemetry-num" suppressHydrationWarning>{trophies}</span>
              </div>
            </div>

            {/* Registered User Dropdown Menu */}
            {showUserMenu && user.accountType === AccountType.REGISTERED && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-[14px] bg-paper-2 border border-rule-2 shadow-elevated p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="pb-2.5 border-b border-rule">
                  <div className="text-xs font-bold text-ink flex items-center justify-between">
                    <span>{user.username}</span>
                    <span className="pill-badge badge-sky text-[10px] font-mono">
                      {user.oauthProvider ? user.oauthProvider.toUpperCase() : 'VERIFIED'}
                    </span>
                  </div>
                  {user.email && (
                    <div className="text-[11px] text-ink-muted truncate mt-0.5">{user.email}</div>
                  )}
                </div>

                <div className="py-2.5 space-y-1.5 text-xs border-b border-rule font-medium">
                  <div className="flex items-center justify-between text-ink-2">
                    <span className="text-ink-muted">Trophies</span>
                    <span className="font-bold text-trophy font-mono">{user.trophies}</span>
                  </div>
                  <div className="flex items-center justify-between text-ink-2">
                    <span className="text-ink-muted">Elo MMR</span>
                    <span className="font-bold text-ink font-mono">{user.mmr}</span>
                  </div>
                  <div className="flex items-center justify-between text-ink-2">
                    <span className="text-ink-muted">Tier</span>
                    <span className="font-bold text-ink">{tier.name}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onLogout?.();
                    }}
                    className="w-full py-1.5 px-2.5 rounded-[8px] text-xs font-bold text-status-error hover:bg-status-error/10 transition-colors flex items-center justify-between"
                  >
                    <span>Log Out</span>
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Guest Auth CTAs (Sign In / Sign Up) */}
          {user.accountType === AccountType.GUEST && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenAuth?.('login')}
                className="btn-secondary !py-1 !px-2.5 text-xs font-bold flex items-center gap-1.5"
                title="Sign in to save your Elo rank and match history"
              >
                <LogIn className="w-3.5 h-3.5 text-accent2" />
                <span>Sign in</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth?.('register')}
                className="hidden sm:flex btn-primary !py-1 !px-3 text-xs font-bold items-center gap-1.5 shadow-sm"
                title="Create free account"
              >
                <span>Sign up</span>
              </button>
            </div>
          )}

          {/* Sound FX Toggle */}
          <button
            onClick={handleToggleSound}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-2 rounded-pill bg-paper-2 border border-rule shadow-sm text-ink-muted hover:text-ink hover:border-rule-2 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-accent2" />}
          </button>
        </div>
      </div>
    </header>
  );
};
