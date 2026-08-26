import React, { useState } from 'react';
import { 
  BarChart3, 
  Download, 
  Clock, 
  TrendingUp, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  User, 
  Filter 
} from 'lucide-react';
import { Job, UserProfile, Department } from '../../types';
import { Button } from '../ui/Button';
import { exportJobsToCSV, formatDateDisplay } from '../../lib/utils';
import { StatusBadge, PriorityBadge } from '../ui/Badge';

interface ReportsViewProps {
  jobs: Job[];
  users: UserProfile[];
  departments: Department[];
  onSelectJob: (job: Job) => void;
}

export function ReportsView({
  jobs,
  users,
  departments,
  onSelectJob,
}: ReportsViewProps) {
  const [timeframe, setTimeframe] = useState<'all' | '30days' | '7days'>('all');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  // Filter jobs by timeframe
  const filteredJobs = jobs.filter((job) => {
    if (selectedDept !== 'ALL' && job.department !== selectedDept) return false;
    if (timeframe === 'all') return true;

    const jDate = new Date(job.startDate);
    const now = new Date();
    const daysAgo = timeframe === '7days' ? 7 : 30;
    const pastDate = new Date();
    pastDate.setDate(now.getDate() - daysAgo);

    return jDate >= pastDate;
  });

  // Calculate Aggregates
  const completedWithActuals = filteredJobs.filter(
    (j) => j.status === 'COMPLETED' && j.actualHours !== undefined
  );
  const totalEstimatedHours = filteredJobs.reduce((acc, j) => acc + (j.estimatedHours || 0), 0);
  const totalActualHours = completedWithActuals.reduce((acc, j) => acc + (j.actualHours || 0), 0);
  const totalVariance = totalActualHours - completedWithActuals.reduce((acc, j) => acc + j.estimatedHours, 0);

  // Group by Department
  const departmentStats = departments.map((dept) => {
    const deptJobs = filteredJobs.filter((j) => j.department === dept.name);
    const completed = deptJobs.filter((j) => j.status === 'COMPLETED').length;
    const est = deptJobs.reduce((acc, j) => acc + (j.estimatedHours || 0), 0);
    const act = deptJobs
      .filter((j) => j.actualHours !== undefined)
      .reduce((acc, j) => acc + (j.actualHours || 0), 0);

    return {
      department: dept.name,
      code: dept.code,
      total: deptJobs.length,
      completed,
      estimatedHours: est,
      actualHours: act,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header with Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            Actual Job & Labor Efficiency Report
          </h1>
          <p className="text-xs text-slate-500">
            Estimated vs Actual Hours Variance Analysis & Performance Tracking
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => exportJobsToCSV(filteredJobs)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Download Full CSV Report
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-500">Timeframe:</span>
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 font-semibold">
            {(['all', '30days', '7days'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  timeframe === t
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t === 'all' ? 'All Time' : t === '30days' ? 'Last 30 Days' : 'Last 7 Days'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-500">Department:</span>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Total Estimated Hours
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
            {totalEstimatedHours.toFixed(1)} <span className="text-sm font-normal text-slate-400">hrs</span>
          </div>
          <div className="text-[11px] text-slate-500">Planned work duration</div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Actual Completed Hours
          </div>
          <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 font-mono">
            {totalActualHours.toFixed(1)} <span className="text-sm font-normal text-slate-400">hrs</span>
          </div>
          <div className="text-[11px] text-slate-500">
            Across {completedWithActuals.length} finished jobs
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Overall Variance
          </div>
          <div
            className={`text-2xl font-extrabold font-mono ${
              totalVariance > 0 ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {totalVariance > 0 ? `+${totalVariance.toFixed(1)}` : totalVariance.toFixed(1)}{' '}
            <span className="text-sm font-normal text-slate-400">hrs</span>
          </div>
          <div className="text-[11px] text-slate-500">
            {totalVariance > 0 ? 'Over estimated by labor' : 'Completed ahead or on time'}
          </div>
        </div>
      </div>

      {/* Actual vs Estimated Jobs Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Job Hours Breakdown & Labor Difference
          </h2>
          <span className="text-[11px] text-slate-400">{filteredJobs.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase tracking-wider font-bold">
                <th className="py-2.5 px-4">Job Details</th>
                <th className="py-2.5 px-4">Assignee</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Estimated</th>
                <th className="py-2.5 px-4 text-right">Actual</th>
                <th className="py-2.5 px-4 text-right">Variance</th>
                <th className="py-2.5 px-4">Completion Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredJobs.map((job) => {
                const isDone = job.status === 'COMPLETED';
                const actual = job.actualHours !== undefined ? job.actualHours : '-';
                const variance =
                  job.actualHours !== undefined
                    ? job.actualHours - job.estimatedHours
                    : null;

                return (
                  <tr
                    key={job.id}
                    onClick={() => onSelectJob(job)}
                    className="hover:bg-blue-50/30 dark:hover:bg-blue-950/20 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-blue-600 text-[11px]">
                        {job.jobNo}
                      </div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {job.title}
                      </div>
                      <div className="text-[10px] text-slate-400">{job.department}</div>
                    </td>

                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {job.assignedToName || 'Unassigned'}
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={job.status} />
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {job.estimatedHours}h
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {actual !== '-' ? `${actual}h` : '-'}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {variance !== null ? (
                        <span
                          className={
                            variance > 0
                              ? 'text-rose-500'
                              : variance < 0
                              ? 'text-emerald-500'
                              : 'text-slate-500'
                          }
                        >
                          {variance > 0 ? `+${variance.toFixed(1)}h` : `${variance.toFixed(1)}h`}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      {job.completionNote || '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Department Breakdown Grid */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          Department Workload & Delivery Summary
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {departmentStats.map((ds) => (
            <div
              key={ds.code}
              className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                  {ds.department}
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded font-bold">
                  {ds.code}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-center text-xs">
                <div className="p-1 bg-white dark:bg-slate-900 rounded-lg">
                  <div className="text-[10px] text-slate-400">Total</div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">{ds.total}</div>
                </div>
                <div className="p-1 bg-white dark:bg-slate-900 rounded-lg">
                  <div className="text-[10px] text-slate-400">Done</div>
                  <div className="font-bold text-emerald-600">{ds.completed}</div>
                </div>
                <div className="p-1 bg-white dark:bg-slate-900 rounded-lg">
                  <div className="text-[10px] text-slate-400">Actual</div>
                  <div className="font-bold text-blue-600">{ds.actualHours}h</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
