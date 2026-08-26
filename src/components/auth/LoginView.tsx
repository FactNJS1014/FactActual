import React, { useState } from 'react';
import { 
  Briefcase, 
  Lock, 
  Mail, 
  User, 
  ShieldCheck, 
  Sparkles, 
  ArrowRight,
  Shield,
  Smartphone,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SEED_USERS } from '../../lib/constants';

export function LoginView() {
  const { login, signup, signInWithGoogle, switchDemoUser, error: authError } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [usernameOrEmail, setUsernameOrEmail] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // 2FA Challenge Modal
  const [show2FAChallenge, setShow2FAChallenge] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [pendingUserUid, setPendingUserUid] = useState<string | null>(null);

  const handleToggleMode = (newMode: 'login' | 'signup') => {
    setMode(newMode);
    setLocalError(null);
    if (newMode === 'signup') {
      setUsernameOrEmail('');
      setPassword('');
      setDisplayName('');
    } else {
      setUsernameOrEmail('admin');
      setPassword('admin');
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setLocalError(err.message || 'Google sign-in could not be completed.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setIsLoading(true);

    try {
      if (mode === 'login') {
        // Mock 2FA check if seed user has 2FA enabled
        const clean = usernameOrEmail.trim().toLowerCase();
        const matchedSeed = SEED_USERS.find(
          (u) =>
            u.email.toLowerCase() === clean ||
            u.displayName.toLowerCase() === clean ||
            (clean === 'admin' && u.role === 'ADMIN') ||
            (clean === 'user' && u.role === 'USER')
        );

        if (matchedSeed?.twoFactorEnabled) {
          setPendingUserUid(matchedSeed.uid);
          setShow2FAChallenge(true);
          setIsLoading(false);
          return;
        }

        await login(usernameOrEmail, password);
      } else {
        // All self-registered users are strictly general users (USER) for personal usage
        await signup(usernameOrEmail, password, displayName, 'USER');
      }
    } catch (err: any) {
      setLocalError(err.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.length < 6) {
      setLocalError('Please enter a 6-digit verification code.');
      return;
    }
    if (pendingUserUid) {
      await switchDemoUser(pendingUserUid);
      setShow2FAChallenge(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 selection:bg-blue-500 selection:text-white relative overflow-hidden">
      {/* Background Decorative Glows */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
            <Briefcase className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            FactActualJob
          </h1>
          <p className="text-xs text-slate-400">
            Personal Job Planning, Scheduling & Automated 1-Day Gmail Reminders
          </p>
        </div>

        {/* Card Box */}
        <div className="p-6 sm:p-8 bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl space-y-5">
          {/* Quick 1-Click Administrator Access Banner */}
          <div className="p-3.5 bg-gradient-to-r from-purple-950/70 via-indigo-950/50 to-blue-950/70 border border-purple-800/60 rounded-2xl flex items-center justify-between gap-3 shadow-inner">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-purple-200">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <span>Administrator Account:</span>
              </div>
              <p className="text-[11px] text-purple-300/80">
                Username: <code className="px-1 py-0.5 bg-purple-900/60 text-purple-200 rounded font-mono font-bold">admin</code> &bull; Password: <code className="px-1 py-0.5 bg-purple-900/60 text-purple-200 rounded font-mono font-bold">admin</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsernameOrEmail('admin');
                setPassword('admin');
                switchDemoUser('demo-admin-01');
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer shrink-0 flex items-center gap-1"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Sign in as Admin
            </button>
          </div>

          {/* Google Sign-In Primary Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white hover:bg-slate-100 active:scale-[0.99] text-slate-800 font-semibold text-xs rounded-xl shadow-md transition-all cursor-pointer border border-slate-200"
          >
            {isGoogleLoading ? (
              <div className="w-4 h-4 border-2 border-slate-600 border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>{mode === 'signup' ? 'Register with Google' : 'Sign in with Google'}</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-800" />
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">or with account</span>
            <div className="flex-1 h-px bg-slate-800" />
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 p-1 bg-slate-800/80 rounded-xl text-xs font-bold text-slate-400">
            <button
              type="button"
              onClick={() => handleToggleMode('login')}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'login' ? 'bg-blue-600 text-white shadow-xs' : 'hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleToggleMode('signup')}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'signup' ? 'bg-blue-600 text-white shadow-xs' : 'hover:text-slate-200'
              }`}
            >
              Register (Personal)
            </button>
          </div>

          {(localError || authError) && (
            <div className="p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-rose-300 text-xs">
              {localError || authError}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="p-2.5 bg-blue-950/40 border border-blue-800/60 rounded-xl flex items-center gap-2 text-xs text-blue-200">
                  <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>
                    New accounts register as <strong>USER (General User)</strong>. The <strong>ADMIN</strong> account is separate.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Alex Rivera"
                      className="w-full pl-9 text-xs bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                {mode === 'signup' ? 'Email or Username' : 'Username or Email'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  required
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  placeholder={mode === 'signup' ? 'e.g. myname@gmail.com' : 'admin or user'}
                  className="w-full pl-9 text-xs bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {mode === 'login' && (
                <p className="text-[10px] text-slate-400 mt-1">
                  Demo username: <strong className="text-blue-400">admin</strong> (Admin account) or <strong className="text-indigo-400">user</strong> (User account)
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Create a secure password' : 'admin or password'}
                  className="w-full pl-9 text-xs bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <Button
              size="md"
              type="submit"
              isLoading={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
            >
              {mode === 'login' ? 'Sign In to Workspace' : 'Register Personal Account'}
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </form>

          {/* Quick Demo Mode Switcher Box */}
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Quick 1-Click Sign-In:
              </span>
              <span className="text-[10px] text-slate-500">2 Demo Accounts</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SEED_USERS.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() => switchDemoUser(u.uid)}
                  className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-blue-500 transition-all text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 group-hover:text-white truncate">
                      {u.displayName}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                        u.role === 'ADMIN'
                          ? 'bg-purple-900 text-purple-200'
                          : 'bg-blue-900 text-blue-200'
                      }`}
                    >
                      {u.role}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-1">
                    Login as: <strong className="text-slate-300">{u.role === 'ADMIN' ? 'Admin' : 'General User'}</strong>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {u.email}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2FA Challenge Modal */}
      {show2FAChallenge && (
        <Modal
          isOpen={show2FAChallenge}
          onClose={() => setShow2FAChallenge(false)}
          title="Two-Factor Authentication Required"
          subtitle="Enter the 6-digit TOTP verification code from your authenticator"
          maxWidth="sm"
        >
          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-xl text-center space-y-2">
              <Smartphone className="w-8 h-8 text-blue-600 mx-auto" />
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Authenticator Code
              </div>
              <input
                type="text"
                maxLength={6}
                required
                autoFocus
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full text-center tracking-widest text-2xl font-mono font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl py-2"
              />
              <p className="text-[10px] text-slate-400">
                (Demo hint: Any 6 digits will approve)
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setShow2FAChallenge(false)}
              >
                Cancel
              </Button>
              <Button size="sm" type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                Verify & Enter
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
