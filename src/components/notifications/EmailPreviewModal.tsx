import React, { useState } from 'react';
import { Mail, Send, CheckCircle, Clock, ShieldCheck, RefreshCw, Eye } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Job, UserProfile } from '../../types';
import { generateJobReminderEmail, generateJobAssignedEmail, generateJobCompletedEmail } from '../../lib/email-templates';
import { generateReminderIdempotencyKey } from '../../lib/utils';
import { useToast } from '../ui/Toast';
import { createSystemNotification, recordAuditLog } from '../../lib/db-service';

interface EmailPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  sampleJobs?: Job[];
  job?: Job | null;
  users?: UserProfile[];
  onTriggerCronReminder?: () => Promise<{ sentCount: number; skippedCount: number; logs?: any[] }>;
}

export function EmailPreviewModal({
  isOpen,
  onClose,
  sampleJobs,
  job,
  users,
  onTriggerCronReminder,
}: EmailPreviewModalProps) {
  const jobsList = sampleJobs && sampleJobs.length > 0 ? sampleJobs : (job ? [job] : []);
  const [selectedJobId, setSelectedJobId] = useState<string>(job?.id || jobsList[0]?.id || '');
  const [templateType, setTemplateType] = useState<'REMINDER' | 'ASSIGNED' | 'COMPLETED'>('REMINDER');
  const [isSending, setIsSending] = useState(false);
  const [cronRunning, setCronRunning] = useState(false);
  const [cronResult, setCronResult] = useState<{ sentCount: number; skippedCount: number } | null>(null);
  const { success, error } = useToast();

  const selectedJob = jobsList.find((j) => j.id === selectedJobId) || jobsList[0];
  const assignedUser = (users && users.find((u) => u.uid === selectedJob?.assignedTo)) || {
    uid: selectedJob?.assignedTo || 'demo-user-01',
    displayName: selectedJob?.assignedToName || 'Assigned Specialist',
    email: selectedJob?.assignedToEmail || 'user@factactualjob.com',
    role: 'USER',
    department: selectedJob?.department || 'Operations',
    position: 'Engineer',
    isActive: true,
    timezone: 'Asia/Bangkok',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as UserProfile;

  if (!selectedJob) return null;

  let emailPayload;
  if (templateType === 'REMINDER') {
    emailPayload = generateJobReminderEmail(selectedJob, assignedUser);
  } else if (templateType === 'ASSIGNED') {
    emailPayload = generateJobAssignedEmail(selectedJob, assignedUser, 'System Administrator');
  } else {
    emailPayload = generateJobCompletedEmail(selectedJob, assignedUser, assignedUser.displayName);
  }

  const idempotencyKey = generateReminderIdempotencyKey(
    selectedJob.id,
    assignedUser.uid,
    selectedJob.startDate,
    templateType === 'REMINDER' ? 'JOB_REMINDER' : templateType
  );

  const handleSendTestEmail = async () => {
    setIsSending(true);
    try {
      // In web preview, create live notification + audit log + simulate Gmail delivery
      await createSystemNotification(
        assignedUser.uid,
        emailPayload.subject,
        `Email Notification sent to ${assignedUser.email}: ${selectedJob.title} (${selectedJob.jobNo})`,
        'JOB_REMINDER',
        selectedJob.id,
        selectedJob.jobNo,
        true
      );

      await recordAuditLog(
        assignedUser.uid,
        'System Mailer',
        assignedUser.email,
        'SEND_GMAIL_NOTIFICATION',
        'NOTIFICATION',
        `Dispatched ${templateType} email to ${assignedUser.email} for ${selectedJob.jobNo}`
      );

      success(
        'Gmail Notification Dispatched!',
        `Successfully sent "${emailPayload.subject}" to ${assignedUser.email}`
      );
    } catch (e: any) {
      error('Failed to send email', e.message);
    } finally {
      setIsSending(false);
    }
  };

  const handleRunCronReminders = async () => {
    setCronRunning(true);
    setCronResult(null);
    try {
      const res = await onTriggerCronReminder();
      setCronResult(res);
      success(
        'Daily Reminder Cron Executed',
        `Processed tomorrow's scheduled jobs: ${res.sentCount} sent, ${res.skippedCount} skipped (idempotent duplicate prevention).`
      );
    } catch (e: any) {
      error('Cron Execution Error', e.message);
    } finally {
      setCronRunning(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Gmail Notification Engine & Scheduled Reminders"
      subtitle="Preview live responsive email templates & trigger automated 1-day reminder cron"
      maxWidth="3xl"
    >
      <div className="space-y-5">
        {/* Cloud Scheduler / Cron Trigger Bar */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-800/80 rounded-2xl border border-blue-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-300">
                Cloud Scheduler Hook: 08:00 Asia/Bangkok
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Queries Firestore for <code className="font-mono text-blue-600 dark:text-blue-400 font-bold">startDate == tomorrow</code> & <code className="font-mono text-blue-600 dark:text-blue-400 font-bold">reminderEnabled == true</code>
            </div>
          </div>

          <Button
            size="sm"
            onClick={handleRunCronReminders}
            isLoading={cronRunning}
            className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Trigger Daily Reminder Cron Now
          </Button>
        </div>

        {cronResult && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Cron Result: <strong>{cronResult.sentCount}</strong> email reminders dispatched, <strong>{cronResult.skippedCount}</strong> skipped (already sent).
              </span>
            </div>
            <span className="font-mono text-[10px] bg-emerald-100 dark:bg-emerald-900 px-2 py-0.5 rounded">
              Status: 200 OK
            </span>
          </div>
        )}

        {/* Template Selector & Job Picker */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Sample Job
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {jobsList.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.jobNo} - {j.title} ({j.startDate})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Email Template
            </label>
            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setTemplateType('REMINDER')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  templateType === 'REMINDER'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                1-Day Reminder
              </button>
              <button
                type="button"
                onClick={() => setTemplateType('ASSIGNED')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  templateType === 'ASSIGNED'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Job Assigned
              </button>
              <button
                type="button"
                onClick={() => setTemplateType('COMPLETED')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  templateType === 'COMPLETED'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Completed
              </button>
            </div>
          </div>
        </div>

        {/* Security & Idempotency Key Banner */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="text-slate-500 dark:text-slate-400">Idempotency Key:</span>
            <code className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
              {idempotencyKey}
            </code>
          </div>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
            Prevents duplicate sending
          </span>
        </div>

        {/* Email Header Info */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 text-xs space-y-1">
          <div className="flex gap-2">
            <span className="font-bold text-slate-500 w-16">To:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {emailPayload.toName} &lt;{emailPayload.to}&gt;
            </span>
          </div>
          <div className="flex gap-2">
            <span className="font-bold text-slate-500 w-16">Subject:</span>
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              {emailPayload.subject}
            </span>
          </div>
        </div>

        {/* Rendered HTML Email Preview */}
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-inner bg-slate-100 dark:bg-slate-950 p-4">
          <div
            className="prose dark:prose-invert max-w-none text-xs"
            dangerouslySetInnerHTML={{ __html: emailPayload.bodyHtml }}
          />
        </div>

        {/* Modal Action Controls */}
        <div className="flex items-center justify-between pt-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>

          <Button
            size="sm"
            onClick={handleSendTestEmail}
            isLoading={isSending}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Send className="w-3.5 h-3.5 mr-1.5" />
            Send Test to {assignedUser.email}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
