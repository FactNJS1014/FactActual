import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  MapPin, 
  Tag as TagIcon, 
  Building2, 
  Sparkles,
  CheckCircle,
  Bell
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Job, UserProfile, Department, JobCategory, JobPriority } from '../../types';
import { generateJobNumber, calculateHourDifference, checkJobConflict } from '../../lib/utils';
import { jobSchema } from '../../lib/validations';
import { useToast } from '../ui/Toast';
import { PRIORITY_CONFIG } from '../../lib/constants';

interface CreateJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (jobData: Omit<Job, 'id'>) => Promise<void>;
  existingJobs: Job[];
  users: UserProfile[];
  departments: Department[];
  categories: JobCategory[];
  defaultDate?: string;
  initialDate?: string;
  defaultAssignedTo?: string;
}

export function CreateJobModal({
  isOpen,
  onClose,
  onSubmit,
  existingJobs,
  users,
  departments,
  categories,
  defaultDate,
  initialDate,
  defaultAssignedTo,
}: CreateJobModalProps) {
  const { error, warning } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todayStr = initialDate || defaultDate || new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: categories[0]?.name || 'Machine Maintenance',
    priority: 'HIGH' as JobPriority,
    assignedTo: defaultAssignedTo || users[2]?.uid || users[0]?.uid || '',
    department: departments[0]?.name || 'Maintenance & Facility',
    startDate: todayStr,
    startTime: '08:30',
    endDate: todayStr,
    endTime: '11:30',
    location: 'Building B - Production Line',
    estimatedHours: 3.0,
    reminderEnabled: true,
    reminderDaysBefore: 1,
    tagsInput: 'Maintenance, Production',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [conflictWarning, setConflictWarning] = useState<Job | null>(null);

  const jobNo = generateJobNumber(existingJobs.length);

  // Recalculate estimated hours automatically when time changes
  useEffect(() => {
    if (formData.startDate && formData.startTime && formData.endDate && formData.endTime) {
      const hrs = calculateHourDifference(
        formData.startDate,
        formData.startTime,
        formData.endDate,
        formData.endTime
      );
      setFormData((prev) => ({ ...prev, estimatedHours: hrs }));
    }
  }, [formData.startDate, formData.startTime, formData.endDate, formData.endTime]);

  // Check schedule conflict for assigned user
  useEffect(() => {
    if (formData.assignedTo && formData.startDate && formData.startTime && formData.endDate && formData.endTime) {
      const conflict = checkJobConflict(
        {
          assignedTo: formData.assignedTo,
          startDate: formData.startDate,
          startTime: formData.startTime,
          endDate: formData.endDate,
          endTime: formData.endTime,
        },
        existingJobs
      );
      if (conflict.hasConflict && conflict.conflictingJob) {
        setConflictWarning(conflict.conflictingJob);
      } else {
        setConflictWarning(null);
      }
    }
  }, [formData.assignedTo, formData.startDate, formData.startTime, formData.endDate, formData.endTime, existingJobs]);

  // When assigned user changes, auto-fill department if match found
  const handleUserChange = (uId: string) => {
    const selectedUser = users.find((u) => u.uid === uId);
    setFormData((prev) => ({
      ...prev,
      assignedTo: uId,
      department: selectedUser?.department || prev.department,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    const tags = formData.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const rawData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      priority: formData.priority,
      department: formData.department || '',
      assignedTo: formData.assignedTo,
      startDate: formData.startDate,
      startTime: formData.startTime,
      endDate: formData.endDate,
      endTime: formData.endTime,
      location: formData.location,
      estimatedHours: Number(formData.estimatedHours),
      reminderEnabled: formData.reminderEnabled,
      reminderDaysBefore: Number(formData.reminderDaysBefore),
      tags,
    };

    const result = jobSchema.safeParse(rawData);
    if (!result.success) {
      const errMap: Record<string, string> = {};
      const issues = result.error.issues || (result.error as any).errors || [];
      issues.forEach((err: any) => {
        if (err.path[0]) {
          errMap[String(err.path[0])] = err.message;
        }
      });
      setValidationErrors(errMap);
      error('Validation Failed', 'Please review required fields and time range.');
      return;
    }

    const assignedUserObj = users.find((u) => u.uid === formData.assignedTo);

    const newJob: Omit<Job, 'id'> = {
      ...rawData,
      jobNo,
      status: 'ASSIGNED',
      progress: 0,
      assignedToName: assignedUserObj?.displayName || 'Assigned User',
      assignedToEmail: assignedUserObj?.email || '',
      timezone: 'Asia/Bangkok',
      createdBy: 'current-user',
      createdByName: 'You',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setIsSubmitting(true);
    try {
      await onSubmit(newJob);
      onClose();
    } catch (err: any) {
      error('Failed to create job', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Actual Job"
      subtitle="Define schedule, assign team member, and setup automated reminder"
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Top bar: Job Number (Read-only) & Priority Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Job Number (Server Generated)
            </label>
            <input
              type="text"
              readOnly
              value={jobNo}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 focus:outline-none cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Job Priority Level
            </label>
            <div className="grid grid-cols-4 gap-1">
              {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as JobPriority[]).map((p) => {
                const isSelected = formData.priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setFormData({ ...formData, priority: p })}
                    className={`py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? PRIORITY_CONFIG[p].color + ' ring-2 ring-blue-500 ring-offset-1'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Schedule Conflict Alert Banner */}
        {conflictWarning && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300 animate-in fade-in duration-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold">⚠️ Job Schedule Conflict Warning:</span> The selected team member is already assigned to{' '}
              <strong>{conflictWarning.jobNo}</strong> ({conflictWarning.title}) during{' '}
              <strong>{conflictWarning.startTime} - {conflictWarning.endTime}</strong>. You may still proceed if overlapping is intentional.
            </div>
          </div>
        )}

        {/* Title & Description */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Job Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. CNC Machine Maintenance & Spindle Alignment"
              className="w-full text-xs sm:text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {validationErrors.title && (
              <p className="text-[11px] text-rose-500 mt-1">{validationErrors.title}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Detailed Scope / Instructions <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Specify technical steps, checklist, safety requirements, and parts required..."
              className="w-full text-xs sm:text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {validationErrors.description && (
              <p className="text-[11px] text-rose-500 mt-1">{validationErrors.description}</p>
            )}
          </div>
        </div>

        {/* Category & Assigned To */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Job Category
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Assignee / Owner <span className="text-rose-500">*</span>
            </label>
            <select
              value={formData.assignedTo}
              onChange={(e) => handleUserChange(e.target.value)}
              className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.displayName} ({u.role === 'ADMIN' ? 'Admin' : 'User'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date & Time Scheduling Grid */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            <span>Calendar Schedule & Duration</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Start Time</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">End Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">End Time</label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
          {validationErrors.endTime && (
            <p className="text-[11px] text-rose-500">{validationErrors.endTime}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Location / Workstation
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g. Building B - Production Line 1"
                  className="w-full pl-8 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Estimated Hours (Auto-calculated)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={formData.estimatedHours}
                onChange={(e) => setFormData({ ...formData, estimatedHours: parseFloat(e.target.value) || 1 })}
                className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </div>

        {/* Tags & Gmail Reminder Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Tags (Comma separated)
            </label>
            <input
              type="text"
              value={formData.tagsInput}
              onChange={(e) => setFormData({ ...formData, tagsInput: e.target.value })}
              placeholder="Maintenance, Urgent, System"
              className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" />
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Gmail 1-Day Reminder
                </div>
                <div className="text-[10px] text-slate-500">
                  Send notification email 1 day prior at 08:00
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={formData.reminderEnabled}
              onChange={(e) => setFormData({ ...formData, reminderEnabled: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" type="submit" isLoading={isSubmitting}>
            Create & Assign Job
          </Button>
        </div>
      </form>
    </Modal>
  );
}
