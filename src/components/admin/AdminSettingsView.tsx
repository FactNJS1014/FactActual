import React, { useState } from 'react';
import { 
  Sliders, 
  Clock, 
  Mail, 
  ShieldCheck, 
  Database, 
  Server, 
  Save,
  CheckCircle2,
  RefreshCw,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import { SystemSettings } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import { recordAuditLog, clearAllDatabaseData } from '../../lib/db-service';
import { useAuth } from '../../lib/auth-context';

interface AdminSettingsViewProps {
  settings: SystemSettings;
  onSaveSettings: (settings: SystemSettings) => Promise<void>;
  onTriggerCronReminder: () => Promise<any>;
  onClearAllData?: () => Promise<void>;
}

export function AdminSettingsView({
  settings,
  onSaveSettings,
  onTriggerCronReminder,
  onClearAllData,
}: AdminSettingsViewProps) {
  const { profile } = useAuth();
  const { success, error } = useToast();

  const [formData, setFormData] = useState<SystemSettings>({ ...settings });
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingCron, setIsTestingCron] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveSettings(formData);
      await recordAuditLog(
        profile?.uid || 'admin',
        profile?.displayName || 'Admin',
        profile?.email || 'admin@factactualjob.com',
        'UPDATE_SYSTEM_SETTINGS',
        'SETTING',
        'Updated global system and cron reminder configuration'
      );
      success('Settings Saved', 'System configuration updated successfully.');
    } catch (err: any) {
      error('Failed to save settings', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTriggerCron = async () => {
    setIsTestingCron(true);
    try {
      const res = await onTriggerCronReminder();
      success('Cron Test Successful', `Processed: ${res.sentCount} sent, ${res.skippedCount} skipped.`);
    } catch (e: any) {
      error('Cron failed', e.message);
    } finally {
      setIsTestingCron(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-600" />
            System & Cloud Scheduler Configuration
          </h1>
          <p className="text-xs text-slate-500">
            Configure automated daily Gmail reminder cron hooks, server timezone, and security policies
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Scheduled Reminders & Cloud Scheduler Box */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Automated 1-Day Gmail Reminder Hook
              </h2>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleTriggerCron}
              isLoading={isTestingCron}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Test Cron API Endpoint
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cloud Scheduler Schedule (Cron Expression)
              </label>
              <input
                type="text"
                value={formData.reminderCronSchedule}
                onChange={(e) => setFormData({ ...formData, reminderCronSchedule: e.target.value })}
                className="w-full text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Default: <code>0 8 * * *</code> (Runs daily at 08:00 Asia/Bangkok)
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Default Application Timezone
              </label>
              <input
                type="text"
                value={formData.defaultTimezone}
                onChange={(e) => setFormData({ ...formData, defaultTimezone: e.target.value })}
                className="w-full text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" />
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Enable Automatic 1-Day Before Gmail Dispatch
                </div>
                <div className="text-[10px] text-slate-500">
                  Sends scheduled email reminders to assigned users 1 day before Job Start Date
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={formData.autoSendGmailReminders}
              onChange={(e) => setFormData({ ...formData, autoSendGmailReminders: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* General Application Metadata */}
        <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Company & Storage Limits
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                System Brand Display Name
              </label>
              <input
                type="text"
                value={formData.appName}
                onChange={(e) => setFormData({ ...formData, appName: e.target.value })}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Company / Organization Legal Entity
              </label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Max Attachment File Size (MB)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={formData.maxFileUploadSizeMB}
                onChange={(e) => setFormData({ ...formData, maxFileUploadSizeMB: parseInt(e.target.value) || 10 })}
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <Button size="sm" type="submit" isLoading={isSaving} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Save Configuration Changes
          </Button>
        </div>
      </form>

      {/* Danger Zone: Clear All System Data */}
      <div className="p-5 bg-rose-50/50 dark:bg-rose-950/20 rounded-2xl border border-rose-200 dark:border-rose-900/40 shadow-xs space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              <h2 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Data Management: Clear All Data in All Fields
              </h2>
            </div>
            <p className="text-xs text-rose-700/80 dark:text-rose-300/80 max-w-xl">
              Permanently purge all job schedules, histories, comments, attachments, notifications, and system audit logs to start completely fresh.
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

      {/* Clear Confirmation Modal */}
      {showClearModal && (
        <Modal
          isOpen={showClearModal}
          onClose={() => setShowClearModal(false)}
          title="Confirm Clear All System Data"
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/40 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-800 dark:text-rose-200 space-y-1">
                <p className="font-bold">Are you sure you want to permanently clear all data?</p>
                <p className="leading-relaxed">
                  This will delete all jobs, task assignments, progress updates, comments, attachments, notifications, and audit records across the system.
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
                    await recordAuditLog(
                      profile?.uid || 'admin',
                      profile?.displayName || 'Admin',
                      profile?.email || 'admin@factactualjob.com',
                      'CLEAR_ALL_DATA',
                      'SETTING',
                      'Cleared all jobs, history, comments, and notifications across all fields.'
                    );
                    success('All Data Cleared', 'System database cleared successfully.');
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
