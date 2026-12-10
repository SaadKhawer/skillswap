import { useRef, useState, type FormEvent } from 'react';
import {
  FileText, FolderOpen, Link2, Plus, Trash2, Upload, ExternalLink, AlertCircle,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/ui';
import { api } from '@/lib/api';
import type { SessionResource } from '@/types';

interface SessionResourcesCardProps {
  sessionId: string;
  initialResources?: SessionResource[];
  onUpdated?: () => void;
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Session Study Vault: share study links, PDFs, slides, and code archives for the session.
 */
export function SessionResourcesCard({
  sessionId,
  initialResources = [],
  onUpdated,
}: SessionResourcesCardProps) {
  const [resources, setResources] = useState<SessionResource[]>(initialResources);
  const [mode, setMode] = useState<'none' | 'link' | 'file'>('none');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddLink = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !url.trim()) {
      setError('Both title and URL are required.');
      return;
    }

    setIsSaving(true);
    try {
      const created = await api.post<SessionResource>(`/sessions/${sessionId}/resources/link`, {
        title: title.trim(),
        url: url.trim(),
      });
      setResources((prev) => [created, ...prev]);
      setTitle('');
      setUrl('');
      setMode('none');
      onUpdated?.();
    } catch (err: any) {
      setError(err.message || 'Could not add study link.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('File must be smaller than 10MB.');
      return;
    }

    setError('');
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim() || file.name);
      formData.append('file', file);
      const created = await api.upload<SessionResource>(
        `/sessions/${sessionId}/resources/file`,
        formData,
        'POST',
      );
      setResources((prev) => [created, ...prev]);
      setTitle('');
      setMode('none');
      onUpdated?.();
    } catch (err: any) {
      setError(err.message || 'Could not upload file.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (resourceId: string) => {
    try {
      await api.delete(`/sessions/${sessionId}/resources/${resourceId}`);
      setResources((prev) => prev.filter((r) => r.id !== resourceId));
      onUpdated?.();
    } catch (err: any) {
      setError(err.message || 'Could not remove resource.');
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <FolderOpen className="h-4 w-4 text-primary-600" />
            Session Study Vault ({resources.length})
          </CardTitle>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            Attach slides, PDFs, code samples, or reference links for easy revision later.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={mode === 'link' ? 'secondary' : 'outline'}
            onClick={() => setMode(mode === 'link' ? 'none' : 'link')}
          >
            <Link2 className="h-3.5 w-3.5" />
            Add Link
          </Button>
          <Button
            size="sm"
            variant={mode === 'file' ? 'secondary' : 'outline'}
            onClick={() => setMode(mode === 'file' ? 'none' : 'file')}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload File
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {mode === 'link' && (
          <form
            onSubmit={handleAddLink}
            className="grid gap-3 rounded-xl border border-surface-200 bg-surface-50/70 p-4 sm:grid-cols-12 dark:border-surface-800 dark:bg-surface-900/40"
          >
            <div className="sm:col-span-4">
              <Input
                placeholder="Resource title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="sm:col-span-6">
              <Input
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" disabled={isSaving}>
                <Plus className="h-3.5 w-3.5" />
                Save
              </Button>
            </div>
          </form>
        )}

        {mode === 'file' && (
          <div className="flex flex-col gap-3 rounded-xl border border-surface-200 bg-surface-50/70 p-4 sm:flex-row sm:items-center dark:border-surface-800 dark:bg-surface-900/40">
            <Input
              placeholder="Optional file label (e.g. Week 1 Slides)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.zip,.json,.csv,.doc,.docx,.ppt,.pptx"
              className="hidden"
              onChange={handleUploadFile}
            />
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {isSaving ? 'Uploading...' : 'Choose File (Max 10MB)'}
            </Button>
          </div>
        )}

        {resources.length === 0 ? (
          <p className="rounded-xl border border-dashed border-surface-200 py-6 text-center text-xs text-surface-400 dark:border-surface-800">
            No study materials attached yet. Add a link or upload a file above.
          </p>
        ) : (
          <div className="divide-y divide-surface-100 rounded-xl border border-surface-100 dark:divide-surface-800 dark:border-surface-800">
            {resources.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/40">
                    {item.type === 'FILE' ? (
                      <FileText className="h-4 w-4" />
                    ) : (
                      <Link2 className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-surface-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-surface-400">
                      {item.type === 'FILE'
                        ? `${item.fileName || 'Document'} ${formatFileSize(item.fileSize)}`
                        : item.url}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {item.type}
                  </Badge>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-surface-200 px-2.5 py-1 text-xs font-medium text-surface-700 hover:bg-surface-50 dark:border-surface-700 dark:text-surface-200 dark:hover:bg-surface-800"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg p-1.5 text-surface-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
