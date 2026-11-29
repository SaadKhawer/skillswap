import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Sparkles, BookOpen, Target, GraduationCap, MapPin,
  Globe, Linkedin, Github, Clock, Award, AlertCircle, ArrowLeftRight, Star, Flag,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { StarRating } from '@/components/reviews/star-rating';
import { SendRequestDialog } from '@/components/exchange/send-request-dialog';
import { ReportUserDialog } from '@/components/reports/report-user-dialog';
import { api } from '@/lib/api';
import type { MatchRecommendation, UserReviewsResponse } from '@/types';

export default function MatchDetailPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const [match, setMatch] = useState<MatchRecommendation | null>(null);
  const [userReviews, setUserReviews] = useState<UserReviewsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    if (!studentId) return;
    let mounted = true;
    Promise.all([
      api.get<MatchRecommendation>(`/matching/students/${studentId}`),
      api.get<UserReviewsResponse>(`/reviews/users/${studentId}`).catch(() => null),
    ])
      .then(([data, reviewsData]) => {
        if (mounted) {
          setMatch(data);
          if (reviewsData) setUserReviews(reviewsData);
        }
      })
      .catch((err: any) => {
        if (mounted) setError(err.message || 'Failed to load match details');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => { mounted = false; };
  }, [studentId]);

  if (isLoading) {
    return <LoadingState message="Loading match details..." />;
  }

  if (error || !match) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link
          to="/app/matches"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Matches
        </Link>
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error || 'Student not found.'}
        </div>
      </div>
    );
  }

  const { student, matchScore, isReciprocal, scoreBreakdown, theyCanTeachYou, youCanTeachThem, reasons } = match;
  const profile = student.profile;
  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : 'Student';
  const allTeaching = student.userSkills ?? [];
  const allGoals = student.learningGoals ?? [];

  const breakdownRows = [
    { label: 'They can teach what you want', score: scoreBreakdown.theyTeachYouScore, max: 35 },
    { label: 'You can teach what they want', score: scoreBreakdown.youTeachThemScore, max: 35 },
    { label: 'Proficiency alignment', score: scoreBreakdown.proficiencyScore, max: 15 },
    { label: 'Availability & timezone compatibility', score: scoreBreakdown.availabilityScore, max: 10 },
    { label: 'Category & campus synergy', score: scoreBreakdown.categoryScore, max: 5 },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/app/matches"
        className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Match Recommendations
      </Link>

      {/* Student Header + Match Percentage */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Avatar src={profile?.avatar} alt={fullName} size="xl" className="h-16 w-16 text-lg" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-surface-900 dark:text-white">{fullName}</h1>
                  {isReciprocal && (
                    <Badge variant="default" className="gap-1">
                      <ArrowLeftRight className="h-3 w-3" />
                      Reciprocal Exchange
                    </Badge>
                  )}
                  {(userReviews?.ratingStats || student.ratingStats) && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 bg-surface-50 px-2.5 py-0.5 text-xs font-medium text-surface-700 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200">
                      <StarRating
                        value={(userReviews?.ratingStats || student.ratingStats)!.averageRating}
                        size="sm"
                        readonly
                      />
                      {(userReviews?.ratingStats || student.ratingStats)!.totalReviews > 0
                        ? `${(userReviews?.ratingStats || student.ratingStats)!.averageRating.toFixed(1)} (${(userReviews?.ratingStats || student.ratingStats)!.totalReviews})`
                        : 'No reviews yet'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-surface-500">
                  {profile?.university && (
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5 text-surface-400" />
                      {profile.university}
                      {profile.department ? ` · ${profile.department}` : ''}
                      {profile.semester ? ` (Sem ${profile.semester})` : ''}
                    </span>
                  )}
                  {profile?.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-surface-400" />
                      {profile.location}
                    </span>
                  )}
                </div>

                {profile?.bio && (
                  <p className="pt-1 text-sm text-surface-600 leading-relaxed">{profile.bio}</p>
                )}

                {(profile?.website || profile?.linkedin || profile?.github) && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {profile.website && (
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-surface-200 px-2.5 py-1 text-xs text-surface-700 hover:bg-surface-50"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Website
                      </a>
                    )}
                    {profile.linkedin && (
                      <a
                        href={profile.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-surface-200 px-2.5 py-1 text-xs text-surface-700 hover:bg-surface-50"
                      >
                        <Linkedin className="h-3.5 w-3.5" />
                        LinkedIn
                      </a>
                    )}
                    {profile.github && (
                      <a
                        href={profile.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-surface-200 px-2.5 py-1 text-xs text-surface-700 hover:bg-surface-50"
                      >
                        <Github className="h-3.5 w-3.5" />
                        GitHub
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 space-y-2.5 text-center">
              <div className="rounded-xl border border-primary-100 bg-primary-50/50 px-5 py-3">
                <div className="flex items-center justify-center gap-1 text-xs font-medium text-primary-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Match Score
                </div>
                <p className="mt-0.5 text-3xl font-bold text-primary-700">{matchScore}%</p>
              </div>
              <Button
                size="sm"
                className="w-full"
                onClick={() => setRequestModalOpen(true)}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Request Exchange
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="w-full text-xs text-surface-400 hover:text-red-600"
                onClick={() => setReportModalOpen(true)}
              >
                <Flag className="h-3 w-3" />
                Report Student
              </Button>
            </div>
          </div>

          {reasons.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-surface-100 pt-4">
              {reasons.map((r, i) => (
                <Badge key={i} variant="lavender">
                  {r}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Score Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Compatibility Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {breakdownRows.map((row) => {
            const pct = Math.round((row.score / row.max) * 100);
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-surface-700">{row.label}</span>
                  <span className="text-surface-500">
                    {row.score} / {row.max} pts
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                  <div
                    className="h-full rounded-full bg-primary-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Direct Skill Matches */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              They Can Teach You
            </CardTitle>
          </CardHeader>
          <CardContent>
            {theyCanTeachYou.length === 0 ? (
              <p className="text-sm text-surface-400">
                No direct overlap between their teaching skills and your learning goals.
              </p>
            ) : (
              <div className="space-y-2.5">
                {theyCanTeachYou.map((item) => (
                  <div
                    key={item.skill.id}
                    className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/app/skills/${item.skill.id}`}
                        className="text-sm font-semibold text-surface-900 hover:text-primary-600"
                      >
                        {item.skill.name}
                      </Link>
                      <Badge variant="success">{item.teacherLevel}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-surface-500">
                      Your target: {item.desiredLevel}
                      {item.availability ? ` · ${item.availability}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-4 w-4 text-primary-600" />
              You Can Teach Them
            </CardTitle>
          </CardHeader>
          <CardContent>
            {youCanTeachThem.length === 0 ? (
              <p className="text-sm text-surface-400">
                No direct overlap between your teaching skills and their learning goals.
              </p>
            ) : (
              <div className="space-y-2.5">
                {youCanTeachThem.map((item) => (
                  <div
                    key={item.skill.id}
                    className="rounded-lg border border-primary-100 bg-primary-50/40 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/app/skills/${item.skill.id}`}
                        className="text-sm font-semibold text-surface-900 hover:text-primary-600"
                      >
                        {item.skill.name}
                      </Link>
                      <Badge variant="default">Your level: {item.yourLevel}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-surface-500">
                      Their target: {item.theirDesiredLevel}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* All Student Teaching Skills & Learning Interests */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>All Teaching Skills ({allTeaching.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {allTeaching.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No teaching skills"
                description="This student hasn't added any teaching skills yet."
                className="py-4"
              />
            ) : (
              <div className="space-y-2.5">
                {allTeaching.map((us) => (
                  <div key={us.id} className="rounded-lg border border-surface-100 p-3">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/app/skills/${us.skillId}`}
                        className="text-sm font-medium text-surface-900 hover:text-primary-600"
                      >
                        {us.skill?.name}
                      </Link>
                      <Badge variant="lavender">{us.level}</Badge>
                    </div>
                    {us.description && (
                      <p className="mt-1 text-xs text-surface-600">{us.description}</p>
                    )}
                    <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-surface-400">
                      {us.yearsOfExp !== undefined && us.yearsOfExp !== null && (
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3 w-3" />
                          {us.yearsOfExp} yrs
                        </span>
                      )}
                      {us.availability && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {us.availability}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All Learning Interests ({allGoals.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {allGoals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No learning goals"
                description="This student hasn't added any learning goals yet."
                className="py-4"
              />
            ) : (
              <div className="space-y-2.5">
                {allGoals.map((lg) => (
                  <div key={lg.id} className="rounded-lg border border-surface-100 p-3">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/app/skills/${lg.skillId}`}
                        className="text-sm font-medium text-surface-900 hover:text-primary-600"
                      >
                        {lg.skill?.name}
                      </Link>
                      <Badge variant="secondary">Target: {lg.desiredLevel}</Badge>
                    </div>
                    {lg.note && <p className="mt-1 text-xs text-surface-600">{lg.note}</p>}
                    {lg.preferences && (
                      <p className="mt-1 text-[11px] text-surface-400">{lg.preferences}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Student Reviews */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" />
            Reviews ({userReviews?.ratingStats.totalReviews ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!userReviews || userReviews.reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews yet"
              description={`${fullName} hasn't received any session reviews yet.`}
              className="py-4"
            />
          ) : (
            <div className="space-y-3">
              {userReviews.reviews.slice(0, 5).map((rev) => {
                const authorName = rev.author?.profile
                  ? `${rev.author.profile.firstName} ${rev.author.profile.lastName}`.trim()
                  : 'Student';
                return (
                  <div key={rev.id} className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-surface-900 dark:text-white">
                        {authorName}
                      </span>
                      <StarRating value={rev.rating} size="sm" readonly />
                    </div>
                    {rev.comment && (
                      <p className="mt-1.5 text-xs text-surface-600 dark:text-surface-300">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <SendRequestDialog
        open={requestModalOpen}
        onOpenChange={setRequestModalOpen}
        receiver={student}
        defaultRequestedSkillId={theyCanTeachYou[0]?.skill.id}
      />

      <ReportUserDialog
        open={reportModalOpen}
        onOpenChange={setReportModalOpen}
        targetUserId={student.id}
        targetName={fullName}
        contextType="PROFILE"
      />
    </div>
  );
}

