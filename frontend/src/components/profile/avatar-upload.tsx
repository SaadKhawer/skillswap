import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import { Avatar, Button } from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';
import type { User } from '@/types';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface AvatarUploadProps {
  src?: string | null;
  alt: string;
  size?: 'lg' | 'xl';
  avatarClassName?: string;
  onUpdated?: (user: User) => void;
  onStatus?: (status: { error?: string; success?: string }) => void;
}

/**
 * Reusable profile picture uploader & remover shared across Settings and Edit Profile.
 */
export function AvatarUpload({
  src,
  alt,
  size = 'xl',
  avatarClassName,
  onUpdated,
  onStatus,
}: AvatarUploadProps) {
  const { refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      onStatus?.({ error: 'Please select a JPG, PNG, WEBP, or GIF image.' });
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      onStatus?.({ error: 'Image must be smaller than 5MB.' });
      return;
    }

    onStatus?.({});
    setIsBusy(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const updated = await api.upload<User>('/profile/me/avatar', formData, 'PATCH');
      await refreshUser();
      onUpdated?.(updated);
      onStatus?.({ success: 'Profile picture updated.' });
    } catch (err: any) {
      onStatus?.({ error: err.message || 'Failed to upload profile picture.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!src) return;
    onStatus?.({});
    setIsBusy(true);
    try {
      const updated = await api.delete<User>('/profile/me/avatar');
      await refreshUser();
      onUpdated?.(updated);
      onStatus?.({ success: 'Profile picture removed.' });
    } catch (err: any) {
      onStatus?.({ error: err.message || 'Failed to remove profile picture.' });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        disabled={isBusy}
        onClick={() => fileInputRef.current?.click()}
        aria-label={src ? 'Change profile picture' : 'Upload profile picture'}
        className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:opacity-60"
      >
        <Avatar
          src={src}
          alt={alt}
          size={size}
          className={avatarClassName}
        />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-primary-600 text-white shadow-xs transition-transform group-hover:scale-105 dark:border-surface-900">
          <Camera className="h-3 w-3" />
        </span>
      </button>

      <div className="space-y-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleFileChange}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            {isBusy ? 'Saving...' : src ? 'Change photo' : 'Upload photo'}
          </Button>
          {src && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onClick={handleRemove}
              className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-surface-400">JPG, PNG, WEBP or GIF. Max 5MB.</p>
      </div>
    </div>
  );
}
