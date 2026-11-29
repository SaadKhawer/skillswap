import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target, Plus, Edit3, Trash2, SlidersHorizontal,
  ExternalLink, AlertCircle, CheckCircle2,
} from 'lucide-react';
import {
  Badge, Button, Card, CardContent, CardHeader,
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { api } from '@/lib/api';
import type { LearningGoal } from '@/types';

export default function LearningGoalsPage() {
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<LearningGoal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadGoals = async () => {
    try {
      const data = await api.get<LearningGoal[]>('/learning-goals/me');
      setGoals(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load your learning goals');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/learning-goals/${deleteTarget.id}`);
      setGoals((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setSuccess(`Removed "${deleteTarget.skill?.name}" from your learning goals.`);
      setDeleteTarget(null);
    } catch (err: any) {
      setError(err.message || 'Failed to remove learning goal');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading your learning goals..." />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900">Learning Goals</h1>
          <p className="mt-1 text-sm text-surface-500">
            Track the skills you want to learn and your preferred learning style.
          </p>
        </div>
        <Link to="/app/goals/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            Add learning goal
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

      {goals.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Target}
              title="No learning goals added yet"
              description="Add skills you want to learn so peers can find you for mutual skill exchanges."
              action={
                <Link to="/app/goals/new">
                  <Button size="sm">
                    <Plus className="h-4 w-4" />
                    Add your first learning goal
                  </Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {goals.map((goal) => (
            <Card key={goal.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/app/skills/${goal.skillId}`}
                      className="inline-flex items-center gap-1.5 text-base font-semibold text-surface-900 hover:text-primary-600 transition-colors"
                    >
                      {goal.skill?.name}
                      <ExternalLink className="h-3.5 w-3.5 text-surface-400" />
                    </Link>
                    {goal.skill?.category && (
                      <p className="mt-0.5 text-xs text-surface-500">
                        {goal.skill.category.name}
                      </p>
                    )}
                  </div>
                  <Badge variant="secondary">Target: {goal.desiredLevel}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  {goal.note ? (
                    <p className="text-sm text-surface-600 leading-relaxed">{goal.note}</p>
                  ) : (
                    <p className="text-sm italic text-surface-400">No learning note added.</p>
                  )}

                  {goal.preferences && (
                    <div className="inline-flex items-start gap-1.5 text-xs text-surface-500">
                      <SlidersHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-surface-400" />
                      <span>{goal.preferences}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-surface-100 pt-3">
                  <Link to={`/app/goals/${goal.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeleteTarget(goal)}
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
            <DialogTitle>Remove learning goal</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{' '}
              <span className="font-medium text-surface-900">{deleteTarget?.skill?.name}</span>{' '}
              from your learning goals? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? 'Removing...' : 'Remove goal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

