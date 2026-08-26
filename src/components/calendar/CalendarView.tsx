import React, { useState } from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  addDays, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  addWeeks,
  subWeeks,
  parseISO
} from 'date-fns';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Plus, 
  Filter, 
  Layers, 
  Clock, 
  User, 
  MapPin,
  AlertTriangle
} from 'lucide-react';
import { Job, UserProfile, Department, JobPriority, JobStatus } from '../../types';
import { useAuth } from '../../lib/auth-context';
import { Button } from '../ui/Button';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '../../lib/constants';

interface CalendarViewProps {
  jobs: Job[];
  users: UserProfile[];
  departments: Department[];
  onSelectJob: (job: Job) => void;
  onSelectDateToCreate: (dateStr: string) => void;
}

export function CalendarView({
  jobs,
  users,
  departments,
  onSelectJob,
  onSelectDateToCreate,
}: CalendarViewProps) {
  const { profile, role } = useAuth();
  const isAdmin = role === 'ADMIN';

  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'agenda'>('month');
  const [colorMode, setColorMode] = useState<'status' | 'priority'>('status');

  // Filters
  const [filterAssignee, setFilterAssignee] = useState<string>(isAdmin ? 'ALL' : profile?.uid || 'ALL');
  const [filterDepartment, setFilterDepartment] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  // Filtered jobs
  const filteredJobs = jobs.filter((job) => {
    if (filterAssignee !== 'ALL' && job.assignedTo !== filterAssignee) return false;
    if (filterDepartment !== 'ALL' && job.department !== filterDepartment) return false;
    if (filterStatus !== 'ALL' && job.status !== filterStatus) return false;
    return true;
  });

  const nextPeriod = () => {
    if (viewMode === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 7));
  };

  const prevPeriod = () => {
    if (viewMode === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, -7));
  };

  const goToToday = () => setCurrentDate(new Date());

  // Render Month Grid
  const renderMonthDays = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const rows = [];
    let days = [];
    let day = startDate;

    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const formattedDate = format(day, 'yyyy-MM-dd');
        const dayNumber = format(day, 'd');
        const isCurrentMonth = isSameMonth(day, monthStart);
        const isToday = isSameDay(day, new Date());
        const currentDayStr = formattedDate;

        const dayJobs = filteredJobs.filter((j) => j.startDate === currentDayStr);

        days.push(
          <div
            key={formattedDate}
            onClick={() => onSelectDateToCreate(currentDayStr)}
            className={`min-h-[110px] sm:min-h-[130px] p-1.5 sm:p-2 border-b border-r border-slate-200 dark:border-slate-800 transition-colors cursor-pointer group flex flex-col justify-between ${
              !isCurrentMonth
                ? 'bg-slate-50/50 dark:bg-slate-900/40 text-slate-300 dark:text-slate-600'
                : 'bg-white dark:bg-slate-900 hover:bg-blue-50/30 dark:hover:bg-blue-950/20'
            }`}
          >
            {/* Top Date Header */}
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                  isToday
                    ? 'bg-blue-600 text-white shadow-xs'
                    : isCurrentMonth
                    ? 'text-slate-800 dark:text-slate-200'
                    : 'text-slate-400'
                }`}
              >
                {dayNumber}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectDateToCreate(currentDayStr);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-blue-600 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-opacity"
                title="Schedule job on this date"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Jobs in Day */}
            <div className="mt-1 space-y-1 overflow-y-auto max-h-[85px]">
              {dayJobs.slice(0, 3).map((job) => {
                const statusConf = STATUS_CONFIG[job.status] || STATUS_CONFIG.PLANNED;
                const priorityConf = PRIORITY_CONFIG[job.priority] || PRIORITY_CONFIG.LOW;

                const bgClass =
                  colorMode === 'status'
                    ? statusConf.color
                    : priorityConf.color;

                return (
                  <div
                    key={job.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectJob(job);
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold border truncate cursor-pointer transition-transform hover:scale-[1.02] shadow-2xs ${bgClass}`}
                    title={`${job.jobNo}: ${job.title} (${job.startTime} - ${job.endTime})`}
                  >
                    <span className="font-mono opacity-80 mr-1">{job.startTime}</span>
                    <span>{job.title}</span>
                  </div>
                );
              })}
              {dayJobs.length > 3 && (
                <div className="text-[10px] font-bold text-slate-500 pl-1">
                  +{dayJobs.length - 3} more jobs
                </div>
              )}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div key={day.toISOString()} className="grid grid-cols-7">
          {days}
        </div>
      );
      days = [];
    }

    return (
      <div className="border-l border-t border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {/* Week Day Header */}
        <div className="grid grid-cols-7 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-center py-2 text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
          {weekDays.map((wd) => (
            <div key={wd}>{wd}</div>
          ))}
        </div>
        {rows}
      </div>
    );
  };

  // Render Agenda View
  const renderAgenda = () => {
    const sortedJobs = [...filteredJobs].sort(
      (a, b) => new Date(`${a.startDate}T${a.startTime}`).getTime() - new Date(`${b.startDate}T${b.startTime}`).getTime()
    );

    return (
      <div className="space-y-3">
        {sortedJobs.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-sm">
            No scheduled jobs match the selected filter criteria.
          </div>
        ) : (
          sortedJobs.map((job) => (
            <div
              key={job.id}
              onClick={() => onSelectJob(job)}
              className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-all cursor-pointer shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                    {job.jobNo}
                  </span>
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-md border bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {job.category}
                  </span>
                  <span className="text-xs font-bold text-slate-400">• {job.department}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {job.title}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {job.startDate} @ {job.startTime} - {job.endTime}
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
                <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${STATUS_CONFIG[job.status].color}`}>
                  {STATUS_CONFIG[job.status].label}
                </span>
                <span className={`px-2 py-1 text-xs font-bold rounded-lg border uppercase ${PRIORITY_CONFIG[job.priority].color}`}>
                  {job.priority}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Calendar Toolbar: Nav controls, Month Header, View Toggle, Color Mode */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        {/* Navigation buttons and title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            <button
              onClick={prevPeriod}
              className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={goToToday}
              className="px-3 py-1 text-xs font-bold hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={nextPeriod}
              className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
        </div>

        {/* View Mode & Color By Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Color Scheme Picker */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 text-xs font-semibold">
            <span className="text-[10px] text-slate-400 px-2 font-bold uppercase">Color by:</span>
            <button
              onClick={() => setColorMode('status')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                colorMode === 'status'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Status
            </button>
            <button
              onClick={() => setColorMode('priority')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                colorMode === 'priority'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Priority
            </button>
          </div>

          {/* View Mode Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 text-xs font-semibold">
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setViewMode('agenda')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'agenda'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Agenda
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-1.5 text-slate-400 font-bold">
          <Filter className="w-3.5 h-3.5" />
          <span>Filters:</span>
        </div>

        {/* Assignee Filter */}
        <select
          value={filterAssignee}
          onChange={(e) => setFilterAssignee(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-slate-700 dark:text-slate-200"
        >
          <option value="ALL">All Team Members</option>
          {profile && <option value={profile.uid}>My Assigned Jobs Only</option>}
          {users.map((u) => (
            <option key={u.uid} value={u.uid}>
              {u.displayName}
            </option>
          ))}
        </select>

        {/* Department Filter */}
        <select
          value={filterDepartment}
          onChange={(e) => setFilterDepartment(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-slate-700 dark:text-slate-200"
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>

        {/* Status Filter */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 text-slate-700 dark:text-slate-200"
        >
          <option value="ALL">All Statuses</option>
          {(['PLANNED', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED'] as JobStatus[]).map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>

        <span className="ml-auto text-[11px] text-slate-400">
          Showing <strong>{filteredJobs.length}</strong> jobs
        </span>
      </div>

      {/* Main View Area */}
      {viewMode === 'month' ? renderMonthDays() : renderAgenda()}
    </div>
  );
}
