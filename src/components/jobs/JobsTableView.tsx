import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  User, 
  MapPin, 
  ArrowUpDown,
  MoreVertical,
  CheckCircle2
} from 'lucide-react';
import { Job, UserProfile, Department, JobCategory, JobStatus, JobPriority } from '../../types';
import { StatusBadge, PriorityBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { formatDateDisplay, exportJobsToCSV, isJobOverdue } from '../../lib/utils';
import { useAuth } from '../../lib/auth-context';

interface JobsTableViewProps {
  jobs: Job[];
  users: UserProfile[];
  departments: Department[];
  categories: JobCategory[];
  onSelectJob: (job: Job) => void;
  onOpenCreateJob: () => void;
}

export function JobsTableView({
  jobs,
  users,
  departments,
  categories,
  onSelectJob,
  onOpenCreateJob,
}: JobsTableViewProps) {
  const { role } = useAuth();

  // Search & Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [assignedFilter, setAssignedFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'startDate' | 'priority'>('newest');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Filtering Logic
  const filteredJobs = jobs.filter((job) => {
    // Search matching
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchNo = job.jobNo.toLowerCase().includes(q);
      const matchTitle = job.title.toLowerCase().includes(q);
      const matchDesc = job.description.toLowerCase().includes(q);
      const matchLoc = job.location.toLowerCase().includes(q);
      const matchAssignee = (job.assignedToName || '').toLowerCase().includes(q);
      const matchTag = job.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchNo && !matchTitle && !matchDesc && !matchLoc && !matchAssignee && !matchTag) {
        return false;
      }
    }

    if (statusFilter !== 'ALL' && job.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && job.priority !== priorityFilter) return false;
    if (departmentFilter !== 'ALL' && job.department !== departmentFilter) return false;
    if (categoryFilter !== 'ALL' && job.category !== categoryFilter) return false;
    if (assignedFilter !== 'ALL' && job.assignedTo !== assignedFilter) return false;

    return true;
  });

  // Sorting Logic
  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (sortBy === 'startDate') return new Date(`${a.startDate}T${a.startTime}`).getTime() - new Date(`${b.startDate}T${b.startTime}`).getTime();
    if (sortBy === 'priority') {
      const pWeights = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
      return pWeights[b.priority] - pWeights[a.priority];
    }
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(sortedJobs.length / pageSize) || 1;
  const paginatedJobs = sortedJobs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            Actual Job Management
          </h1>
          <p className="text-xs text-slate-500">
            Total {jobs.length} jobs in database • Filtered {filteredJobs.length} records
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportJobsToCSV(filteredJobs)}
            title="Export filtered records to CSV"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export CSV
          </Button>

          <Button size="sm" onClick={onOpenCreateJob} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Create Job
          </Button>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Box */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by job no, title, description, location, tag..."
              className="w-full pl-9 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            >
              <option value="newest">Sort: Newest Created</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="startDate">Sort: Scheduled Start Date</option>
              <option value="priority">Sort: Highest Priority</option>
            </select>
          </div>
        </div>

        {/* Dropdown Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Status: All</option>
            {(['PLANNED', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED'] as JobStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Priority: All</option>
            {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as JobPriority[]).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Department Filter */}
          <select
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Department: All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Category: All</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Assignee Filter */}
          <select
            value={assignedFilter}
            onChange={(e) => {
              setAssignedFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200 col-span-2 sm:col-span-1"
          >
            <option value="ALL">Assigned To: All</option>
            {users.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.displayName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Job No & Title</th>
                <th className="py-3 px-4">Category & Dept</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4">Scheduled Time</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status & Progress</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                    No jobs match the specified criteria.
                  </td>
                </tr>
              ) : (
                paginatedJobs.map((job) => {
                  const overdue = isJobOverdue(job);
                  return (
                    <tr
                      key={job.id}
                      onClick={() => onSelectJob(job)}
                      className={`hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors cursor-pointer ${
                        overdue ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
                      }`}
                    >
                      {/* Job No & Title */}
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400 text-[11px]">
                          {job.jobNo}
                        </div>
                        <div className="font-bold text-slate-900 dark:text-slate-100 text-xs mt-0.5">
                          {job.title}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          <span>{job.location}</span>
                        </div>
                      </td>

                      {/* Category & Dept */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {job.category}
                        </div>
                        <div className="text-[10px] text-slate-400">{job.department}</div>
                      </td>

                      {/* Assigned To */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {job.assignedToName || 'Unassigned'}
                        </div>
                        <div className="text-[10px] text-slate-400">{job.assignedToEmail}</div>
                      </td>

                      {/* Scheduled Time */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatDateDisplay(job.startDate)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {job.startTime} - {job.endTime} ({job.estimatedHours}h est.)
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3 px-4">
                        <PriorityBadge priority={job.priority} />
                      </td>

                      {/* Status & Progress */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={job.status} />
                          {overdue && (
                            <span className="text-[10px] font-bold text-rose-600">OVERDUE</span>
                          )}
                        </div>
                        <div className="w-24 bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div
                            className={`h-full ${
                              job.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${job.progress}%` }}
                          />
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectJob(job);
                          }}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1"
            >
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>
              Showing {(currentPage - 1) * pageSize + 1} -{' '}
              {Math.min(currentPage * pageSize, sortedJobs.length)} of {sortedJobs.length} jobs
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="font-bold">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
