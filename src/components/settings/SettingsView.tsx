import React, { useState } from 'react';
import { 
  User, 
  ShieldCheck, 
  Key, 
  Bell, 
  Copy, 
  Check, 
  Smartphone, 
  Lock, 
  Mail,
  AlertTriangle,
  QrCode,
  Trash2
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import { recordAuditLog, updateUserProfile, clearAllDatabaseData } from '../../lib/db-service';
import { generateMockSecret, generateMockRecoveryCodes } from '../../lib/constants';

interface SettingsViewProps {
  onClearAllData?: () => Promise<void>;
}

export function SettingsView({ onClearAllData }: SettingsViewProps) {
  const { profile, user, role, switchDemoRole } = useAuth();
  const { success, error, info } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [position, setPosition] = useState(profile?.position || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // 2FA Setup State
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [totpSecret, setTotpSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [step2FA, setStep2FA] = useState<'setup' | 'codes'>('setup');
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Clear Data State
  const [showClearModal, setShowClearModal] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // Notification Preferences
  const [emailAssignment, setEmailAssignment] = useState(true);
  const [emailReminder, setEmailReminder] = useState(true);
  const [inAppAlerts, setInAppAlerts] = useState(true);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsSavingProfile(true);
    try {
      await updateUserProfile(profile.uid, {
        displayName,
        position,
      });
      await recordAuditLog(
        profile.uid,
        displayName,
        profile.email,
        'UPDATE_USER_PROFILE',
        'AUTH',
        'Updated profile information'
      );
      success('Profile Updated', 'Your profile details have been saved.');
    } catch (err: any) {
      error('Failed to update profile', err.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleStart2FASetup = () => {
    const secret = generateMockSecret();
    setTotpSecret(secret);
    setTotpCode('');
    setStep2FA('setup');
    setShow2FAModal(true);
  };

  const handleVerify2FACode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.length !== 6) {
      error('Invalid Code', 'Please enter a valid 6-digit verification code.');
      return;
    }

    const codes = generateMockRecoveryCodes();
    setRecoveryCodes(codes);

    if (profile) {
      await updateUserProfile(profile.uid, {
        twoFactorEnabled: true,
        twoFactorSecret: totpSecret,
        twoFactorRecoveryCodes: codes,
      });
      await recordAuditLog(
        profile.uid,
        profile.displayName,
        profile.email,
        'ENABLE_2FA',
        'SECURITY',
        'Enabled Two-Factor Authentication (TOTP)'
      );
    }

    setStep2FA('codes');
  };

  const handleDisable2FA = async () => {
    if (!window.confirm('Are you sure you want to disable Two-Factor Authentication?')) return;
    if (profile) {
      await updateUserProfile(profile.uid, {
        twoFactorEnabled: false,
        twoFactorSecret: undefined,
        twoFactorRecoveryCodes: undefined,
      });
      await recordAuditLog(
        profile.uid,
        profile.displayName,
        profile.email,
        'DISABLE_2FA',
        'SECURITY',
        'Disabled Two-Factor Authentication'
      );
      success('2FA Disabled', 'Two-Factor Authentication has been removed from your account.');
    }
  };

  const handleCopyCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopiedCodes(true);
    info('Copied to Clipboard', 'Recovery codes copied.');
    setTimeout(() => setCopiedCodes(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-600" />
          Account & Security Settings
        </h1>
        <p className="text-xs text-slate-500">
          Manage your personal profile, Two-Factor Authentication (2FA), and email alerts
        </p>
      </div>

      {/* Profile Form */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Personal Information
        </h2>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Your Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Email Address / Username
              </label>
              <input
                type="text"
                disabled
                value={profile?.email || ''}
                className="w-full text-xs bg-slate-100 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Account Role & Permissions
              </label>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1.5 rounded-xl text-xs font-bold font-mono border ${
                  role === 'ADMIN'
                    ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                    : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                }`}>
                  {role === 'ADMIN' ? '👑 ADMIN (Full Access)' : '👤 USER (Staff)'}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const newRole = role === 'ADMIN' ? 'USER' : 'ADMIN';
                    await switchDemoRole(newRole);
                    success('Role Updated', `Your account permission is now ${newRole}.`);
                  }}
                  className="text-xs"
                >
                  {role === 'ADMIN' ? 'Switch to USER' : '👑 Elevate to ADMIN'}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button size="sm" type="submit" isLoading={isSavingProfile}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>

      {/* Two-Factor Authentication (2FA) */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Two-Factor Authentication (2FA)
              </h2>
            </div>
            <p className="text-xs text-slate-500 max-w-xl">
              Add an extra layer of security using Time-Based One-Time Passwords (TOTP) compatible with Google Authenticator, Authy, or 1Password.
            </p>
          </div>

          <div>
            {profile?.twoFactorEnabled ? (
              <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200">
                2FA Enabled
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold">
                Disabled
              </span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {profile?.twoFactorEnabled
              ? 'Your account requires an authenticator verification code upon signing in.'
              : 'Protect your account against unauthorized access.'}
          </div>

          {profile?.twoFactorEnabled ? (
            <Button size="sm" variant="danger" onClick={handleDisable2FA}>
              Disable 2FA
            </Button>
          ) : (
            <Button size="sm" onClick={handleStart2FASetup} className="bg-blue-600 hover:bg-blue-700 text-white">
              <Smartphone className="w-3.5 h-3.5 mr-1.5" />
              Set up 2FA Authenticator
            </Button>
          )}
        </div>
      </div>

      {/* 2FA Setup Modal */}
      {show2FAModal && (
        <Modal
          isOpen={show2FAModal}
          onClose={() => setShow2FAModal(false)}
          title="Set Up Two-Factor Authentication"
          maxWidth="md"
        >
          {step2FA === 'setup' ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Open your Authenticator app (e.g. Google Authenticator, Authy) and scan the QR code or enter the secret key manually:
              </p>

              {/* QR Simulation / Secret Display */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-center space-y-3">
                <div className="w-32 h-32 mx-auto bg-white p-2 rounded-xl border flex items-center justify-center shadow-xs">
                  <QrCode className="w-24 h-24 text-slate-900" />
                </div>
                <div className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-900 py-1.5 px-3 rounded-lg border border-dashed select-all">
                  {totpSecret}
                </div>
                <div className="text-[10px] text-slate-400">
                  Account: {profile?.email} (FactActualJob)
                </div>
              </div>

              {/* Enter 6-digit Code */}
              <form onSubmit={handleVerify2FACode} className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    2. Enter the 6-digit verification code from your app:
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full text-center tracking-widest text-lg font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" size="sm" type="button" onClick={() => setShow2FAModal(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" type="submit" disabled={totpCode.length !== 6}>
                    Verify & Enable
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>2FA successfully activated! Save your backup recovery codes safely.</span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border font-mono text-xs grid grid-cols-2 gap-2">
                {recoveryCodes.map((code, idx) => (
                  <div key={idx} className="p-1.5 bg-white dark:bg-slate-900 rounded border text-center font-bold">
                    {code}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button size="sm" variant="outline" onClick={handleCopyCodes}>
                  {copiedCodes ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                  {copiedCodes ? 'Copied' : 'Copy Codes'}
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setShow2FAModal(false);
                    success('2FA Active', 'Two-Factor Authentication is fully configured.');
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Notification Preferences */}
      <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-600" />
          Notification Preferences
        </h2>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Email on New Job Assignment
              </div>
              <div className="text-[10px] text-slate-500">
                Receive instant email notification when a job is assigned to you
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailAssignment}
              onChange={(e) => setEmailAssignment(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                1-Day Prior Job Reminders
              </div>
              <div className="text-[10px] text-slate-500">
                Receive scheduled morning email alert 24 hours before job start time
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailReminder}
              onChange={(e) => setEmailReminder(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border">
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                In-App Push & Sound Alerts
              </div>
              <div className="text-[10px] text-slate-500">
                Show live badge alerts inside the application topbar
              </div>
            </div>
            <input
              type="checkbox"
              checked={inAppAlerts}
              onChange={(e) => setInAppAlerts(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Clear All Data & Clean Slate Card */}
      <div className="p-5 bg-rose-50/50 dark:bg-rose-950/20 rounded-2xl border border-rose-200 dark:border-rose-900/40 shadow-xs space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <h2 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Clear All Data & Clean Slate
              </h2>
            </div>
            <p className="text-xs text-rose-700/80 dark:text-rose-300/80 max-w-xl">
              Permanently clear all jobs, task histories, comments, file attachments, notifications, and activity audit logs across all fields.
            </p>
          </div>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setShowClearModal(true)}
            className="shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Clear All Data
          </Button>
        </div>
      </div>

      {/* Clear All Data Confirmation Modal */}
      {showClearModal && (
        <Modal
          isOpen={showClearModal}
          onClose={() => setShowClearModal(false)}
          title="Confirm Clear All Data"
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/40 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-800 dark:text-rose-200 space-y-1">
                <p className="font-bold">Are you absolutely sure you want to clear all data?</p>
                <p className="leading-relaxed">
                  This will wipe all jobs, task schedules, comments, attachments, notifications, and audit log entries across all fields in the database. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowClearModal(false)}
                disabled={isClearing}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                isLoading={isClearing}
                onClick={async () => {
                  setIsClearing(true);
                  try {
                    if (onClearAllData) {
                      await onClearAllData();
                    } else {
                      await clearAllDatabaseData();
                    }
                    success('All Data Cleared', 'All jobs, logs, notifications, and task data have been permanently removed.');
                    setShowClearModal(false);
                  } catch (err: any) {
                    error('Failed to clear data', err.message);
                  } finally {
                    setIsClearing(false);
                  }
                }}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                Yes, Clear All Data
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
