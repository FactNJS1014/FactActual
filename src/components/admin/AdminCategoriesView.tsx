import React, { useState } from 'react';
import { Tag, Plus, Edit3, Trash2 } from 'lucide-react';
import { JobCategory } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

interface AdminCategoriesViewProps {
  categories: JobCategory[];
  onAddCategory: (cat: Omit<JobCategory, 'id'>) => Promise<void>;
  onUpdateCategory: (id: string, cat: Partial<JobCategory>) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export function AdminCategoriesView({
  categories,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}: AdminCategoriesViewProps) {
  const { success, error } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCat, setEditingCat] = useState<JobCategory | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#3b82f6',
    isActive: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAdd = () => {
    setFormData({ name: '', description: '', color: '#3b82f6', isActive: true });
    setShowAddModal(true);
  };

  const handleOpenEdit = (c: JobCategory) => {
    setEditingCat(c);
    setFormData({
      name: c.name,
      description: c.description || '',
      color: c.color || '#3b82f6',
      isActive: c.isActive,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      error('Validation error', 'Category Name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCat) {
        await onUpdateCategory(editingCat.id, formData);
        success('Category Updated', `${formData.name} updated.`);
        setEditingCat(null);
      } else {
        await onAddCategory(formData);
        success('Category Added', `${formData.name} created.`);
        setShowAddModal(false);
      }
    } catch (err: any) {
      error('Failed to save category', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      await onDeleteCategory(id);
      success('Category Deleted', `${name} removed.`);
    } catch (err: any) {
      error('Failed to delete category', err.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Tag className="w-5 h-5 text-blue-600" />
            Job Category Management
          </h1>
          <p className="text-xs text-slate-500">
            Define classification taxonomies and labels for jobs
          </p>
        </div>

        <Button size="sm" onClick={handleOpenAdd} className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="w-3.5 h-3.5 mr-1" />
          Add Category
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((c) => (
          <div
            key={c.id}
            className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: c.color || '#3b82f6' }}
                />
                <span
                  className={`px-1.5 py-0.2 text-[10px] font-bold rounded ${
                    c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {c.name}
              </div>
              <p className="text-xs text-slate-500 line-clamp-2">
                {c.description || 'No description provided.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button size="sm" variant="outline" onClick={() => handleOpenEdit(c)}>
                <Edit3 className="w-3 h-3" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDelete(c.id, c.name)}
                className="text-rose-600 border-rose-200 hover:bg-rose-50"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {(showAddModal || editingCat) && (
        <Modal
          isOpen={showAddModal || !!editingCat}
          onClose={() => {
            setShowAddModal(false);
            setEditingCat(null);
          }}
          title={editingCat ? `Edit Category: ${editingCat.name}` : 'Add New Category'}
          maxWidth="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Category Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Machine Maintenance"
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Description / Purpose
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Detailed scope for this category..."
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingCat(null);
                }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button size="sm" type="submit" isLoading={isSubmitting}>
                Save Category
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
