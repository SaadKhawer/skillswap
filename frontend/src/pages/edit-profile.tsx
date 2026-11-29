import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Avatar, Button, Card, CardContent, CardHeader, CardTitle,
  Input, LoadingState, Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import type { User } from '@/types';

export default function EditProfilePage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>();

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

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB');
      return;
    }

    setError('');
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const updated = await api.upload<User>('/profile/me/avatar', formData, 'PATCH');
      setAvatarUrl(updated.profile?.avatar);
      await refreshUser();
      setSuccess('Profile picture updated');
    } catch (err: any) {
      setError(err.message || 'Failed to upload profile picture');
    } finally {
      setIsUploading(false);
    }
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
        <CardContent className="flex items-center gap-5">
          <Avatar
            src={avatarUrl}
            alt={`${form.firstName} ${form.lastName}`}
            size="xl"
            className="h-16 w-16 text-lg"
          />
          <div className="space-y-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {isUploading ? 'Uploading...' : 'Upload new photo'}
            </Button>
            <p className="text-xs text-surface-400">JPG, PNG, WEBP or GIF. Max 5MB.</p>
          </div>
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

