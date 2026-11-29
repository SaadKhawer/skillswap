import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Button, Card, CardContent, CardHeader, CardTitle,
  Input, LoadingState, Select, Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { SKILL_LEVELS } from '@/lib/constants';
import type { LearningGoal, Skill, SkillCategory, SkillLevel } from '@/types';

export default function GoalFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;
  const [searchParams] = useSearchParams();
  const initialSkillName = searchParams.get('skillName') || '';
  const initialCategoryName = searchParams.get('category') || '';
  const navigate = useNavigate();

  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [categorySkills, setCategorySkills] = useState<Skill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    categoryId: '',
    skillName: initialSkillName,
    desiredLevel: 'BEGINNER' as SkillLevel,
    preferences: '',
    note: '',
  });

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const cats = await api.get<SkillCategory[]>('/categories');
        if (!mounted) return;
        setCategories(cats);

        if (isEditing && id) {
          const existing = await api.get<LearningGoal>(`/learning-goals/${id}`);
          if (!mounted) return;
          setForm({
            categoryId: existing.skill?.categoryId || '',
            skillName: existing.skill?.name || '',
            desiredLevel: existing.desiredLevel,
            preferences: existing.preferences || '',
            note: existing.note || '',
          });
        } else if (cats.length > 0) {
          const matchedCat = initialCategoryName
            ? cats.find(
                (c) =>
                  c.name.toLowerCase().includes(initialCategoryName.toLowerCase()) ||
                  initialCategoryName.toLowerCase().includes(c.name.toLowerCase()),
              )
            : undefined;
          setForm((prev) => ({ ...prev, categoryId: (matchedCat || cats[0]).id }));
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load learning goal form data');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    init();
    return () => { mounted = false; };
  }, [id, isEditing, initialCategoryName]);

  useEffect(() => {
    if (!form.categoryId) {
      setCategorySkills([]);
      return;
    }
    let mounted = true;
    api
      .get<Skill[]>('/skills', { categoryId: form.categoryId })
      .then((data) => {
        if (mounted) setCategorySkills(data);
      })
      .catch(() => {
        if (mounted) setCategorySkills([]);
      });
    return () => { mounted = false; };
  }, [form.categoryId]);

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    setError('');
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.categoryId) errors.categoryId = 'Please select a skill category';
    if (!form.skillName.trim()) errors.skillName = 'Skill name is required';
    else if (form.skillName.trim().length < 2) errors.skillName = 'Skill name must be at least 2 characters';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!validate()) return;

    setIsSaving(true);
    try {
      const payload = {
        categoryId: form.categoryId,
        skillName: form.skillName.trim(),
        desiredLevel: form.desiredLevel,
        preferences: form.preferences.trim() || undefined,
        note: form.note.trim() || undefined,
      };

      if (isEditing && id) {
        await api.patch<LearningGoal>(`/learning-goals/${id}`, payload);
        setSuccess('Learning goal updated successfully');
      } else {
        await api.post<LearningGoal>('/learning-goals', payload);
        setSuccess('Learning goal added successfully');
      }
      setTimeout(() => navigate('/app/goals'), 700);
    } catch (err: any) {
      setError(err.message || 'Failed to save learning goal');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/app/goals"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Learning Goals
        </Link>
        <h1 className="text-xl font-semibold text-surface-900">
          {isEditing ? 'Edit Learning Goal' : 'Add a Learning Goal'}
        </h1>
        <p className="mt-1 text-sm text-surface-500">
          Specify what you want to learn, your target level, and how you prefer to learn.
        </p>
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

      <Card>
        <CardHeader>
          <CardTitle>Goal Details</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No skill categories are available yet. An administrator must create skill categories before learning goals can be added.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Select
                label="Skill category"
                value={form.categoryId}
                onChange={(e) => update('categoryId', e.target.value)}
                error={fieldErrors.categoryId}
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>

              <div>
                <Input
                  label="Skill you want to learn"
                  placeholder="e.g. Figma, Machine Learning, French"
                  list="goal-skills-datalist"
                  value={form.skillName}
                  onChange={(e) => update('skillName', e.target.value)}
                  error={fieldErrors.skillName}
                  hint="Select an existing skill from the list or enter a new skill name in this category."
                />
                <datalist id="goal-skills-datalist">
                  {categorySkills.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>

              <Select
                label="Desired proficiency level"
                value={form.desiredLevel}
                onChange={(e) => update('desiredLevel', e.target.value)}
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </Select>

              <Input
                label="Learning preferences"
                placeholder="e.g. Online 1-on-1 sessions, hands-on projects, weekends"
                value={form.preferences}
                onChange={(e) => update('preferences', e.target.value)}
                maxLength={300}
                hint="Describe your preferred session format, pace, or schedule."
              />

              <Textarea
                label="Learning note"
                placeholder="What specific topics or goals are you hoping to achieve?"
                value={form.note}
                onChange={(e) => update('note', e.target.value)}
                maxLength={500}
                hint={`${form.note.length}/500 characters`}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Link to="/app/goals">
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Add learning goal'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

