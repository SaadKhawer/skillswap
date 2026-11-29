import { Link } from 'react-router-dom';
import { GraduationCap, MapPin, BookOpen, Target, ArrowRight, Sparkles } from 'lucide-react';
import { Avatar, Badge, Button, Card, CardContent } from '@/components/ui';
import type { User } from '@/types';

interface StudentCardProps {
  student: User;
  matchScore?: number;
  isReciprocal?: boolean;
  reasons?: string[];
}

export function StudentCard({ student, matchScore, isReciprocal, reasons }: StudentCardProps) {
  const profile = student.profile;
  const fullName = profile
    ? `${profile.firstName} ${profile.lastName}`.trim()
    : 'Student';
  const teachingSkills = student.userSkills ?? [];
  const learningGoals = student.learningGoals ?? [];

  return (
    <Card className="flex flex-col justify-between transition-colors hover:border-surface-300">
      <CardContent className="flex flex-1 flex-col justify-between space-y-4 p-5">
        <div className="space-y-3">
          {/* Header with Avatar & Match Badge */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar src={profile?.avatar} alt={fullName} size="lg" />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-surface-900">
                  {fullName}
                </h3>
                {profile?.university && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-surface-500">
                    <GraduationCap className="h-3.5 w-3.5 shrink-0 text-surface-400" />
                    <span className="truncate">
                      {profile.university}
                      {profile.department ? ` · ${profile.department}` : ''}
                    </span>
                  </p>
                )}
                {profile?.location && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-surface-400">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{profile.location}</span>
                  </p>
                )}
              </div>
            </div>

            {matchScore !== undefined && (
              <div className="shrink-0 text-right">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    matchScore >= 70
                      ? 'bg-emerald-50 text-emerald-700'
                      : matchScore >= 40
                      ? 'bg-primary-50 text-primary-700'
                      : 'bg-surface-100 text-surface-700'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {matchScore}% match
                </span>
                {isReciprocal && (
                  <p className="mt-1 text-[11px] font-medium text-primary-600">Reciprocal</p>
                )}
              </div>
            )}
          </div>

          {/* Bio */}
          {profile?.bio && (
            <p className="line-clamp-2 text-xs text-surface-600 leading-relaxed">
              {profile.bio}
            </p>
          )}

          {/* Match Reasons */}
          {reasons && reasons.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {reasons.slice(0, 3).map((reason, idx) => (
                <Badge key={idx} variant="lavender" className="text-[11px]">
                  {reason}
                </Badge>
              ))}
            </div>
          )}

          {/* Teaching Skills */}
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-surface-400">
              <BookOpen className="h-3 w-3" />
              Can Teach
            </p>
            {teachingSkills.length === 0 ? (
              <p className="text-xs text-surface-400">None listed</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {teachingSkills.slice(0, 4).map((us) => (
                  <Badge key={us.id} variant="default" className="text-[11px]">
                    {us.skill?.name}
                  </Badge>
                ))}
                {teachingSkills.length > 4 && (
                  <Badge variant="outline" className="text-[11px]">
                    +{teachingSkills.length - 4} more
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Learning Interests */}
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-surface-400">
              <Target className="h-3 w-3" />
              Wants to Learn
            </p>
            {learningGoals.length === 0 ? (
              <p className="text-xs text-surface-400">None listed</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {learningGoals.slice(0, 4).map((lg) => (
                  <Badge key={lg.id} variant="secondary" className="text-[11px]">
                    {lg.skill?.name}
                  </Badge>
                ))}
                {learningGoals.length > 4 && (
                  <Badge variant="outline" className="text-[11px]">
                    +{learningGoals.length - 4} more
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="border-t border-surface-100 pt-3">
          <Link to={`/app/matches/${student.id}`}>
            <Button variant="outline" size="sm" className="w-full justify-between">
              View Match & Profile
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

