import React from 'react';
import { 
  Briefcase, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  Calendar as CalendarIcon, 
  ArrowUpRight, 
  Plus, 
  Mail, 
  Sparkles,
  User,
  MapPin,
  Play,
  Check
} from 'lucide-react';
import { Job, UserProfile } from '../../types';
import { useAuth } from '../../lib/auth-context';
import { StatusBadge, PriorityBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { isJobOverdue, formatDateDisplay } from '../../lib/utils';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '../../lib/constants';

interface DashboardViewProps {
  jobs: Job[];
  users: UserProfile[];
  onSelectJob: (job: Job) => void;
  onOpenCreateJob: () => void;
  onOpenEmailPreview: () => void;
  onNavigateToTab: (tab: string) => void;
}

export function DashboardView({
  jobs,
  users,
  onSelectJob,
  onOpenCreateJob,
  onOpenEmailPreview,
  onNavigateToTab,
}: DashboardViewProps) {
  const { profile, role } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];

  // Calculate statistics
  const todayJobs = jobs.filter((j) => j.startDate === todayStr);
  const inProgressJobs = jobs.filter((j) => j.status === 'IN_PROGRESS');
  const completedJobs = jobs.filter((j) => j.status === 'COMPLETED');
  const overdueJobs = jobs.filter((j) => isJobOverdue(j));
  const urgentJobs = jobs.filter(
    (j) => (j.priority === 'URGENT' || j.priority === 'HIGH') && j.status !== 'COMPLETED' && j.status !== 'CANCELLED'
  );

  // Next 7 days upcoming jobs
  const now = new Date();
  const next7Days = new Date();
  next7Days.setDate(now.getDate() + 7);
  const upcomingJobs = jobs.filter((j) => {
    if (j.status === 'COMPLETED' || j.status === 'CANCELLED') return false;
    const jDate = new Date(j.startDate);
    return jDate > now && jDate <= next7Days;
  });

  // Calculate greeting time
  const currentHour = new Date().getHours();
  const greeting = currentHour < 12 ? 'Good Morning' : currentHour < 18 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="space-y-6">
      {/* Top Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-white/20 text-[11px] font-bold tracking-wider uppercase">
              {role} Workspace
            </span>
            <span className="text-blue-100 text-xs font-semibold">
              • {profile?.department || 'Operations'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {greeting}, {profile?.displayName || 'Team Member'}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
            You have <strong className="text-white font-bold">{todayJobs.length} jobs</strong> scheduled for today and <strong className="text-white font-bold">{inProgressJobs.length} active</strong> in progress.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 shrink-0">
          <Button
            size="sm"
            onClick={onOpenEmailPreview}
            className="bg-white/15 hover:bg-white/25 text-white border-white/20 text-xs backdrop-blur-xs"
          >
            <Mail className="w-3.5 h-3.5 mr-1.5" />
            Gmail Reminder Tool
          </Button>

          <Button
            size="sm"
            onClick={onOpenCreateJob}
            className="bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold shadow-md"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Create Job
          </Button>
        </div>
      </div>

      {/* Overdue Jobs Alert Banner */}
      {overdueJobs.length > 0 && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-2xl flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-300 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-100 dark:bg-rose-900 rounded-xl text-rose-600 dark:text-rose-300">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">
                {overdueJobs.length} Overdue Job{overdueJobs.length > 1 ? 's' : ''} Require Immediate Attention
              </div>
              <div className="text-slate-600 dark:text-slate-400">
                End date passed without completion. Please check status and log actual hours.
              </div>
            </div>
          </div>
          <Button
            size="sm"
            variant="danger"
            onClick={() => onNavigateToTab('jobs')}
            className="shrink-0"
          >
            View Overdue Jobs
          </Button>
        </div>
      )}

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Jobs */}
        <div 
          onClick={() => onNavigateToTab('jobs')}
          className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 cursor-pointer transition-all space-y-2"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Today's Jobs</span>
            <CalendarIcon className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {todayJobs.length}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Scheduled for {todayStr}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* In Progress */}
        <div 
          onClick={() => onNavigateToTab('jobs')}
          className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 cursor-pointer transition-all space-y-2"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">In Progress</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
            {inProgressJobs.length}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Currently active</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* Completed Jobs */}
        <div 
          onClick={() => onNavigateToTab('jobs')}
          className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 cursor-pointer transition-all space-y-2"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {completedJobs.length}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>100% finished</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        {/* Overdue */}
        <div 
          onClick={() => onNavigateToTab('jobs')}
          className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-rose-500 cursor-pointer transition-all space-y-2"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Overdue</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
            {overdueJobs.length}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Past deadline</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Main Grid: Today's Timeline (Left) & Upcoming + Urgent (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule Timeline (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Today's Actual Schedule ({todayJobs.length})
              </h2>
            </div>
            <button
              onClick={() => onNavigateToTab('calendar')}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Open Full Calendar →
            </button>
          </div>

          <div className="space-y-3">
            {todayJobs.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                No jobs scheduled for today yet. Click "Create Job" or select a date in Calendar.
              </div>
            ) : (
              todayJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => onSelectJob(job)}
                  className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-all cursor-pointer shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                        {job.jobNo}
                      </span>
                      <StatusBadge status={job.status} />
                      <PriorityBadge priority={job.priority} />
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 transition-colors">
                      {job.title}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        {job.startTime} - {job.endTime}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {job.assignedToName || 'Unassigned'}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {job.location}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right text-xs">
                      <div className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                        {job.progress}%
                      </div>
                      <div className="text-[10px] text-slate-400">{job.estimatedHours}h est.</div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Sidebar: Upcoming & Urgent Work orders */}
        <div className="space-y-6">
          {/* Urgent Jobs Card */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Urgent & High Priority
              </span>
              <span className="text-xs font-bold text-slate-400">{urgentJobs.length}</span>
            </div>

            <div className="space-y-2">
              {urgentJobs.slice(0, 3).map((job) => (
                <div
                  key={job.id}
                  onClick={() => onSelectJob(job)}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-blue-50/50 cursor-pointer transition-colors border border-slate-100 dark:border-slate-700/60"
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-mono font-bold text-blue-600">{job.jobNo}</span>
                    <PriorityBadge priority={job.priority} />
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    {job.title}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {formatDateDisplay(job.startDate)} • {job.assignedToName}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming 7 Days Card */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5 text-blue-600" /> Upcoming (7 Days)
              </span>
              <span className="text-xs font-bold text-slate-400">{upcomingJobs.length}</span>
            </div>

            <div className="space-y-2">
              {upcomingJobs.slice(0, 4).map((job) => (
                <div
                  key={job.id}
                  onClick={() => onSelectJob(job)}
                  className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors border border-slate-100 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {job.title}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0 ml-2">
                      {job.startDate}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-between">
                    <span>{job.assignedToName || 'Unassigned'}</span>
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">{job.category}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
