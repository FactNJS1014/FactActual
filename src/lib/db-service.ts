import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';
import { 
  Job, 
  UserProfile, 
  JobComment, 
  JobAttachment, 
  JobHistory, 
  AppNotification, 
  AuditLog, 
  Department, 
  JobCategory, 
  SystemSettings 
} from '../types';
import { 
  INITIAL_USERS, 
  INITIAL_DEPARTMENTS, 
  INITIAL_CATEGORIES, 
  DEFAULT_SETTINGS,
  SEED_JOBS
} from './constants';
import { generateJobNumber } from './utils';

// Helper to remove undefined properties recursively for Firestore compliance
export function cleanFirestoreData<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => cleanFirestoreData(item)) as unknown as T;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleaned[key] = cleanFirestoreData(value);
      }
    }
    return cleaned;
  }
  return data;
}

// Helper for initial seed check
export async function initializeDatabaseSeed(): Promise<void> {
  try {
    const usersSnapshot = await getDocs(collection(db, 'users'));
    if (usersSnapshot.empty) {
      console.log('Seeding initial database data...');
      
      // Seed users
      for (const u of INITIAL_USERS) {
        await setDoc(doc(db, 'users', u.uid), cleanFirestoreData(u));
      }
      
      // Seed departments
      for (const d of INITIAL_DEPARTMENTS) {
        await setDoc(doc(db, 'departments', d.id), cleanFirestoreData(d));
      }
      
      // Seed categories
      for (const c of INITIAL_CATEGORIES) {
        await setDoc(doc(db, 'jobCategories', c.id), cleanFirestoreData(c));
      }
      
      // Seed Settings
      await setDoc(doc(db, 'settings', 'general'), cleanFirestoreData(DEFAULT_SETTINGS));

      console.log('Database initial seed complete!');
    }
  } catch (err: any) {
    console.warn('Database seed skipped or using local seed fallback:', err?.message || err);
  }
}

// -------------------------------------------------------------
// Realtime Subscriptions
// -------------------------------------------------------------

export function subscribeToJobs(callback: (jobs: Job[]) => void): () => void {
  const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        callback([]);
        return;
      }
      const items: Job[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Job);
      });
      callback(items);
    },
    (err) => {
      console.warn('Using offline fallback for jobs:', err.message);
      callback([]);
    }
  );
}

export function subscribeToUsers(callback: (users: UserProfile[]) => void): () => void {
  const q = query(collection(db, 'users'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        callback(INITIAL_USERS);
        return;
      }
      const items: UserProfile[] = [];
      snapshot.forEach((doc) => {
        items.push({ uid: doc.id, ...doc.data() } as UserProfile);
      });
      callback(items);
    },
    (err) => {
      console.warn('Using offline fallback for users:', err.message);
      callback(INITIAL_USERS);
    }
  );
}

export function subscribeToDepartments(callback: (depts: Department[]) => void): () => void {
  const q = query(collection(db, 'departments'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        callback(INITIAL_DEPARTMENTS);
        return;
      }
      const items: Department[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as Department);
      });
      callback(items);
    },
    (err) => {
      console.warn('Using fallback for departments:', err.message);
      callback(INITIAL_DEPARTMENTS);
    }
  );
}

export function subscribeToCategories(callback: (cats: JobCategory[]) => void): () => void {
  const q = query(collection(db, 'jobCategories'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        callback(INITIAL_CATEGORIES);
        return;
      }
      const items: JobCategory[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as JobCategory);
      });
      callback(items);
    },
    (err) => {
      console.warn('Using fallback for categories:', err.message);
      callback(INITIAL_CATEGORIES);
    }
  );
}

export function subscribeToNotifications(userId: string, callback: (notifs: AppNotification[]) => void): () => void {
  const q = query(collection(db, 'notifications'), where('userId', '==', userId), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AppNotification[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as AppNotification);
      });
      callback(items);
    },
    (err) => {
      console.warn('Notifications subscription fallback:', err.message);
      callback([]);
    }
  );
}

export function subscribeToAuditLogs(callback: (logs: AuditLog[]) => void): () => void {
  const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AuditLog[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as AuditLog);
      });
      callback(items);
    },
    (err) => {
      console.warn('Audit logs fallback:', err.message);
      callback([]);
    }
  );
}

export function subscribeToSettings(callback: (settings: SystemSettings) => void): () => void {
  const ref = doc(db, 'settings', 'general');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as SystemSettings);
      } else {
        callback(DEFAULT_SETTINGS);
      }
    },
    (err) => {
      console.warn('Settings subscription fallback:', err.message);
      callback(DEFAULT_SETTINGS);
    }
  );
}

// -------------------------------------------------------------
// Job CRUD Operations
// -------------------------------------------------------------

export async function createJobInDb(
  jobData: Omit<Job, 'id' | 'jobNo' | 'createdAt' | 'updatedAt'>,
  currentUserId: string,
  currentUserName: string
): Promise<Job> {
  const countSnap = await getDocs(collection(db, 'jobs'));
  const nextSeq = countSnap.size + 1;
  const jobNo = generateJobNumber(nextSeq);
  const id = 'job-' + Date.now();

  const newJob: Job = {
    ...jobData,
    id,
    jobNo,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await setDoc(doc(db, 'jobs', id), cleanFirestoreData(newJob));

  // History log
  await recordJobHistory(id, 'CREATE_JOB', currentUserId, currentUserName, `Created Job ${jobNo}: ${jobData.title}`);

  // Create Assignment Notification for assigned user
  if (jobData.assignedTo) {
    await createSystemNotification(
      jobData.assignedTo,
      `New Job Assigned: ${jobNo}`,
      `You have been assigned to "${jobData.title}" on ${jobData.startDate} (${jobData.startTime} - ${jobData.endTime})`,
      'JOB_ASSIGNMENT',
      id,
      jobNo,
      true
    );
  }

  // Audit log
  await recordAuditLog(
    currentUserId,
    currentUserName,
    '',
    'CREATE_JOB',
    'JOB',
    `Created job ${jobNo} assigned to ${jobData.assignedToName || 'Unassigned'}`,
    id
  );

  return newJob;
}

export async function updateJobInDb(
  id: string,
  updates: Partial<Job>,
  currentUserId: string,
  currentUserName: string
): Promise<void> {
  const ref = doc(db, 'jobs', id);
  const updatedData = {
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  await updateDoc(ref, cleanFirestoreData(updatedData));

  // History log
  await recordJobHistory(
    id,
    'UPDATE_JOB',
    currentUserId,
    currentUserName,
    updates.status
      ? `Updated status to ${updates.status}`
      : 'Updated job details'
  );

  // Audit log
  await recordAuditLog(
    currentUserId,
    currentUserName,
    '',
    'UPDATE_JOB',
    'JOB',
    `Updated job ${id} (Status: ${updates.status || 'unchanged'})`,
    id
  );
}

export async function deleteJobInDb(
  id: string,
  currentUserId: string,
  currentUserName: string
): Promise<void> {
  await deleteDoc(doc(db, 'jobs', id));
  await recordAuditLog(
    currentUserId,
    currentUserName,
    '',
    'DELETE_JOB',
    'JOB',
    `Deleted job ID ${id}`,
    id
  );
}

// -------------------------------------------------------------
// Notification Helpers
// -------------------------------------------------------------

export async function markNotificationAsRead(id: string): Promise<void> {
  try {
    const ref = doc(db, 'notifications', id);
    await updateDoc(ref, { isRead: true });
  } catch (e) {
    console.error('Failed to mark notification read:', e);
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  try {
    const q = query(collection(db, 'notifications'), where('userId', '==', userId), where('isRead', '==', false));
    const snap = await getDocs(q);
    for (const docItem of snap.docs) {
      await updateDoc(docItem.ref, { isRead: true });
    }
  } catch (e) {
    console.error('Failed to mark all read:', e);
  }
}

// -------------------------------------------------------------
// Users, Departments, Categories, Settings CRUD
// -------------------------------------------------------------

export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, cleanFirestoreData({
    ...updates,
    updatedAt: new Date().toISOString(),
  }));
}

export async function addDepartment(dept: Omit<Department, 'id'>): Promise<Department> {
  const id = 'dept-' + dept.code.toLowerCase().replace(/[^a-z0-9]/g, '');
  const newDept: Department = { ...dept, id };
  await setDoc(doc(db, 'departments', id), cleanFirestoreData(newDept));
  return newDept;
}

export async function updateDepartment(id: string, updates: Partial<Department>): Promise<void> {
  const ref = doc(db, 'departments', id);
  await updateDoc(ref, cleanFirestoreData(updates));
}

export async function deleteDepartment(id: string): Promise<void> {
  await deleteDoc(doc(db, 'departments', id));
}

export async function addCategory(cat: Omit<JobCategory, 'id'>): Promise<JobCategory> {
  const id = 'cat-' + cat.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const newCat: JobCategory = { ...cat, id };
  await setDoc(doc(db, 'jobCategories', id), cleanFirestoreData(newCat));
  return newCat;
}

export async function updateCategory(id: string, updates: Partial<JobCategory>): Promise<void> {
  const ref = doc(db, 'jobCategories', id);
  await updateDoc(ref, cleanFirestoreData(updates));
}

export async function deleteCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'jobCategories', id));
}

export async function saveSystemSettings(settings: SystemSettings): Promise<void> {
  await setDoc(doc(db, 'settings', 'general'), cleanFirestoreData(settings));
}

// -------------------------------------------------------------
// Automated 1-Day Before Cron Job Dispatcher
// -------------------------------------------------------------

export async function triggerCronReminders(jobs: Job[], users: UserProfile[]): Promise<{ sentCount: number; skippedCount: number }> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const targetDateStr = tomorrow.toISOString().split('T')[0];

  let sentCount = 0;
  let skippedCount = 0;

  const eligibleJobs = jobs.filter(
    (j) => j.startDate === targetDateStr && j.reminderEnabled && j.status !== 'COMPLETED' && j.status !== 'CANCELLED'
  );

  for (const job of eligibleJobs) {
    if (!job.assignedTo) {
      skippedCount++;
      continue;
    }

    const assignedUser = users.find((u) => u.uid === job.assignedTo);
    if (!assignedUser) {
      skippedCount++;
      continue;
    }

    // Create notification
    await createSystemNotification(
      job.assignedTo,
      `Reminder: Job Scheduled Tomorrow (${job.jobNo})`,
      `Your job "${job.title}" starts tomorrow at ${job.startTime} (${job.location}). Please check task instructions.`,
      'JOB_REMINDER',
      job.id,
      job.jobNo,
      true
    );

    sentCount++;
  }

  await recordAuditLog(
    'system-cron',
    'Cloud Scheduler Cron',
    'cron@factactualjob.com',
    'CRON_REMINDERS_TRIGGERED',
    'NOTIFICATION',
    `Triggered 1-day reminders for target date ${targetDateStr}. Sent: ${sentCount}, Skipped: ${skippedCount}`
  );

  return { sentCount, skippedCount };
}

// Audit Logging
export async function recordAuditLog(
  userId: string,
  userName: string,
  userEmail: string,
  action: string,
  entity: AuditLog['entity'],
  description: string,
  entityId?: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const id = 'audit-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const auditData: any = {
      id,
      userId: userId || 'anonymous',
      userName: userName || 'User',
      userEmail: userEmail || '',
      action: action || 'ACTION',
      entity: entity || 'SYSTEM',
      description: description || '',
      createdAt: new Date().toISOString(),
    };
    if (entityId !== undefined && entityId !== null) {
      auditData.entityId = entityId;
    }
    if (metadata !== undefined && metadata !== null) {
      auditData.metadata = cleanFirestoreData(metadata);
    }
    await setDoc(doc(db, 'auditLogs', id), cleanFirestoreData(auditData));
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

// Job History
export async function recordJobHistory(
  jobId: string,
  action: string,
  changedBy: string,
  changedByName: string,
  description: string,
  oldValue?: string,
  newValue?: string
): Promise<void> {
  try {
    const id = 'hist-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const hist: any = {
      id,
      jobId: jobId || '',
      action: action || 'UPDATE',
      changedBy: changedBy || '',
      changedByName: changedByName || 'User',
      description: description || '',
      createdAt: new Date().toISOString(),
    };
    if (oldValue !== undefined && oldValue !== null) {
      hist.oldValue = oldValue;
    }
    if (newValue !== undefined && newValue !== null) {
      hist.newValue = newValue;
    }
    await setDoc(doc(db, 'jobHistory', id), cleanFirestoreData(hist));
  } catch (e) {
    console.error('Failed to write job history:', e);
  }
}

// Notification Creation
export async function createSystemNotification(
  userId: string,
  title: string,
  message: string,
  type: AppNotification['type'] = 'SYSTEM_ALERT',
  jobId?: string,
  jobNo?: string,
  emailSent: boolean = false
): Promise<AppNotification> {
  const id = 'notif-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
  const notif: any = {
    id,
    userId: userId || '',
    type: type || 'SYSTEM_ALERT',
    title: title || '',
    message: message || '',
    isRead: false,
    sentAt: new Date().toISOString(),
    emailSent: !!emailSent,
    createdAt: new Date().toISOString(),
  };
  if (jobId !== undefined && jobId !== null) {
    notif.jobId = jobId;
  }
  if (jobNo !== undefined && jobNo !== null) {
    notif.jobNo = jobNo;
  }
  try {
    await setDoc(doc(db, 'notifications', id), cleanFirestoreData(notif));
  } catch (e) {
    console.error('Failed to write notification:', e);
  }
  return notif as AppNotification;
}

// -------------------------------------------------------------
// Clear All System Data (Jobs, History, Comments, Notifications, Logs)
// -------------------------------------------------------------

export async function clearAllDatabaseData(): Promise<{ jobsCleared: number; logsCleared: number; notifsCleared: number }> {
  let jobsCleared = 0;
  let logsCleared = 0;
  let notifsCleared = 0;

  // 1. Clear Jobs
  try {
    const jobsSnap = await getDocs(collection(db, 'jobs'));
    for (const d of jobsSnap.docs) {
      await deleteDoc(d.ref);
      jobsCleared++;
    }
  } catch (e) {
    console.warn('Clear jobs notice:', e);
  }

  // 2. Clear Job History
  try {
    const histSnap = await getDocs(collection(db, 'jobHistory'));
    for (const d of histSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (e) {
    console.warn('Clear jobHistory notice:', e);
  }

  // 3. Clear Job Comments
  try {
    const comSnap = await getDocs(collection(db, 'jobComments'));
    for (const d of comSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (e) {
    console.warn('Clear jobComments notice:', e);
  }

  // 4. Clear Job Attachments
  try {
    const attSnap = await getDocs(collection(db, 'jobAttachments'));
    for (const d of attSnap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (e) {
    console.warn('Clear jobAttachments notice:', e);
  }

  // 5. Clear Notifications
  try {
    const notifSnap = await getDocs(collection(db, 'notifications'));
    for (const d of notifSnap.docs) {
      await deleteDoc(d.ref);
      notifsCleared++;
    }
  } catch (e) {
    console.warn('Clear notifications notice:', e);
  }

  // 6. Clear Audit Logs
  try {
    const auditSnap = await getDocs(collection(db, 'auditLogs'));
    for (const d of auditSnap.docs) {
      await deleteDoc(d.ref);
      logsCleared++;
    }
  } catch (e) {
    console.warn('Clear auditLogs notice:', e);
  }

  return { jobsCleared, logsCleared, notifsCleared };
}
