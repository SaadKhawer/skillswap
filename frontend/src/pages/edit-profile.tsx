import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react';
import {
  Button, Card, CardContent, CardHeader, CardTitle,
  Input, LoadingState, Textarea,
} from '@/components/ui';
import { AvatarUpload } from '@/components/profile/avatar-upload';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import type { User, WeeklyAvailabilitySlot } from '@/types';

const DAYS_OF_WEEK: WeeklyAvailabilitySlot['day'][] = [
  'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN',
];

export default function EditProfilePage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [avatarUrl, setAvatarUrl] = useState<string | null | undefined>();
  const [availability, setAvailability] = useState<WeeklyAvailabilitySlot[]>([]);
  const [newSlot, setNewSlot] = useState<WeeklyAvailabilitySlot>({
    day: 'MON',
    startTime: '17:00',
    endTime: '19:00',
  });

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    bio: '',
    university: '',
    department: '',
    semester: '',
    location: '',
    website: '',
    linkedin: '',
    github: '',
    timezone: 'UTC',
  });

  useEffect(() => {
    let mounted = true;
    const loadProfile = async () => {
      try {
        const data = await api.get<User>('/profile/me');
        if (!mounted) return;
        const p = data.profile;
        if (p) {
          setAvatarUrl(p.avatar);
          setAvailability(Array.isArray(p.weeklyAvailability) ? p.weeklyAvailability : []);
          setForm({
            firstName: p.firstName || '',
            lastName: p.lastName || '',
            bio: p.bio || '',
            university: p.university || '',
            department: p.department || '',
            semester: p.semester ? String(p.semester) : '',
            location: p.location || '',
            website: p.website || '',
            linkedin: p.linkedin || '',
            github: p.github || '',
            timezone: p.timezone || 'UTC',
          });
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load profile');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    loadProfile();
    return () => { mounted = false; };
  }, []);

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    setSuccess('');
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!form.firstName.trim()) errors.firstName = 'First name is required';
    if (!form.lastName.trim()) errors.lastName = 'Last name is required';
    if (form.semester) {
      const sem = parseInt(form.semester, 10);
      if (isNaN(sem) || sem < 1 || sem > 12) {
        errors.semester = 'Semester must be between 1 and 12';
      }
    }
    const urlPattern = /^https?:\/\/.+/i;
    if (form.website && !urlPattern.test(form.website.trim())) {
      errors.website = 'Must start with http:// or https://';
    }
    if (form.linkedin && !urlPattern.test(form.linkedin.trim())) {
      errors.linkedin = 'Must start with http:// or https://';
    }
    if (form.github && !urlPattern.test(form.github.trim())) {
      errors.github = 'Must start with http:// or https://';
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
      await api.patch<User>('/profile/me', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        bio: form.bio.trim(),
        university: form.university.trim(),
        department: form.department.trim(),
        semester: form.semester ? parseInt(form.semester, 10) : undefined,
        location: form.location.trim(),
        website: form.website.trim(),
        linkedin: form.linkedin.trim(),
        github: form.github.trim(),
        timezone: form.timezone.trim() || 'UTC',
        weeklyAvailability: availability,
      });
      await refreshUser();
      setSuccess('Profile updated successfully');
      setTimeout(() => navigate('/app/profile'), 800);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading profile..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/app/profile"
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to profile
        </Link>
        <h1 className="text-xl font-semibold text-surface-900">Edit Profile</h1>
        <p className="mt-1 text-sm text-surface-500">
          Update your personal details, academic info, and social links.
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

      {/* Avatar Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Picture</CardTitle>
        </CardHeader>
        <CardContent>
          <AvatarUpload
            src={avatarUrl}
            alt={`${form.firstName} ${form.lastName}`}
            size="xl"
            avatarClassName="h-16 w-16 text-lg"
            onUpdated={(updated) => setAvatarUrl(updated.profile?.avatar ?? null)}
            onStatus={({ error: nextError, success: nextSuccess }) => {
              setError(nextError || '');
              setSuccess(nextSuccess || '');
            }}
          />
        </CardContent>
      </Card>

      {/* Profile Form */}
      <Card>
        <CardHeader>
          <CardTitle>Personal & Academic Information</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="First name"
                value={form.firstName}
                onChange={(e) => update('firstName', e.target.value)}
                error={fieldErrors.firstName}
              />
              <Input
                label="Last name"
                value={form.lastName}
                onChange={(e) => update('lastName', e.target.value)}
                error={fieldErrors.lastName}
              />
            </div>

            <Textarea
              label="Bio"
              placeholder="Tell other students about yourself, your interests, and what you enjoy teaching..."
              value={form.bio}
              onChange={(e) => update('bio', e.target.value)}
              maxLength={500}
              hint={`${form.bio.length}/500 characters`}
            />

            <Input
              label="University"
              placeholder="e.g. Stanford University"
              value={form.university}
              onChange={(e) => update('university', e.target.value)}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Department"
                placeholder="e.g. Computer Science"
                value={form.department}
                onChange={(e) => update('department', e.target.value)}
              />
              <Input
                label="Semester"
                type="number"
                min={1}
                max={12}
                placeholder="e.g. 5"
                value={form.semester}
                onChange={(e) => update('semester', e.target.value)}
                error={fieldErrors.semester}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Location"
                placeholder="e.g. Boston, MA"
                value={form.location}
                onChange={(e) => update('location', e.target.value)}
              />
              <Input
                label="Timezone"
                placeholder="e.g. America/New_York"
                value={form.timezone}
                onChange={(e) => update('timezone', e.target.value)}
              />
            </div>

            <div className="border-t border-surface-100 pt-4">
              <div className="mb-3">
                <h4 className="flex items-center gap-1.5 text-sm font-medium text-surface-900">
                  <Clock className="h-4 w-4 text-primary-600" />
                  Weekly Free Availability Slots
                </h4>
                <p className="mt-0.5 text-xs text-surface-500">
                  Help exchange partners pick conflict-free session times that match your schedule.
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-surface-600">Day</label>
                  <select
                    value={newSlot.day}
                    onChange={(e) =>
                      setNewSlot((prev) => ({
                        ...prev,
                        day: e.target.value as WeeklyAvailabilitySlot['day'],
                      }))
                    }
                    className="h-9 rounded-lg border border-surface-200 bg-white px-2.5 text-xs font-medium text-surface-800"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-surface-600">From</label>
                  <input
                    type="time"
                    value={newSlot.startTime}
                    onChange={(e) => setNewSlot((p) => ({ ...p, startTime: e.target.value }))}
                    className="h-9 rounded-lg border border-surface-200 bg-white px-2.5 text-xs text-surface-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-surface-600">To</label>
                  <input
                    type="time"
                    value={newSlot.endTime}
                    onChange={(e) => setNewSlot((p) => ({ ...p, endTime: e.target.value }))}
                    className="h-9 rounded-lg border border-surface-200 bg-white px-2.5 text-xs text-surface-800"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (newSlot.startTime >= newSlot.endTime) {
                      setError('Availability end time must be after start time.');
                      return;
                    }
                    setAvailability((prev) => [...prev, newSlot]);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slot
                </Button>
              </div>

              {availability.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {availability.map((slot, idx) => (
                    <span
                      key={`${slot.day}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-800"
                    >
                      {slot.day} {slot.startTime}–{slot.endTime}
                      <button
                        type="button"
                        onClick={() =>
                          setAvailability((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove slot"
                        className="text-primary-600 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-surface-100 pt-4">
              <h4 className="mb-3 text-sm font-medium text-surface-900">Social Links</h4>
              <div className="space-y-4">
                <Input
                  label="Website / Portfolio"
                  placeholder="https://yoursite.com"
                  value={form.website}
                  onChange={(e) => update('website', e.target.value)}
                  error={fieldErrors.website}
                />
                <Input
                  label="LinkedIn"
                  placeholder="https://linkedin.com/in/username"
                  value={form.linkedin}
                  onChange={(e) => update('linkedin', e.target.value)}
                  error={fieldErrors.linkedin}
                />
                <Input
                  label="GitHub"
                  placeholder="https://github.com/username"
                  value={form.github}
                  onChange={(e) => update('github', e.target.value)}
                  error={fieldErrors.github}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Link to="/app/profile">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

