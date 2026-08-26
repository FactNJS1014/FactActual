export type UserRole = 'ADMIN' | 'MANAGER' | 'USER';

export type JobStatus = 
  | 'PLANNED' 
  | 'ASSIGNED' 
  | 'IN_PROGRESS' 
  | 'ON_HOLD' 
  | 'COMPLETED' 
  | 'CANCELLED';

export type JobPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  role: UserRole;
  department?: string;
  position?: string;
  isActive: boolean;
  timezone: string;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  recoveryCodes?: string[];
  twoFactorRecoveryCodes?: string[];
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  notificationPreferences?: {
    emailReminder: boolean;
    emailAssignment: boolean;
    emailUpdate: boolean;
    emailCompleted: boolean;
    dailySummary: boolean;
  };
}

export interface Job {
  id: string;
  jobNo: string;
  title: string;
  description: string;
  category: string;
  priority: JobPriority;
  status: JobStatus;
  
  createdBy: string;
  createdByName?: string;
  assignedTo: string;
  assignedToName?: string;
  assignedToEmail?: string;
  
  department?: string;
  
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string;   // YYYY-MM-DD
  endTime: string;   // HH:mm
  
  timezone: string;
  location: string;
  
  estimatedHours: number;
  actualHours?: number;
  progress: number; // 0 - 100
  
  tags: string[];
  
  reminderEnabled: boolean;
  reminderDaysBefore: number; // default 1
  
  completionNote?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  
  createdAt: string;
  updatedAt: string;
}

export interface JobComment {
  id: string;
  jobId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  userRole: UserRole;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface JobAttachment {
  id: string;
  jobId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number; // in bytes
  uploadedBy: string;
  uploadedByName: string;
  createdAt: string;
}

export interface JobHistory {
  id: string;
  jobId: string;
  action: string;
  oldValue?: string;
  newValue?: string;
  changedBy: string;
  changedByName: string;
  description: string;
  createdAt: string;
}

export type NotificationType = 
  | 'JOB_ASSIGNMENT' 
  | 'JOB_REMINDER' 
  | 'JOB_UPDATED' 
  | 'JOB_COMPLETED' 
  | 'JOB_CANCELLED' 
  | 'SYSTEM_ALERT';

export interface AppNotification {
  id: string;
  userId: string;
  jobId?: string;
  jobNo?: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  scheduledDate?: string;
  sentAt: string;
  emailSent?: boolean;
  emailSubject?: string;
  emailBody?: string;
  linkUrl?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  entity: 'JOB' | 'USER' | 'AUTH' | 'ROLE' | 'DEPARTMENT' | 'SETTING' | 'NOTIFICATION' | 'SECURITY';
  entityId?: string;
  description: string;
  ipAddress?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  managerId?: string;
}

export interface JobCategory {
  id: string;
  name: string;
  color?: string;
  description?: string;
  isActive: boolean;
}

export interface SystemSettings {
  appName: string;
  companyName: string;
  defaultTimezone: string;
  reminderCronSchedule: string;
  autoSendGmailReminders: boolean;
  allowUserSelfRegister: boolean;
  enforce2FAForAdmins: boolean;
  maxFileUploadSizeMB: number;
}
