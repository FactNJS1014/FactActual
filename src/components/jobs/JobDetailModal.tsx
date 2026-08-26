import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Play, 
  Pause, 
  XCircle, 
  Clock, 
  MapPin, 
  User, 
  Building2, 
  Calendar, 
  FileText, 
  MessageSquare, 
  Paperclip, 
  History, 
  Send, 
  Upload, 
  Trash2, 
  Edit3, 
  Check,
  AlertCircle,
  Sparkles,
  Download
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StatusBadge, PriorityBadge } from '../ui/Badge';
import { Job, JobComment, JobAttachment, JobHistory, UserProfile, JobStatus, Department } from '../../types';
import { useAuth } from '../../lib/auth-context';
import { formatDateDisplay, formatDateTimeDisplay, formatFileSize } from '../../lib/utils';
import { useToast } from '../ui/Toast';
import { STATUS_CONFIG } from '../../lib/constants';

interface JobDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job | null;
  comments?: JobComment[];
  attachments?: JobAttachment[];
  historyLogs?: JobHistory[];
  users?: UserProfile[];
  departments?: Department[];
  onUpdateStatus?: (jobId: string, newStatus: JobStatus, extra?: { actualHours?: number; completionNote?: string }) => Promise<void>;
  onUpdateProgress?: (jobId: string, progress: number) => Promise<void>;
  onAddComment?: (jobId: string, content: string) => Promise<void>;
  onUploadAttachment?: (jobId: string, file: File) => Promise<void>;
  onEditJob?: (job: Job) => void;
  onDeleteJob?: (jobId: string) => Promise<void>;
  onUpdateJob?: (jobId: string, updates: Partial<Job>) => Promise<void>;
}

export function JobDetailModal({
  isOpen,
  onClose,
  job,
  comments = [],
  attachments = [],
  historyLogs = [],
  users = [],
  departments = [],
  onUpdateStatus,
  onUpdateProgress,
  onAddComment = async () => {},
  onUploadAttachment = async () => {},
  onEditJob = () => {},
  onDeleteJob = async () => {},
  onUpdateJob,
}: JobDetailModalProps) {
  const { profile, role } = useAuth();
  const { success, error, info } = useToast();

  const [activeTab, setActiveTab] = useState<'details' | 'timeline' | 'comments' | 'attachments'>('details');
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Complete Job Sub-modal State
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [actualHoursInput, setActualHoursInput] = useState<number>(job?.estimatedHours || 1);
  const [completionNoteInput, setCompletionNoteInput] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);

  // Permission Checks
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER' || isAdmin;
  const isAssigned = job?.assignedTo === profile?.uid;
  const canModifyJob = isAdmin || (isManager && job?.createdBy === profile?.uid);
  const canUpdateStatus = isAdmin || isManager || isAssigned;

  useEffect(() => {
    if (job) {
      setActualHoursInput(job.actualHours || job.estimatedHours || 1);
      setCompletionNoteInput(job.completionNote || '');
    }
  }, [job]);

  if (!job) return null;

  const handleUpdateStatusBridge = async (newStatus: JobStatus, extra?: { actualHours?: number; completionNote?: string }) => {
    if (onUpdateStatus) {
      await onUpdateStatus(job.id, newStatus, extra);
    } else if (onUpdateJob) {
      const updates: Partial<Job> = { status: newStatus, ...extra };
      if (newStatus === 'COMPLETED') {
        updates.progress = 100;
        updates.completedAt = new Date().toISOString();
      } else if (newStatus === 'IN_PROGRESS' && !job.startedAt) {
        updates.startedAt = new Date().toISOString();
      }
      await onUpdateJob(job.id, updates);
    }
  };

  const handleStartJob = async () => {
    try {
      await handleUpdateStatusBridge('IN_PROGRESS');
      success('Job Started!', `${job.jobNo} is now In Progress.`);
    } catch (e: any) {
      error('Failed to start job', e.message);
    }
  };

  const handleCompleteJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actualHoursInput <= 0) {
      error('Invalid Actual Hours', 'Actual hours must be greater than 0');
      return;
    }

    setIsCompleting(true);
    try {
      await handleUpdateStatusBridge('COMPLETED', {
        actualHours: Number(actualHoursInput),
        completionNote: completionNoteInput || 'Job completed successfully.',
      });
      setShowCompleteModal(false);

      // Trigger celebratory confetti
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });

      success('Job Completed Successfully! 🎉', `${job.jobNo} recorded with ${actualHoursInput} actual hours.`);
    } catch (e: any) {
      error('Failed to complete job', e.message);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleHoldJob = async () => {
    try {
      await handleUpdateStatusBridge('ON_HOLD');
      info('Job Placed On Hold', `${job.jobNo} is paused.`);
    } catch (e: any) {
      error('Failed to hold job', e.message);
    }
  };

  const handleCancelJob = async () => {
    if (!window.confirm('Are you sure you want to cancel this job?')) return;
    try {
      await handleUpdateStatusBridge('CANCELLED');
      info('Job Cancelled', `${job.jobNo} has been marked as cancelled.`);
    } catch (e: any) {
      error('Failed to cancel job', e.message);
    }
  };

  const handleAddCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    try {
      await onAddComment(job.id, newComment.trim());
      setNewComment('');
      success('Comment Posted');
    } catch (e: any) {
      error('Failed to add comment', e.message);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File validation: max 10MB, allowed types: images, pdf, xlsx, docx
    if (file.size > 10 * 1024 * 1024) {
      error('File Too Large', 'Maximum file size allowed is 10 MB');
      return;
    }

    setIsUploading(true);
    try {
      await onUploadAttachment(job.id, file);
      success('Attachment Uploaded', `${file.name} attached to job.`);
      e.target.value = '';
    } catch (e: any) {
      error('Failed to upload attachment', e.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={job.title}
        subtitle={`${job.jobNo} • ${job.category} • ${job.department}`}
        maxWidth="3xl"
      >
        <div className="space-y-5">
          {/* Header Action Strip: Status Badge, Priority, Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <StatusBadge status={job.status} />
              <PriorityBadge priority={job.priority} />
              {job.status === 'COMPLETED' && (
                <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 100% Done
                </span>
              )}
            </div>

            {/* Status Workflow Action Buttons */}
            <div className="flex items-center gap-2">
              {canUpdateStatus && job.status === 'PLANNED' && (
                <Button size="sm" onClick={handleStartJob} className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Play className="w-3.5 h-3.5 mr-1" /> Start Job
                </Button>
              )}

              {canUpdateStatus && job.status === 'ASSIGNED' && (
                <Button size="sm" onClick={handleStartJob} className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Play className="w-3.5 h-3.5 mr-1" /> Start Job
                </Button>
              )}

              {canUpdateStatus && job.status === 'IN_PROGRESS' && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleHoldJob}
                    className="text-amber-600 border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                  >
                    <Pause className="w-3.5 h-3.5 mr-1" /> Pause / On Hold
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => setShowCompleteModal(true)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" /> Complete Job
                  </Button>
                </>
              )}

              {canUpdateStatus && job.status === 'ON_HOLD' && (
                <Button size="sm" onClick={handleStartJob} className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Play className="w-3.5 h-3.5 mr-1" /> Resume Job
                </Button>
              )}

              {canModifyJob && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onClose();
                    onEditJob(job);
                  }}
                  title="Edit job details"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </Button>
              )}

              {isAdmin && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (window.confirm(`Delete ${job.jobNo}? This cannot be undone.`)) {
                      await onDeleteJob(job.id);
                      onClose();
                    }
                  }}
                  className="text-rose-600 hover:bg-rose-50 border-rose-200"
                  title="Delete job"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>

          {/* Progress Bar & Actual vs Estimated Strip */}
          <div className="p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Job Progress</span>
              <span className="text-blue-600 dark:text-blue-400 font-mono text-sm">{job.progress}%</span>
            </div>
            
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  job.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-blue-600'
                }`}
                style={{ width: `${job.progress}%` }}
              />
            </div>

            {/* Hours Comparison */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <div className="text-slate-400 text-[10px]">Estimated Hours</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                  {job.estimatedHours} hrs
                </div>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <div className="text-slate-400 text-[10px]">Actual Hours Logged</div>
                <div className="font-bold text-blue-600 dark:text-blue-400 text-sm">
                  {job.actualHours !== undefined ? `${job.actualHours} hrs` : 'In Progress'}
                </div>
              </div>
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <div className="text-slate-400 text-[10px]">Variance</div>
                <div
                  className={`font-bold text-sm ${
                    job.actualHours !== undefined
                      ? job.actualHours > job.estimatedHours
                        ? 'text-rose-500'
                        : 'text-emerald-500'
                      : 'text-slate-400'
                  }`}
                >
                  {job.actualHours !== undefined
                    ? `${(job.actualHours - job.estimatedHours > 0 ? '+' : '')}${(
                        job.actualHours - job.estimatedHours
                      ).toFixed(1)} hrs`
                    : '-'}
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Tabs: Details, Timeline, Comments, Attachments */}
          <div className="border-b border-slate-200 dark:border-slate-700 flex gap-4 text-xs font-bold">
            <button
              onClick={() => setActiveTab('details')}
              className={`pb-2.5 transition-colors border-b-2 cursor-pointer ${
                activeTab === 'details'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Job Details
            </button>
            <button
              onClick={() => setActiveTab('timeline')}
              className={`pb-2.5 transition-colors border-b-2 cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'timeline'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              History & Timeline ({historyLogs.length})
            </button>
            <button
              onClick={() => setActiveTab('comments')}
              className={`pb-2.5 transition-colors border-b-2 cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'comments'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Comments ({comments.length})
            </button>
            <button
              onClick={() => setActiveTab('attachments')}
              className={`pb-2.5 transition-colors border-b-2 cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'attachments'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Paperclip className="w-3.5 h-3.5" />
              Attachments ({attachments.length})
            </button>
          </div>

          {/* Tab 1: Details View */}
          {activeTab === 'details' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50/50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Scope of Work / Instructions
                </div>
                <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {job.description}
                </p>
              </div>

              {job.completionNote && (
                <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Completion Summary & Notes
                  </div>
                  <p className="text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    {job.completionNote}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2 p-3 bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-bold text-slate-800 dark:text-slate-200">Scheduled Date & Time</span>
                  </div>
                  <div className="text-slate-700 dark:text-slate-300 pl-5 space-y-0.5">
                    <div>Start: <strong>{formatDateDisplay(job.startDate)}</strong> @ {job.startTime}</div>
                    <div>End: <strong>{formatDateDisplay(job.endDate)}</strong> @ {job.endTime}</div>
                    <div className="text-[10px] text-slate-400">Timezone: {job.timezone}</div>
                  </div>
                </div>

                <div className="space-y-2 p-3 bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-slate-500">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-bold text-slate-800 dark:text-slate-200">Personnel & Location</span>
                  </div>
                  <div className="text-slate-700 dark:text-slate-300 pl-5 space-y-0.5">
                    <div>Assigned: <strong>{job.assignedToName || 'Unassigned'}</strong></div>
                    <div>Created by: {job.createdByName || 'System'}</div>
                    <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{job.location}</span>
                    </div>
                  </div>
                </div>
              </div>

              {job.tags && job.tags.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-slate-400 text-[11px] font-bold">Tags:</span>
                  {job.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md text-[10px] font-semibold"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Timeline & Audit History */}
          {activeTab === 'timeline' && (
            <div className="space-y-3">
              <div className="relative pl-6 border-l-2 border-slate-200 dark:border-slate-700 space-y-4 ml-3">
                {historyLogs.map((log) => (
                  <div key={log.id} className="relative group">
                    <div className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-blue-600 ring-4 ring-white dark:ring-slate-900" />
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {log.description}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                      <span>By <strong>{log.changedByName}</strong></span>
                      <span>•</span>
                      <span>{formatDateTimeDisplay(log.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Comments */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {comments.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    No comments yet. Write an update or technical notes below.
                  </div>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {c.userName}{' '}
                          <span className="text-[9px] font-normal text-slate-400">({c.userRole})</span>
                        </span>
                        <span className="text-slate-400">{formatDateTimeDisplay(c.createdAt)}</span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                        {c.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Box */}
              <form onSubmit={handleAddCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Type an update or comment..."
                  className="flex-1 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button size="sm" type="submit" isLoading={isSubmittingComment} disabled={!newComment.trim()}>
                  <Send className="w-3.5 h-3.5" />
                </Button>
              </form>
            </div>
          )}

          {/* Tab 4: Attachments */}
          {activeTab === 'attachments' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {att.fileName}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {formatFileSize(att.fileSize)} • by {att.uploadedByName}
                        </div>
                      </div>
                    </div>
                    <a
                      href={att.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                      title="Download / View"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>

              {/* Upload Attachment Trigger */}
              <div className="p-4 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-center">
                <label className="cursor-pointer inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-700">
                  <Upload className="w-4 h-4" />
                  <span>{isUploading ? 'Uploading file...' : 'Upload Work Order / Photo / Report Document'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                  />
                </label>
                <div className="text-[10px] text-slate-400 mt-1">
                  Supported formats: PNG, JPG, PDF, Excel, Word (Max 10 MB)
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Complete Job Modal */}
      {showCompleteModal && (
        <Modal
          isOpen={showCompleteModal}
          onClose={() => setShowCompleteModal(false)}
          title="Complete Job Verification"
          subtitle={`Mark ${job.jobNo} as 100% Completed`}
          maxWidth="md"
        >
          <form onSubmit={handleCompleteJobSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Actual Hours Spent <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  required
                  value={actualHoursInput}
                  onChange={(e) => setActualHoursInput(parseFloat(e.target.value) || 0)}
                  className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-400 font-bold">hrs</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Estimated duration was <strong>{job.estimatedHours} hrs</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Completion Note / Work Summary <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={completionNoteInput}
                onChange={(e) => setCompletionNoteInput(e.target.value)}
                placeholder="e.g. Completed maintenance, calibrated sensors, test run successful with zero vibration."
                className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setShowCompleteModal(false)}
                disabled={isCompleting}
              >
                Cancel
              </Button>
              <Button size="sm" type="submit" isLoading={isCompleting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Mark Job Completed ✓
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
