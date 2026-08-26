import React, { useState, useEffect } from 'react';
import { useAuth } from './lib/auth-context';
import { 
  Job, 
  UserProfile, 
  Department, 
  JobCategory, 
  AppNotification, 
  AuditLog, 
  SystemSettings 
} from './types';
import { 
  subscribeToJobs, 
  subscribeToNotifications, 
  subscribeToUsers, 
  subscribeToDepartments, 
  subscribeToCategories, 
  subscribeToAuditLogs, 
  subscribeToSettings, 
  initializeDatabaseSeed,
  createJobInDb,
  updateJobInDb,
  deleteJobInDb,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  updateUserProfile,
  addDepartment,
  updateDepartment,
  deleteDepartment,
  addCategory,
  updateCategory,
  deleteCategory,
  saveSystemSettings,
  triggerCronReminders,
  recordAuditLog,
  clearAllDatabaseData
} from './lib/db-service';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { LoginView } from './components/auth/LoginView';
import { DashboardView } from './components/dashboard/DashboardView';
import { CalendarView } from './components/calendar/CalendarView';
import { JobsTableView } from './components/jobs/JobsTableView';
import { ReportsView } from './components/reports/ReportsView';
import { NotificationCenterView } from './components/notifications/NotificationCenterView';
import { AdminUsersView } from './components/admin/AdminUsersView';
import { AdminDepartmentsView } from './components/admin/AdminDepartmentsView';
import { AdminCategoriesView } from './components/admin/AdminCategoriesView';
import { AdminAuditLogsView } from './components/admin/AdminAuditLogsView';
import { AdminSettingsView } from './components/admin/AdminSettingsView';
import { SettingsView } from './components/settings/SettingsView';
import { CreateJobModal } from './components/jobs/CreateJobModal';
import { JobDetailModal } from './components/jobs/JobDetailModal';
import { EmailPreviewModal } from './components/notifications/EmailPreviewModal';
import { useToast } from './components/ui/Toast';
import { DEFAULT_SETTINGS, SEED_USERS, SEED_DEPARTMENTS, SEED_CATEGORIES } from './lib/constants';

export default function App() {
  const { user, profile, role, loading: authLoading } = useAuth();
  const { success, error, info } = useToast();

  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Real-time Database State
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [users, setUsers] = useState<UserProfile[]>(SEED_USERS);
  const [departments, setDepartments] = useState<Department[]>(SEED_DEPARTMENTS);
  const [categories, setCategories] = useState<JobCategory[]>(SEED_CATEGORIES);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);

  // Modals State
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isCreateJobOpen, setIsCreateJobOpen] = useState<boolean>(false);
  const [createJobInitialDate, setCreateJobInitialDate] = useState<string | undefined>(undefined);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isEmailPreviewOpen, setIsEmailPreviewOpen] = useState<boolean>(false);
  const [emailPreviewJob, setEmailPreviewJob] = useState<Job | null>(null);

  // Initialize DB & Listeners
  useEffect(() => {
    // Clear all existing mock records to ensure a completely clean slate
    clearAllDatabaseData().catch((err) => {
      console.warn('Initial clear notice:', err.message);
    });

    // Seed initial structure if needed
    initializeDatabaseSeed().catch((err) => {
      console.warn('Seed database initialization notice:', err.message);
    });

    // Subscriptions
    const unsubJobs = subscribeToJobs((items) => setJobs(items));
    const unsubUsers = subscribeToUsers((items) => setUsers(items));
    const unsubDepts = subscribeToDepartments((items) => setDepartments(items));
    const unsubCats = subscribeToCategories((items) => setCategories(items));
    const unsubLogs = subscribeToAuditLogs((items) => setAuditLogs(items));
    const unsubSettings = subscribeToSettings((item) => setSettings(item));

    return () => {
      unsubJobs();
      unsubUsers();
      unsubDepts();
      unsubCats();
      unsubLogs();
      unsubSettings();
    };
  }, []);

  // Subscribe to user notifications
  useEffect(() => {
    if (!profile) return;
    const unsubNotifs = subscribeToNotifications(profile.uid, (items) => {
      setNotifications(items);
    });
    return () => unsubNotifs();
  }, [profile?.uid]);

  // Global Keyboard Shortcuts (Ctrl+K / Cmd+K for search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // If still checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white space-y-4">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-sm font-semibold tracking-wider uppercase text-slate-400">
          FactActualJob • Loading Workspace...
        </div>
      </div>
    );
  }

  // If user is not signed in
  if (!user && !profile) {
    return <LoginView />;
  }

  // Handler: Create Job with automated assignment email dispatch & conflict check
  const handleSaveCreateJob = async (jobData: Omit<Job, 'id' | 'jobNo' | 'createdAt' | 'updatedAt'>) => {
    try {
      const created = await createJobInDb(jobData, profile?.uid || 'admin', profile?.displayName || 'Admin');
      success('Job Created', `Job ${created.jobNo} scheduled successfully.`);
      setIsCreateJobOpen(false);
      setCreateJobInitialDate(undefined);
    } catch (err: any) {
      error('Failed to create job', err.message);
    }
  };

  // Handler: Update Job
  const handleUpdateJob = async (id: string, updates: Partial<Job>) => {
    try {
      await updateJobInDb(id, updates, profile?.uid || 'user', profile?.displayName || 'User');
      success('Job Updated', 'Changes saved successfully.');
      // Update selectedJob state if open
      if (selectedJob && selectedJob.id === id) {
        setSelectedJob((prev) => (prev ? { ...prev, ...updates } : null));
      }
    } catch (err: any) {
      error('Failed to update job', err.message);
    }
  };

  // Handler: Delete Job
  const handleDeleteJob = async (id: string) => {
    try {
      await deleteJobInDb(id, profile?.uid || 'admin', profile?.displayName || 'Admin');
      success('Job Deleted', 'Job was permanently removed.');
      setSelectedJob(null);
    } catch (err: any) {
      error('Failed to delete job', err.message);
    }
  };

  // Handler: Clear All Data
  const handleClearAllData = async () => {
    try {
      await clearAllDatabaseData();
      setJobs([]);
      setNotifications([]);
      setAuditLogs([]);
      setSelectedJob(null);
      success('All Data Cleared', 'All fields, jobs, and records have been cleared.');
    } catch (err: any) {
      error('Failed to clear all data', err.message);
    }
  };

  // Handler: Open Date on Calendar
  const handleSelectDateToCreate = (dateStr: string) => {
    setCreateJobInitialDate(dateStr);
    setIsCreateJobOpen(true);
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  const todayStr = new Date().toISOString().split('T')[0];
  const jobCounts = {
    today: jobs.filter((j) => j.startDate === todayStr).length,
    inProgress: jobs.filter((j) => j.status === 'IN_PROGRESS' || j.status === 'PENDING').length,
    overdue: jobs.filter((j) => {
      if (j.status === 'COMPLETED' || j.status === 'CANCELLED') return false;
      return j.startDate < todayStr;
    }).length,
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      {/* Top Navigation Bar */}
      <Navbar
        unreadCount={unreadNotificationsCount}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCreateJob={() => {
          setCreateJobInitialDate(undefined);
          setIsCreateJobOpen(true);
        }}
        onOpenNotifications={() => setActiveTab('notifications')}
        onNavigateToSettings={() => setActiveTab('settings')}
        isMobileMenuOpen={isMobileMenuOpen}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
      />

      {/* Body Layout: Sidebar + Dynamic Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setIsMobileMenuOpen(false);
          }}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          unreadCount={unreadNotificationsCount}
          jobCounts={jobCounts}
          onOpenCreateJob={() => {
            setCreateJobInitialDate(undefined);
            setIsCreateJobOpen(true);
            setIsMobileMenuOpen(false);
          }}
        />

        {/* Main Content Scrollable Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <DashboardView
              jobs={jobs}
              users={users}
              onSelectJob={setSelectedJob}
              onOpenCreateJob={() => {
                setCreateJobInitialDate(undefined);
                setIsCreateJobOpen(true);
              }}
              onOpenEmailPreview={() => {
                setEmailPreviewJob(jobs[0] || null);
                setIsEmailPreviewOpen(true);
              }}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              jobs={jobs}
              users={users}
              departments={departments}
              onSelectJob={setSelectedJob}
              onSelectDateToCreate={handleSelectDateToCreate}
            />
          )}

          {activeTab === 'jobs' && (
            <JobsTableView
              jobs={jobs}
              users={users}
              departments={departments}
              categories={categories}
              onSelectJob={setSelectedJob}
              onOpenCreateJob={() => {
                setCreateJobInitialDate(undefined);
                setIsCreateJobOpen(true);
              }}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              jobs={jobs}
              users={users}
              departments={departments}
              onSelectJob={setSelectedJob}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationCenterView
              notifications={notifications}
              jobs={jobs}
              onMarkAsRead={markNotificationAsRead}
              onMarkAllAsRead={() => markAllNotificationsAsRead(profile?.uid || '')}
              onSelectJob={setSelectedJob}
              onOpenEmailPreview={() => {
                setEmailPreviewJob(jobs[0] || null);
                setIsEmailPreviewOpen(true);
              }}
            />
          )}

          {/* Admin Management Views */}
          {activeTab === 'admin-users' && role === 'ADMIN' && (
            <AdminUsersView
              users={users}
              departments={departments}
              onUpdateUser={updateUserProfile}
            />
          )}

          {activeTab === 'admin-depts' && role === 'ADMIN' && (
            <AdminDepartmentsView
              departments={departments}
              onAddDepartment={async (d) => { await addDepartment(d); }}
              onUpdateDepartment={updateDepartment}
              onDeleteDepartment={deleteDepartment}
            />
          )}

          {activeTab === 'admin-categories' && role === 'ADMIN' && (
            <AdminCategoriesView
              categories={categories}
              onAddCategory={async (c) => { await addCategory(c); }}
              onUpdateCategory={updateCategory}
              onDeleteCategory={deleteCategory}
            />
          )}

          {activeTab === 'admin-audit' && role === 'ADMIN' && (
            <AdminAuditLogsView auditLogs={auditLogs} />
          )}

          {activeTab === 'admin-settings' && role === 'ADMIN' && (
            <AdminSettingsView
              settings={settings}
              onSaveSettings={saveSystemSettings}
              onTriggerCronReminder={() => triggerCronReminders(jobs, users)}
              onClearAllData={handleClearAllData}
            />
          )}

          {activeTab === 'settings' && <SettingsView onClearAllData={handleClearAllData} />}
        </main>
      </div>

      {/* Global Modals */}

      {/* 1. Global Search Modal (Ctrl+K) */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        jobs={jobs}
        users={users}
        onSelectJob={(job) => {
          setSelectedJob(job);
          setIsSearchOpen(false);
        }}
      />

      {/* 2. Create Job Modal */}
      <CreateJobModal
        isOpen={isCreateJobOpen}
        onClose={() => {
          setIsCreateJobOpen(false);
          setCreateJobInitialDate(undefined);
        }}
        users={users}
        departments={departments}
        categories={categories}
        existingJobs={jobs}
        initialDate={createJobInitialDate}
        onSubmit={handleSaveCreateJob}
      />

      {/* 3. Job Detail Modal */}
      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          users={users}
          departments={departments}
          onUpdateJob={handleUpdateJob}
          onDeleteJob={handleDeleteJob}
        />
      )}

      {/* 4. Email Preview / Gmail Simulation Modal */}
      <EmailPreviewModal
        isOpen={isEmailPreviewOpen}
        onClose={() => setIsEmailPreviewOpen(false)}
        job={emailPreviewJob || jobs[0] || null}
      />
    </div>
  );
}
