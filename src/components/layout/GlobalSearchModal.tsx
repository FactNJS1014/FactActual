import React, { useState, useEffect, useRef } from 'react';
import { Search, Briefcase, User, Building2, Tag, ArrowRight, X } from 'lucide-react';
import { Job, UserProfile, Department } from '../../types';
import { PriorityBadge, StatusBadge } from '../ui/Badge';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobs: Job[];
  users: UserProfile[];
  departments?: Department[];
  onSelectJob: (job: Job) => void;
  onSelectUser?: (user: UserProfile) => void;
}

export function GlobalSearchModal({
  isOpen,
  onClose,
  jobs,
  users,
  departments = [],
  onSelectJob,
  onSelectUser = () => {},
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // Toggle open handled in parent or here
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanQuery = query.toLowerCase().trim();

  const filteredJobs = cleanQuery
    ? jobs.filter(
        (j) =>
          j.jobNo.toLowerCase().includes(cleanQuery) ||
          j.title.toLowerCase().includes(cleanQuery) ||
          j.description.toLowerCase().includes(cleanQuery) ||
          j.department.toLowerCase().includes(cleanQuery) ||
          (j.assignedToName && j.assignedToName.toLowerCase().includes(cleanQuery)) ||
          j.tags.some((t) => t.toLowerCase().includes(cleanQuery))
      )
    : jobs.slice(0, 4);

  const filteredUsers = cleanQuery
    ? users.filter(
        (u) =>
          u.displayName.toLowerCase().includes(cleanQuery) ||
          u.email.toLowerCase().includes(cleanQuery) ||
          u.department.toLowerCase().includes(cleanQuery) ||
          u.position.toLowerCase().includes(cleanQuery)
      )
    : [];

  const filteredDepts = cleanQuery
    ? departments.filter(
        (d) =>
          d.name.toLowerCase().includes(cleanQuery) ||
          d.code.toLowerCase().includes(cleanQuery)
      )
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-10">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by job title, job number, team member, department, tag..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="ml-2 px-2 py-0.5 text-[10px] font-mono bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-500">
            ESC
          </kbd>
        </div>

        {/* Search Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {/* Jobs Section */}
          {filteredJobs.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Jobs ({filteredJobs.length})</span>
              </div>
              <div className="space-y-1 mt-1">
                {filteredJobs.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => {
                      onSelectJob(job);
                      onClose();
                    }}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all cursor-pointer group"
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                          {job.jobNo}
                        </span>
                        <StatusBadge status={job.status} />
                        <PriorityBadge priority={job.priority} />
                      </div>
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {job.title}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>{job.startDate} ({job.startTime} - {job.endTime})</span>
                        <span>•</span>
                        <span>{job.assignedToName || 'Unassigned'}</span>
                        <span>•</span>
                        <span>{job.department}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Team Members Section */}
          {filteredUsers.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>Team Members ({filteredUsers.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-1">
                {filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    onClick={() => {
                      onSelectUser(u);
                      onClose();
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-100 dark:border-slate-800 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
                      {u.displayName.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {u.displayName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {u.position} ({u.role})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Departments Section */}
          {filteredDepts.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                <span>Departments</span>
              </div>
              <div className="flex flex-wrap gap-2 mt-1 px-3">
                {filteredDepts.map((d) => (
                  <span
                    key={d.id}
                    className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg"
                  >
                    {d.name} ({d.code})
                  </span>
                ))}
              </div>
            </div>
          )}

          {cleanQuery && filteredJobs.length === 0 && filteredUsers.length === 0 && filteredDepts.length === 0 && (
            <div className="text-center py-8 text-slate-400 text-sm">
              No matching jobs, users, or departments found for "{query}"
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Navigate with mouse or keyboard</span>
          <span>Tip: Filter by job number or tag</span>
        </div>
      </div>
    </div>
  );
}
