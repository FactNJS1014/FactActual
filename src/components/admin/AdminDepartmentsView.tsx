import React, { useState } from 'react';
import { Building2, Plus, Edit3, Trash2, CheckCircle2 } from 'lucide-react';
import { Department } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

interface AdminDepartmentsViewProps {
  departments: Department[];
  onAddDepartment: (dept: Omit<Department, 'id'>) => Promise<void>;
  onUpdateDepartment: (id: string, dept: Partial<Department>) => Promise<void>;
  onDeleteDepartment: (id: string) => Promise<void>;
}

export function AdminDepartmentsView({
  departments,
  onAddDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
}: AdminDepartmentsViewProps) {
  const { success, error } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const [formData, setFormData] = useState({ name: '', code: '', isActive: true });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAdd = () => {
    setFormData({ name: '', code: '', isActive: true });
    setShowAddModal(true);
  };

  const handleOpenEdit = (d: Department) => {
    setEditingDept(d);
    setFormData({ name: d.name, code: d.code, isActive: d.isActive });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      error('Validation error', 'Name and Code are required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingDept) {
        await onUpdateDepartment(editingDept.id, formData);
        success('Department Updated', `${formData.name} updated.`);
        setEditingDept(null);
      } else {
        await onAddDepartment(formData);
        success('Department Added', `${formData.name} created.`);
        setShowAddModal(false);
      }
    } catch (err: any) {
      error('Failed to save department', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete department "${name}"?`)) return;
    try {
      await onDeleteDepartment(id);
      success('Department Deleted', `${name} removed.`);
    } catch (err: any) {
      error('Failed to delete', err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            Department Management
          </h1>
          <p className="text-xs text-slate-500">
            Define organizational divisions and business units for job assignment
          </p>
        </div>

        <Button size="sm" onClick={handleOpenAdd} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="w-3.5 h-3.5 mr-1" />
          Add Department
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((d) => (
          <div
            key={d.id}
            className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {d.name}
                </div>
                <div className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                  Code: {d.code}
                </div>
              </div>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                  d.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {d.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button size="sm" variant="outline" onClick={() => handleOpenEdit(d)}>
                <Edit3 className="w-3 h-3 mr-1" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDelete(d.id, d.name)}
                className="text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal for Add / Edit */}
      {(showAddModal || editingDept) && (
        <Modal
          isOpen={showAddModal || !!editingDept}
          onClose={() => {
            setShowAddModal(false);
            setEditingDept(null);
          }}
          title={editingDept ? `Edit Department: ${editingDept.name}` : 'Add New Department'}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Department Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Information Technology"
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Department Code (Short) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. IT"
                className="w-full text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Active</span>
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingDept(null);
                }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button size="sm" type="submit" isLoading={isSubmitting}>
                Save Department
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
