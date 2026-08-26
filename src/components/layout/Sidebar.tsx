import React from 'react';
import { 
  LayoutDashboard, 
  Calendar as CalendarIcon, 
  Briefcase, 
  BarChart3, 
  Bell, 
  Users, 
  Building2, 
  Tag, 
  ShieldAlert, 
  Sliders, 
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { cn } from '../../lib/utils';

interface SidebarProps {
  currentTab?: string;
  activeTab?: string;
  onNavigate?: (tab: string) => void;
  onSelectTab?: (tab: string) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenCreateJob?: () => void;
  unreadCount?: number;
  jobCounts?: {
    today: number;
    inProgress: number;
    overdue: number;
  };
}

export function Sidebar({
  currentTab,
  activeTab,
  onNavigate,
  onSelectTab,
  isMobileOpen = false,
  onCloseMobile = () => {},
  onOpenCreateJob = () => {},
  unreadCount = 0,
  jobCounts = { today: 0, inProgress: 0, overdue: 0 },
}: SidebarProps) {
  const selectedTab = currentTab || activeTab || 'dashboard';
  const handleNavigate = onNavigate || onSelectTab || (() => {});
  const { profile } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'calendar', label: 'Calendar View', icon: CalendarIcon, badge: null },
    { 
      id: 'jobs', 
      label: 'Job Management', 
      icon: Briefcase, 
      badge: jobCounts.inProgress > 0 ? `${jobCounts.inProgress} active` : null 
    },
    { id: 'reports', label: 'Actual Reports', icon: BarChart3, badge: null },
    { 
      id: 'notifications', 
      label: 'Notification Center', 
      icon: Bell, 
      badge: unreadCount > 0 ? `${unreadCount} new` : null 
    },
  ];

  const toolItems = [
    { id: 'admin-categories', label: 'Job Categories', icon: Tag },
    { id: 'admin-depts', label: 'Departments', icon: Building2 },
    { id: 'admin-settings', label: 'System & Reminders', icon: Sliders },
  ];

  const handleItemClick = (id: string) => {
    handleNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed lg:sticky top-0 lg:top-[57px] left-0 z-50 lg:z-30 h-full lg:h-[calc(100vh-57px)] w-64 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-200 ease-in-out shrink-0 overflow-y-auto shadow-2xl lg:shadow-none',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="p-4 space-y-5">
          {/* Mobile Drawer Header with Close Button */}
          <div className="flex lg:hidden items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
                F
              </div>
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                Fact<span className="text-blue-600">Actual</span>Job
              </span>
            </div>
            <button
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Create Job Action */}
          <div>
            <button
              onClick={() => {
                onOpenCreateJob();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create New Job</span>
            </button>
          </div>

          {/* Main Navigation */}
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Workspace
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = selectedTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer',
                      active
                        ? 'bg-blue-600/10 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/50 dark:border-blue-800/40'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={cn('w-4 h-4', active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400')} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-md">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Status Quick Filters Widget */}
          <div className="p-3 bg-white dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Live Snapshot
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div 
                onClick={() => handleItemClick('jobs')}
                className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{jobCounts.today}</div>
                <div className="text-[10px] text-slate-400">Today</div>
              </div>
              <div 
                onClick={() => handleItemClick('jobs')}
                className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100/60 cursor-pointer transition-colors"
              >
                <div className="text-xs font-bold text-blue-700 dark:text-blue-300">{jobCounts.inProgress}</div>
                <div className="text-[10px] text-blue-500">Active</div>
              </div>
              <div 
                onClick={() => handleItemClick('jobs')}
                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100/60 cursor-pointer transition-colors"
              >
                <div className="text-xs font-bold text-rose-700 dark:text-rose-300">{jobCounts.overdue}</div>
                <div className="text-[10px] text-rose-500">Overdue</div>
              </div>
            </div>
          </div>

          {/* Tools & Configuration Section */}
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Tools & Config
            </div>
            <nav className="space-y-1">
              {toolItems.map((item) => {
                const Icon = item.icon;
                const active = selectedTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleItemClick(item.id)}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer',
                      active
                        ? 'bg-blue-600/10 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/50 dark:border-blue-800/40'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                    )}
                  >
                    <Icon className={cn('w-4 h-4', active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400')} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* User Info Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-bold text-xs flex items-center justify-center">
              {profile?.displayName?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {profile?.displayName || 'User'}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {profile?.email || 'user@factactualjob.com'}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
