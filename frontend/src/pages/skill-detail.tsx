import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Users, Target, Clock, Award,
  GraduationCap, AlertCircle,
} from 'lucide-react';
import {
  Avatar, Badge, Card, CardContent, CardHeader, CardTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { api } from '@/lib/api';
import type { Skill } from '@/types';

export default function SkillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [skill, setSkill] = useState<Skill | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    api
      .get<Skill>(`/skills/${id}`)
      .then((data) => {
        if (mounted) setSkill(data);
      })
      .catch((err: any) => {
        if (mounted) setError(err.message || 'Failed to load skill details');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => { mounted = false; };
  }, [id]);

  if (isLoading) {
    return <LoadingState message="Loading skill details..." />;
  }

  if (error || !skill) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to="/app/skills"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Skills
        </Link>
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error || 'Skill not found.'}
        </div>
      </div>
    );
  }

  const teachers = skill.userSkills ?? [];
  const learners = skill.learningGoals ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/app/skills"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Skills
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-surface-900">{skill.name}</h1>
          {skill.category && <Badge variant="default">{skill.category.name}</Badge>}
        </div>
        {skill.description && (
          <p className="mt-2 text-sm text-surface-600">{skill.description}</p>
        )}
      </div>

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50">
              <Users className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <p className="text-xs text-surface-500">Students Teaching</p>
              <p className="text-lg font-semibold text-surface-900">{teachers.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-lavender-50">
              <Target className="h-5 w-5 text-lavender-600" />
            </div>
            <div>
              <p className="text-xs text-surface-500">Students Learning</p>
              <p className="text-lg font-semibold text-surface-900">{learners.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Teachers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary-600" />
            Students Offering {skill.name}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {teachers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No teachers listed yet"
              description="No students are currently offering to teach this skill."
              className="py-6"
            />
          ) : (
            <div className="space-y-3">
              {teachers.map((t) => {
                const p = t.user?.profile;
                const name = p ? `${p.firstName} ${p.lastName}`.trim() : 'Student';
                return (
                  <div
                    key={t.id}
                    className="flex flex-col gap-3 rounded-lg border border-surface-100 p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar src={p?.avatar} alt={name} size="md" />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-surface-900">{name}</p>
                          <Badge variant="lavender">{t.level}</Badge>
                        </div>
                        {p?.university && (
                          <p className="inline-flex items-center gap-1 text-xs text-surface-500">
                            <GraduationCap className="h-3.5 w-3.5 text-surface-400" />
                            {p.university}{p.department ? ` · ${p.department}` : ''}
                          </p>
                        )}
                        {t.description && (
                          <p className="text-sm text-surface-600">{t.description}</p>
                        )}
                        <div className="flex flex-wrap gap-3 text-xs text-surface-500 pt-1">
                          {t.yearsOfExp !== undefined && t.yearsOfExp !== null && (
                            <span className="inline-flex items-center gap-1">
                              <Award className="h-3.5 w-3.5 text-surface-400" />
                              {t.yearsOfExp} yrs exp
                            </span>
                          )}
                          {t.availability && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-surface-400" />
                              {t.availability}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Learners */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-4 w-4 text-lavender-600" />
            Students Wanting to Learn {skill.name}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {learners.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No learning goals yet"
              description="No students have added this skill to their learning goals yet."
              className="py-6"
            />
          ) : (
            <div className="space-y-3">
              {learners.map((l) => {
                const p = l.user?.profile;
                const name = p ? `${p.firstName} ${p.lastName}`.trim() : 'Student';
                return (
                  <div
                    key={l.id}
                    className="flex items-start gap-3 rounded-lg border border-surface-100 p-4"
                  >
                    <Avatar src={p?.avatar} alt={name} size="md" />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-surface-900">{name}</p>
                        <Badge variant="secondary">Goal: {l.desiredLevel}</Badge>
                      </div>
                      {p?.university && (
                        <p className="inline-flex items-center gap-1 text-xs text-surface-500">
                          <GraduationCap className="h-3.5 w-3.5 text-surface-400" />
                          {p.university}{p.department ? ` · ${p.department}` : ''}
                        </p>
                      )}
                      {l.note && <p className="text-sm text-surface-600">{l.note}</p>}
                      {l.preferences && (
                        <p className="text-xs text-surface-500">Preferences: {l.preferences}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

