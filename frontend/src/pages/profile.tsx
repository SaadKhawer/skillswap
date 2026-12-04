import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3, MapPin, GraduationCap, BookOpen, Target,
  Globe, Github, Linkedin, Calendar, AlertCircle, Coins, Award,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle,
  EmptyState, LoadingState,
} from '@/components/ui';
import { StarRating } from '@/components/reviews/star-rating';
import { api } from '@/lib/api';
import type { User } from '@/types';

export default function ProfilePage() {
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      try {
        const data = await api.get<User>('/profile/me');
        if (mounted) setProfileUser(data);
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load profile');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    fetchProfile();
    return () => { mounted = false; };
  }, []);

  if (isLoading) {
    return <LoadingState message="Loading profile..." />;
  }

  if (error || !profileUser) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        <AlertCircle className="h-4 w-4 shrink-0" />
        {error || 'Unable to load profile.'}
      </div>
    );
  }

  const profile = profileUser.profile;
  const fullName = profile
    ? `${profile.firstName} ${profile.lastName}`.trim()
    : profileUser.email;
  const completion = profileUser.profileCompletion ?? 0;
  const userSkills = profileUser.userSkills ?? [];
  const learningGoals = profileUser.learningGoals ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900">My Profile</h1>
          <p className="mt-1 text-sm text-surface-500">
            Manage your student profile, skills offered, and learning interests.
          </p>
        </div>
        <Link to="/app/profile/edit">
          <Button size="sm">
            <Edit3 className="h-3.5 w-3.5" />
            Edit Profile
          </Button>
        </Link>
      </div>

      {/* Profile Completion Indicator */}
      {completion < 100 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-surface-700">Profile completion</span>
              <span className="font-semibold text-primary-600">{completion}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-100">
              <div
                className="h-full rounded-full bg-primary-600 transition-all duration-300"
                style={{ width: `${completion}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-surface-500">
              Complete your bio, avatar, university details, and location to help peers connect with you.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Main Profile Card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar
              src={profile?.avatar}
              alt={fullName}
              size="xl"
              className="h-20 w-20 text-xl"
            />
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-surface-900 dark:text-white">{fullName}</h2>
                <Badge variant="default">{profileUser.role}</Badge>
                <Link
                  to="/app/achievements"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
                >
                  <Coins className="h-3 w-3 text-amber-600" />
                  {profileUser.skillCredits ?? 3} Credits
                  <Award className="ml-1 h-3 w-3 text-primary-600" />
                </Link>
                {profileUser.ratingStats && (
                  <Link
                    to="/app/reviews"
                    className="inline-flex items-center gap-1.5 rounded-full border border-surface-200 bg-surface-50 px-2.5 py-0.5 text-xs font-medium text-surface-700 hover:border-amber-300 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-200"
                  >
                    <StarRating value={profileUser.ratingStats.averageRating} size="sm" readonly />
                    <span>
                      {profileUser.ratingStats.totalReviews > 0
                        ? `${profileUser.ratingStats.averageRating.toFixed(1)} (${profileUser.ratingStats.totalReviews})`
                        : 'No reviews yet'}
                    </span>
                  </Link>
                )}
              </div>
              <p className="text-sm text-surface-500">{profileUser.email}</p>

              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-surface-600">
                {profile?.university && (
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-surface-400" />
                    {profile.university}
                    {profile.department ? ` · ${profile.department}` : ''}
                    {profile.semester ? ` (Sem ${profile.semester})` : ''}
                  </span>
                )}
                {profile?.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-surface-400" />
                    {profile.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-surface-400" />
                  Joined {new Date(profileUser.createdAt).toLocaleDateString()}
                </span>
              </div>

              {profile?.bio ? (
                <p className="pt-2 text-sm text-surface-700 leading-relaxed">{profile.bio}</p>
              ) : (
                <p className="pt-2 text-sm italic text-surface-400">
                  No bio added yet.{' '}
                  <Link to="/app/profile/edit" className="text-primary-600 hover:underline">
                    Add a short bio
                  </Link>
                </p>
              )}

              {/* Social Links */}
              {(profile?.website || profile?.linkedin || profile?.github) && (
                <div className="flex flex-wrap gap-3 pt-2">
                  {profile.website && (
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-surface-200 px-2.5 py-1 text-xs font-medium text-surface-700 hover:bg-surface-50"
                    >
                      <Globe className="h-3.5 w-3.5 text-surface-500" />
                      Website
                    </a>
                  )}
                  {profile.linkedin && (
                    <a
                      href={profile.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-surface-200 px-2.5 py-1 text-xs font-medium text-surface-700 hover:bg-surface-50"
                    >
                      <Linkedin className="h-3.5 w-3.5 text-surface-500" />
                      LinkedIn
                    </a>
                  )}
                  {profile.github && (
                    <a
                      href={profile.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-surface-200 px-2.5 py-1 text-xs font-medium text-surface-700 hover:bg-surface-50"
                    >
                      <Github className="h-3.5 w-3.5 text-surface-500" />
                      GitHub
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Skills Offered & Learning Interests */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary-600" />
              Skills Offered
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userSkills.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No skills offered yet"
                description="Add skills you can teach to start receiving exchange requests."
                action={
                  <Link to="/app/skills/new">
                    <Button size="sm" variant="outline">Add teaching skill</Button>
                  </Link>
                }
                className="py-6"
              />
            ) : (
              <div className="space-y-3">
                {userSkills.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between rounded-lg border border-surface-100 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-surface-900">
                        {item.skill?.name}
                      </p>
                      {item.skill?.category && (
                        <p className="text-xs text-surface-500">{item.skill.category.name}</p>
                      )}
                      {item.description && (
                        <p className="mt-1 text-xs text-surface-600">{item.description}</p>
                      )}
                    </div>
                    <Badge variant="lavender">{item.level}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary-600" />
              Learning Interests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {learningGoals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No learning goals yet"
                description="List skills you want to learn so peers can match with you."
                action={
                  <Link to="/app/goals/new">
                    <Button size="sm" variant="outline">Add learning goal</Button>
                  </Link>
                }
                className="py-6"
              />
            ) : (
              <div className="space-y-3">
                {learningGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="flex items-start justify-between rounded-lg border border-surface-100 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-surface-900">
                        {goal.skill?.name}
                      </p>
                      {goal.skill?.category && (
                        <p className="text-xs text-surface-500">{goal.skill.category.name}</p>
                      )}
                      {goal.note && (
                        <p className="mt-1 text-xs text-surface-600">{goal.note}</p>
                      )}
                    </div>
                    <Badge variant="secondary">{goal.desiredLevel}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
