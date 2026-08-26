import { Department, JobCategory, SystemSettings, UserProfile, Job } from '../types';

export const APP_NAME = 'FactActualJob';
export const APP_DISPLAY_NAME = 'Fact Actual Job';
export const DEFAULT_TIMEZONE = 'Asia/Bangkok';

export const INITIAL_DEPARTMENTS: Department[] = [
  { id: 'dept-it', name: 'Information Technology', code: 'IT', isActive: true },
  { id: 'dept-prod', name: 'Production', code: 'PROD', isActive: true },
  { id: 'dept-maint', name: 'Maintenance & Facility', code: 'MAINT', isActive: true },
  { id: 'dept-eng', name: 'Engineering', code: 'ENG', isActive: true },
  { id: 'dept-hr', name: 'Human Resources', code: 'HR', isActive: true },
  { id: 'dept-acc', name: 'Accounting & Finance', code: 'ACC', isActive: true },
];
export const SEED_DEPARTMENTS = INITIAL_DEPARTMENTS;

export const INITIAL_CATEGORIES: JobCategory[] = [
  { id: 'cat-maint', name: 'Machine Maintenance', color: '#f97316', isActive: true, description: 'Preventive and breakdown maintenance' },
  { id: 'cat-prod', name: 'Production Run', color: '#3b82f6', isActive: true, description: 'Factory line production operations' },
  { id: 'cat-it', name: 'IT Support & Infra', color: '#6366f1', isActive: true, description: 'System update, hardware & software support' },
  { id: 'cat-meet', name: 'Coordination Meeting', color: '#8b5cf6', isActive: true, description: 'Inter-departmental and client meetings' },
  { id: 'cat-insp', name: 'Quality Inspection', color: '#10b981', isActive: true, description: 'Safety, ISO, and QA/QC inspections' },
  { id: 'cat-proj', name: 'Special Project', color: '#ec4899', isActive: true, description: 'New installation and commissioning projects' },
  { id: 'cat-train', name: 'Training & Workshop', color: '#14b8a6', isActive: true, description: 'Staff technical and safety training' },
  { id: 'cat-other', name: 'General Operations', color: '#64748b', isActive: true, description: 'Other ad-hoc tasks' },
];
export const SEED_CATEGORIES = INITIAL_CATEGORIES;

export const DEFAULT_SETTINGS: SystemSettings = {
  appName: 'FactActualJob',
  companyName: 'Personal Workspace',
  defaultTimezone: 'Asia/Bangkok',
  reminderCronSchedule: '0 8 * * *',
  autoSendGmailReminders: true,
  allowUserSelfRegister: true,
  enforce2FAForAdmins: false,
  maxFileUploadSizeMB: 10,
};

export const INITIAL_USERS: UserProfile[] = [
  {
    uid: 'demo-user-01',
    firstName: 'General',
    lastName: 'User',
    displayName: 'User',
    email: 'user@factactualjob.com',
    phone: '083-777-0003',
    role: 'USER',
    isActive: true,
    timezone: 'Asia/Bangkok',
    twoFactorEnabled: false,
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-08-26T00:00:00.000Z',
    notificationPreferences: {
      emailReminder: true,
      emailAssignment: true,
      emailUpdate: true,
      emailCompleted: true,
      dailySummary: true,
    },
  },
];
export const SEED_USERS = INITIAL_USERS;

export const SEED_JOBS: Job[] = [];

export const PRIORITY_CONFIG = {
  LOW: { label: 'Low', color: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', badgeColor: '#64748b' },
  MEDIUM: { label: 'Medium', color: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800', badgeColor: '#3b82f6' },
  HIGH: { label: 'High', color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800', badgeColor: '#f59e0b' },
  URGENT: { label: 'Urgent', color: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800', badgeColor: '#ef4444' },
};

export const STATUS_CONFIG = {
  PLANNED: { label: 'Planned', color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300', dot: 'bg-slate-400', badgeColor: '#64748b' },
  ASSIGNED: { label: 'Assigned', color: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300', dot: 'bg-indigo-500', badgeColor: '#6366f1' },
  IN_PROGRESS: { label: 'In Progress', color: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 animate-pulse', dot: 'bg-blue-500', badgeColor: '#3b82f6' },
  ON_HOLD: { label: 'On Hold', color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300', dot: 'bg-amber-500', badgeColor: '#f59e0b' },
  COMPLETED: { label: 'Completed', color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300', dot: 'bg-emerald-500', badgeColor: '#10b981' },
  CANCELLED: { label: 'Cancelled', color: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300', dot: 'bg-rose-400', badgeColor: '#ef4444' },
};

export function generateMockSecret(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result.match(/.{1,4}/g)?.join(' ') || result;
}

export function generateMockRecoveryCodes(): string[] {
  const codes: string[] = [];
  for (let i = 0; i < 8; i++) {
    const part1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const part2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    codes.push(`${part1}-${part2}`);
  }
  return codes;
}
