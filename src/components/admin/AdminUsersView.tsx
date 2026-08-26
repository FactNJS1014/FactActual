import React, { useState } from 'react';
import { Users, Shield, CheckCircle, XCircle, Edit3, UserCheck } from 'lucide-react';
import { UserProfile, UserRole, Department } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useAuth } from '../../lib/auth-context';
import { useToast } from '../ui/Toast';
import { recordAuditLog } from '../../lib/db-service';

interface AdminUsersViewProps {
  users: UserProfile[];
  departments?: Department[];
  onUpdateUser: (uid: string, data: Partial<UserProfile>) => Promise<void>;
}

export function AdminUsersView({ users, onUpdateUser }: AdminUsersViewProps) {
  const { profile } = useAuth();
  const { success, error, warning } = useToast();

  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('USER');
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const handleOpenEdit = (u: UserProfile) => {
    setSelectedUser(u);
    setEditRole(u.role);
    setEditIsActive(u.isActive);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    // Check: Admin cannot deactivate or demote self
    if (selectedUser.uid === profile?.uid && (!editIsActive || editRole !== 'ADMIN')) {
      warning('Forbidden Action', 'You cannot deactivate or demote your own administrator account.');
      return;
    }

    setIsSaving(true);
    try {
      await onUpdateUser(selectedUser.uid, {
        role: editRole,
        isActive: editIsActive,
      });

      await recordAuditLog(
        profile?.uid || 'admin',
        profile?.displayName || 'Admin',
        profile?.email || 'admin@factactualjob.com',
        'CHANGE_USER_ROLE',
        'ROLE',
        `Changed role/status for user ${selectedUser.displayName} to ${editRole} (Active: ${editIsActive})`
      );

      success('User Updated', `${selectedUser.displayName} updated successfully.`);
      setSelectedUser(null);
    } catch (err: any) {
      error('Failed to update user', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            User & Role Management
          </h1>
          <p className="text-xs text-slate-500">
            Configure personal workspace roles: ADMIN (Full Control & System Settings) and USER (Job Management & Time Tracking)
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">User Details</th>
                <th className="py-3 px-4">Role Permission</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timezone</th>
                <th className="py-3 px-4">2FA Security</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => {
                const isSelf = u.uid === profile?.uid;
                return (
                  <tr key={u.uid} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center">
                          {u.displayName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <span>{u.displayName}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.2 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-[10px] font-bold rounded">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono ${
                          u.role === 'ADMIN'
                            ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-xs">
                          <CheckCircle className="w-3.5 h-3.5" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-semibold text-xs">
                          <XCircle className="w-3.5 h-3.5" /> Deactivated
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {u.timezone || 'Asia/Bangkok'}
                    </td>

                    <td className="py-3 px-4">
                      {u.twoFactorEnabled ? (
                        <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 px-2 py-0.5 rounded">
                          Enabled (TOTP)
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">Disabled</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenEdit(u)}
                        className="text-xs"
                      >
                        <Edit3 className="w-3 h-3 mr-1" />
                        Edit Role
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User Role Modal */}
      {selectedUser && (
        <Modal
          isOpen={!!selectedUser}
          onClose={() => setSelectedUser(null)}
          title={`Edit User: ${selectedUser.displayName}`}
          subtitle="Configure Role permissions and account active status"
          maxWidth="md"
        >
          <form onSubmit={handleSaveUser} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Role Permission Tier
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['ADMIN', 'USER'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setEditRole(r)}
                    className={`py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      editRole === r
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {r === 'ADMIN' ? 'ADMIN (Full Access)' : 'USER (Personal)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Account Active Status
                </div>
                <div className="text-[10px] text-slate-400">
                  Deactivated users cannot log into the system
                </div>
              </div>
              <input
                type="checkbox"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setSelectedUser(null)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button size="sm" type="submit" isLoading={isSaving}>
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
