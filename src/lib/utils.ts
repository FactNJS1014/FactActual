import { Job } from '../types';
import { format, parseISO, isAfter, isBefore, isSameDay } from 'date-fns';

export function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

export function generateJobNumber(existingJobsCount: number = 0): string {
  const currentYear = new Date().getFullYear();
  const nextNum = existingJobsCount + 1;
  return `JOB-${currentYear}-${String(nextNum).padStart(6, '0')}`;
}

export function formatDateDisplay(dateStr: string): string {
  try {
    if (!dateStr) return '-';
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    return format(date, 'dd MMM yyyy');
  } catch (e) {
    return dateStr;
  }
}

export function formatDateTimeDisplay(dateStr: string, timeStr?: string): string {
  try {
    const formattedDate = formatDateDisplay(dateStr);
    return timeStr ? `${formattedDate} ${timeStr}` : formattedDate;
  } catch (e) {
    return `${dateStr} ${timeStr || ''}`;
  }
}

export function calculateHourDifference(start: string, startTime: string, end: string, endTime: string): number {
  try {
    const startDt = new Date(`${start}T${startTime}:00`);
    const endDt = new Date(`${end}T${endTime}:00`);
    const diffMs = endDt.getTime() - startDt.getTime();
    const hours = diffMs / (1000 * 60 * 60);
    return Math.max(0.5, Math.round(hours * 10) / 10);
  } catch (e) {
    return 1;
  }
}

export function isJobOverdue(job: Job): boolean {
  if (job.status === 'COMPLETED' || job.status === 'CANCELLED') {
    return false;
  }
  try {
    const now = new Date();
    const endDt = new Date(`${job.endDate}T${job.endTime || '23:59'}:00`);
    return isAfter(now, endDt);
  } catch (e) {
    return false;
  }
}

export function checkJobConflict(
  newJob: {
    assignedTo: string;
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    excludeJobId?: string;
  },
  existingJobs: Job[]
): { hasConflict: boolean; conflictingJob?: Job } {
  if (!newJob.assignedTo) return { hasConflict: false };

  const newStart = new Date(`${newJob.startDate}T${newJob.startTime}:00`);
  const newEnd = new Date(`${newJob.endDate}T${newJob.endTime}:00`);

  for (const job of existingJobs) {
    if (job.id === newJob.excludeJobId) continue;
    if (job.status === 'COMPLETED' || job.status === 'CANCELLED') continue;
    if (job.assignedTo !== newJob.assignedTo) continue;

    const existStart = new Date(`${job.startDate}T${job.startTime}:00`);
    const existEnd = new Date(`${job.endDate}T${job.endTime}:00`);

    // Check overlap: start < existEnd && end > existStart
    if (newStart < existEnd && newEnd > existStart) {
      return { hasConflict: true, conflictingJob: job };
    }
  }

  return { hasConflict: false };
}

export function generateReminderIdempotencyKey(
  jobId: string,
  userId: string,
  reminderDate: string,
  reminderType: string = 'JOB_REMINDER'
): string {
  return `${jobId}_${userId}_${reminderDate}_${reminderType}`;
}

export function exportJobsToCSV(jobs: Job[]): void {
  const headers = [
    'Job Number',
    'Title',
    'Category',
    'Department',
    'Priority',
    'Status',
    'Assigned To',
    'Start Date',
    'Start Time',
    'End Date',
    'End Time',
    'Location',
    'Estimated Hours (h)',
    'Actual Hours (h)',
    'Variance (h)',
    'Progress (%)',
    'Completion Note',
  ];

  const rows = jobs.map((job) => {
    const actual = job.actualHours !== undefined ? job.actualHours : '-';
    const variance =
      job.actualHours !== undefined
        ? (job.actualHours - job.estimatedHours > 0 ? '+' : '') +
          (job.actualHours - job.estimatedHours).toFixed(1)
        : '-';

    return [
      `"${job.jobNo}"`,
      `"${(job.title || '').replace(/"/g, '""')}"`,
      `"${job.category || ''}"`,
      `"${job.department || ''}"`,
      `"${job.priority}"`,
      `"${job.status}"`,
      `"${(job.assignedToName || '').replace(/"/g, '""')}"`,
      `"${job.startDate}"`,
      `"${job.startTime}"`,
      `"${job.endDate}"`,
      `"${job.endTime}"`,
      `"${(job.location || '').replace(/"/g, '""')}"`,
      `"${job.estimatedHours}"`,
      `"${actual}"`,
      `"${variance}"`,
      `"${job.progress}%"`,
      `"${(job.completionNote || '').replace(/"/g, '""')}"`,
    ];
  });

  const csvContent =
    'data:text/csv;charset=utf-8,\uFEFF' +
    [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute(
    'download',
    `FactActualJob_Report_${format(new Date(), 'yyyy-MM-dd_HHmm')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}
