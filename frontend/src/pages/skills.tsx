import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Plus, Edit3, Trash2, Clock, Award,
  ExternalLink, AlertCircle, CheckCircle2,
} from 'lucide-react';
import {
  Badge, Button, Card, CardContent, CardHeader,
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { api } from '@/lib/api';
import type { UserSkill } from '@/types';

export default function SkillsPage() {
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<UserSkill | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadSkills = async () => {
    try {
      const data = await api.get<UserSkill[]>('/user-skills/me');
      setSkills(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load your teaching skills');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSkills();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/user-skills/${deleteTarget.id}`);
      setSkills((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setSuccess(`Removed "${deleteTarget.skill?.name}" from your teaching skills.`);
      setDeleteTarget(null);
    } catch (err: any) {
      setError(err.message || 'Failed to remove skill');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading your teaching skills..." />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900">Skills I Can Teach</h1>
          <p className="mt-1 text-sm text-surface-500">
            Manage the skills you offer to teach fellow students.
          </p>
        </div>
        <Link to="/app/skills/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            Add skill
          </Button>
        </Link>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {skills.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={BookOpen}
              title="No teaching skills added yet"
              description="Add skills you are confident teaching so other students can discover you and request exchanges."
              action={
                <Link to="/app/skills/new">
                  <Button size="sm">
                    <Plus className="h-4 w-4" />
                    Add your first skill
                  </Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {skills.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/app/skills/${item.skillId}`}
                      className="inline-flex items-center gap-1.5 text-base font-semibold text-surface-900 hover:text-primary-600 transition-colors"
                    >
                      {item.skill?.name}
                      <ExternalLink className="h-3.5 w-3.5 text-surface-400" />
                    </Link>
                    {item.skill?.category && (
                      <p className="mt-0.5 text-xs text-surface-500">
                        {item.skill.category.name}
                      </p>
                    )}
                  </div>
                  <Badge variant="lavender">{item.level}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  {item.description ? (
                    <p className="text-sm text-surface-600 leading-relaxed">
                      {item.description}
                    </p>
                  ) : (
                    <p className="text-sm italic text-surface-400">No description provided.</p>
                  )}

                  <div className="flex flex-wrap gap-3 text-xs text-surface-500">
                    {item.yearsOfExp !== undefined && item.yearsOfExp !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Award className="h-3.5 w-3.5 text-surface-400" />
                        {item.yearsOfExp} {item.yearsOfExp === 1 ? 'year' : 'years'} experience
                      </span>
                    )}
                    {item.availability && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-surface-400" />
                        {item.availability}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-surface-100 pt-3">
                  <Link to={`/app/skills/${item.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove teaching skill</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{' '}
              <span className="font-medium text-surface-900">{deleteTarget?.skill?.name}</span>{' '}
              from your teaching skills? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? 'Removing...' : 'Remove skill'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
