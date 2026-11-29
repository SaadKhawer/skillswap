import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FolderKanban, Plus, Edit3, Trash2, Search, AlertCircle,
} from 'lucide-react';
import {
  Badge, Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  EmptyState, Input, Pagination, Skeleton, Textarea,
} from '@/components/ui';
import { AdminConfirmDialog, AdminToast, type ToastMessage } from '@/components/admin/admin-toast';
import { api } from '@/lib/api';
import type { PaginatedResponse, SkillCategory } from '@/types';

const cardClass =
  'rounded-[20px] border border-surface-200/80 bg-white shadow-soft dark:border-[#1D3530] dark:bg-[#172521]';

export default function AdminCategoriesPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<PaginatedResponse<SkillCategory> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<SkillCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SkillCategory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { page: String(page), limit: '12' };
      if (search.trim()) params.search = search.trim();
      const res = await api.get<PaginatedResponse<SkillCategory>>('/admin/categories', params);
      setResults(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const t = setTimeout(loadCategories, 250);
    return () => clearTimeout(t);
  }, [loadCategories]);

  const openCreate = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
    setSortOrder('0');
    setFormOpen(true);
  };

  const openEdit = (cat: SkillCategory) => {
    setEditingCat(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setSortOrder(String(cat.sortOrder ?? 0));
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setToast({ type: 'error', text: 'Category name is required' });
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        sortOrder: parseInt(sortOrder, 10) || 0,
      };
      if (editingCat) {
        await api.patch(`/admin/categories/${editingCat.id}`, payload);
        setToast({ type: 'success', text: `Updated category "${name.trim()}".` });
      } else {
        await api.post('/admin/categories', payload);
        setToast({ type: 'success', text: `Created category "${name.trim()}".` });
      }
      setFormOpen(false);
      await loadCategories();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Failed to save category' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.delete(`/admin/categories/${deleteTarget.id}`);
      setToast({ type: 'success', text: `Deleted category "${deleteTarget.name}".` });
      setDeleteTarget(null);
      await loadCategories();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Cannot delete category' });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold">Skills & Categories</h1>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-surface-400">
            Create, edit, and organize skill categories used across the platform.
          </p>
        </div>
        <Button size="sm" className="bg-[#0E7C66] hover:bg-[#0B6552]" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      <div className={`${cardClass} p-4`}>
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B7280]" />
          <Input
            placeholder="Search categories..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-[20px]" />
          ))}
        </div>
      ) : !results || results.data.length === 0 ? (
        <div className={`${cardClass} p-6`}>
          <EmptyState
            icon={FolderKanban}
            title="No skill categories yet"
            description="Add skill categories so students can organize their teaching skills and learning goals."
            action={
              <Button size="sm" className="bg-[#0E7C66] hover:bg-[#0B6552]" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Create First Category
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.data.map((cat) => (
              <div key={cat.id} className={`${cardClass} flex flex-col justify-between p-5`}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{cat.name}</h3>
                      <p className="text-[11px] text-[#6B7280]">/{cat.slug}</p>
                    </div>
                    <Badge variant="default" className="bg-[#E4F3EF] text-[#0E7C66] dark:bg-[#1D3530] dark:text-[#E4F3EF]">
                      {cat._count?.skills ?? 0} skills
                    </Badge>
                  </div>
                  {cat.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-[#6B7280] dark:text-surface-400">
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex justify-end gap-2 border-t border-surface-100 pt-3 dark:border-[#1D3530]">
                  <Button size="sm" variant="outline" onClick={() => openEdit(cat)}>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(cat)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={results.page}
            totalPages={results.totalPages}
            total={results.total}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="rounded-[20px] dark:border-[#1D3530] dark:bg-[#172521]">
          <DialogHeader>
            <DialogTitle>{editingCat ? 'Edit Category' : 'Add Skill Category'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 py-1">
            <Input
              label="Category Name"
              placeholder="e.g. Programming, Design, Languages"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Textarea
              label="Description (optional)"
              placeholder="Brief overview of skills in this category..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#0E7C66] hover:bg-[#0B6552]" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingCat ? 'Save Changes' : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Skill Category"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? Categories with existing skills cannot be deleted.`}
        confirmLabel="Delete Category"
        destructive
        isBusy={isDeleting}
        onConfirm={handleDelete}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

