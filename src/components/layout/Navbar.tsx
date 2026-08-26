import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Search, 
  Moon, 
  Sun, 
  User, 
  LogOut, 
  Briefcase, 
  Menu,
  X,
  Mail
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { useToast } from '../ui/Toast';

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  unreadCount: number;
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
  onOpenEmailPreview?: () => void;
  onOpenCreateJob?: () => void;
  onNavigateToSettings?: () => void;
}

export function Navbar({
  onOpenSearch,
  onOpenNotifications,
  unreadCount,
  onToggleMobileMenu = () => {},
  isMobileMenuOpen = false,
  onOpenEmailPreview,
  onOpenCreateJob,
  onNavigateToSettings,
}: NavbarProps) {
  const { user, profile, logout } = useAuth();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="flex items-center justify-between px-4 sm:px-6 py-2.5">
        {/* Left: Mobile Menu Toggle & Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs font-bold text-base tracking-tight">
              F
            </div>
            <div className="hidden sm:block">
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                Fact<span className="text-blue-600">Actual</span>Job
              </span>
              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-md border border-blue-200/60 dark:border-blue-900/40">
                PROD
              </span>
            </div>
          </div>
        </div>

        {/* Center: Quick Search Trigger */}
        <div className="flex-1 max-w-md mx-4 hidden md:block">
          <button
            onClick={onOpenSearch}
            className="w-full flex items-center justify-between px-3.5 py-1.5 text-xs text-slate-400 bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 rounded-xl hover:border-slate-300 dark:hover:border-slate-600 transition-all cursor-pointer shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <span>Search jobs, users, departments...</span>
            </div>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-500 shadow-2xs">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Gmail Reminder Tool, Dark Mode, Notifications & Profile */}
        <div className="flex items-center gap-2">
          {/* Test Gmail Notification Modal trigger */}
          {onOpenEmailPreview && (
            <button
              onClick={onOpenEmailPreview}
              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition-colors cursor-pointer"
              title="Gmail Notification Simulator & Templates"
            >
              <Mail className="w-4 h-4" />
            </button>
          )}

          {/* Dark Mode toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notification Bell */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            title="Notification Center"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* User Profile avatar dropdown */}
          <div className="relative ml-1">
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-600/10 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                {profile?.displayName?.charAt(0) || 'U'}
              </div>
              <div className="hidden lg:block text-left text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                  {profile?.displayName || 'User'}
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  {profile?.department || 'Operations'}
                </div>
              </div>
            </button>

            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 text-xs animate-in fade-in duration-150">
                <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-700">
                  <div className="font-bold text-slate-900 dark:text-slate-100">{profile?.displayName || 'User'}</div>
                  <div className="text-[11px] text-slate-400 truncate">{profile?.email}</div>
                  {profile?.twoFactorEnabled && (
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 rounded text-[10px] font-semibold">
                        2FA Active
                      </span>
                    </div>
                  )}
                </div>

                {onNavigateToSettings && (
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onNavigateToSettings();
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-left cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" />
                    Account & Security Settings
                  </button>
                )}

                <div className="border-t border-slate-100 dark:border-slate-700 my-1" />

                <button
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
