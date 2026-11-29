import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Button, Card, CardContent, CardHeader, CardTitle,
  Input, LoadingState, Select, Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { SKILL_LEVELS } from '@/lib/constants';
import type { Skill, SkillCategory, SkillLevel, UserSkill } from '@/types';

export default function SkillFormPage() {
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
    level: 'INTERMEDIATE' as SkillLevel,
    yearsOfExp: '',
    availability: '',
    description: '',
  });

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const cats = await api.get<SkillCategory[]>('/categories');
        if (!mounted) return;
        setCategories(cats);

        if (isEditing && id) {
          const existing = await api.get<UserSkill>(`/user-skills/${id}`);
          if (!mounted) return;
          setForm({
            categoryId: existing.skill?.categoryId || '',
            skillName: existing.skill?.name || '',
            level: existing.level,
            yearsOfExp: existing.yearsOfExp !== undefined && existing.yearsOfExp !== null
              ? String(existing.yearsOfExp)
              : '',
            availability: existing.availability || '',
            description: existing.description || '',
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
        if (mounted) setError(err.message || 'Failed to load skill form data');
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
    if (form.yearsOfExp) {
      const yrs = parseInt(form.yearsOfExp, 10);
      if (isNaN(yrs) || yrs < 0 || yrs > 30) {
        errors.yearsOfExp = 'Years of experience must be between 0 and 30';
      }
    }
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
        level: form.level,
        yearsOfExp: form.yearsOfExp ? parseInt(form.yearsOfExp, 10) : undefined,
        availability: form.availability.trim() || undefined,
        description: form.description.trim() || undefined,
      };

      if (isEditing && id) {
        await api.patch<UserSkill>(`/user-skills/${id}`, payload);
        setSuccess('Teaching skill updated successfully');
      } else {
        await api.post<UserSkill>('/user-skills', payload);
        setSuccess('Teaching skill added successfully');
      }
      setTimeout(() => navigate('/app/skills'), 700);
    } catch (err: any) {
      setError(err.message || 'Failed to save teaching skill');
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
          to="/app/skills"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Skills
        </Link>
        <h1 className="text-xl font-semibold text-surface-900">
          {isEditing ? 'Edit Teaching Skill' : 'Add a Skill I Can Teach'}
        </h1>
        <p className="mt-1 text-sm text-surface-500">
          Share your expertise and let other students know when you are available to teach.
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
          <CardTitle>Skill Details</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No skill categories are available yet. An administrator must create skill categories before skills can be added.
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
                  label="Skill name"
                  placeholder="e.g. React, Python, Spanish, UI Design"
                  list="category-skills-datalist"
                  value={form.skillName}
                  onChange={(e) => update('skillName', e.target.value)}
                  error={fieldErrors.skillName}
                  hint="Select an existing skill from the list or enter a new skill name in this category."
                />
                <datalist id="category-skills-datalist">
                  {categorySkills.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Proficiency level"
                  value={form.level}
                  onChange={(e) => update('level', e.target.value)}
                >
                  {SKILL_LEVELS.map((lvl) => (
                    <option key={lvl.value} value={lvl.value}>
                      {lvl.label}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Years of experience"
                  type="number"
                  min={0}
                  max={30}
                  placeholder="e.g. 2"
                  value={form.yearsOfExp}
                  onChange={(e) => update('yearsOfExp', e.target.value)}
                  error={fieldErrors.yearsOfExp}
                />
              </div>

              <Input
                label="Teaching availability"
                placeholder="e.g. Weekdays after 6 PM, Saturday mornings"
                value={form.availability}
                onChange={(e) => update('availability', e.target.value)}
                maxLength={300}
                hint="Let learners know your preferred days and times."
              />

              <Textarea
                label="Description"
                placeholder="Describe what topics you can cover and how you like to structure sessions..."
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                maxLength={500}
                hint={`${form.description.length}/500 characters`}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Link to="/app/skills">
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Add skill'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

