import React, { useState } from 'react';
import { 
  Bell, 
  CheckCheck, 
  Mail, 
  Briefcase, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  ExternalLink,
  Trash2
} from 'lucide-react';
import { AppNotification, Job } from '../../types';
import { Button } from '../ui/Button';
import { formatDateTimeDisplay } from '../../lib/utils';

interface NotificationCenterViewProps {
  notifications: AppNotification[];
  jobs: Job[];
  onMarkAsRead: (id: string) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
  onSelectJob: (job: Job) => void;
  onOpenEmailPreview: () => void;
}

export function NotificationCenterView({
  notifications,
  jobs,
  onMarkAsRead,
  onMarkAllAsRead,
  onSelectJob,
  onOpenEmailPreview,
}: NotificationCenterViewProps) {
  const [filterType, setFilterType] = useState<string>('ALL');

  const filtered = notifications.filter((n) => {
    if (filterType === 'UNREAD') return !n.isRead;
    if (filterType === 'REMINDER') return n.type === 'JOB_REMINDER';
    if (filterType === 'ASSIGNMENT') return n.type === 'JOB_ASSIGNMENT';
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleNotificationClick = (n: AppNotification) => {
    if (!n.isRead) {
      onMarkAsRead(n.id);
    }
    if (n.jobId) {
      const matchJob = jobs.find((j) => j.id === n.jobId);
      if (matchJob) {
        onSelectJob(matchJob);
      }
    }
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'JOB_REMINDER':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'JOB_ASSIGNMENT':
        return <Briefcase className="w-4 h-4 text-indigo-600" />;
      case 'JOB_COMPLETED':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'JOB_CANCELLED':
        return <AlertTriangle className="w-4 h-4 text-rose-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Notification Center
          </h1>
          <p className="text-xs text-slate-500">
            {unreadCount > 0 ? `${unreadCount} unread alerts` : 'All alerts read'} • Automated 1-day reminders and job assignment tracking
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenEmailPreview}
            className="text-blue-600 border-blue-200 hover:bg-blue-50"
          >
            <Mail className="w-3.5 h-3.5 mr-1.5" />
            Simulate Gmail Dispatch
          </Button>

          {unreadCount > 0 && (
            <Button size="sm" onClick={onMarkAllAsRead} variant="secondary">
              <CheckCheck className="w-3.5 h-3.5 mr-1.5" />
              Mark All as Read
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold overflow-x-auto">
        <button
          onClick={() => setFilterType('ALL')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            filterType === 'ALL'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          All Alerts ({notifications.length})
        </button>
        <button
          onClick={() => setFilterType('UNREAD')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            filterType === 'UNREAD'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Unread ({unreadCount})
        </button>
        <button
          onClick={() => setFilterType('REMINDER')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            filterType === 'REMINDER'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          1-Day Reminders
        </button>
        <button
          onClick={() => setFilterType('ASSIGNMENT')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            filterType === 'ASSIGNMENT'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Job Assignments
        </button>
      </div>

      {/* Notifications List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
            No notifications in this category.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => handleNotificationClick(n)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                n.isRead
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-80'
                  : 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800 shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-white dark:bg-slate-800 shadow-2xs border border-slate-200 dark:border-slate-700 shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>

                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {n.title}
                    </span>
                    {n.jobNo && (
                      <span className="px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-mono text-[10px] font-bold">
                        {n.jobNo}
                      </span>
                    )}
                    {n.emailSent && (
                      <span className="px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold flex items-center gap-1">
                        <Mail className="w-3 h-3" /> Gmail Sent
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {n.message}
                  </p>
                  <div className="text-[10px] text-slate-400 pt-1">
                    {formatDateTimeDisplay(n.sentAt || n.createdAt)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
                )}
                {n.jobId && (
                  <ExternalLink className="w-4 h-4 text-slate-400 hover:text-blue-600 transition-colors" />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
