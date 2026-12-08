import { useEffect, useRef, useState } from 'react';
import { Code2, Copy, Check, Save, Wifi, WifiOff } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useSocket } from '@/hooks/use-socket';
import { useAuth } from '@/hooks/use-auth';
import { api } from '@/lib/api';

const LANGUAGES = [
  { value: 'markdown', label: 'Shared Notes (Markdown)' },
  { value: 'javascript', label: 'JavaScript / TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'sql', label: 'SQL' },
  { value: 'html', label: 'HTML / CSS' },
] as const;

interface CollaborativePadProps {
  sessionId: string;
  initialNotes?: string | null;
  initialLanguage?: string;
  initialUpdatedAt?: string | null;
}

export function CollaborativePad({
  sessionId,
  initialNotes,
  initialLanguage,
  initialUpdatedAt,
}: CollaborativePadProps) {
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();

  const [notes, setNotes] = useState(initialNotes ?? '');
  const [language, setLanguage] = useState(initialLanguage || 'markdown');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(initialUpdatedAt ?? null);
  const [syncNotice, setSyncNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setNotes(initialNotes ?? '');
  }, [initialNotes]);

  useEffect(() => {
    if (initialLanguage) setLanguage(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    if (!socket || !sessionId) return;

    socket.emit(
      'session:join',
      { sessionId },
      (ack?: {
        ok: boolean;
        collaborativeNotes?: string;
        notesLanguage?: string;
        notesUpdatedAt?: string;
      }) => {
        if (ack?.ok) {
          if (typeof ack.collaborativeNotes === 'string') setNotes(ack.collaborativeNotes);
          if (ack.notesLanguage) setLanguage(ack.notesLanguage);
          if (ack.notesUpdatedAt) setLastSavedAt(ack.notesUpdatedAt);
        }
      },
    );

    const onRemoteUpdate = (payload: {
      sessionId: string;
      collaborativeNotes: string;
      notesLanguage: string;
      notesUpdatedAt: string;
      updatedBy: string;
    }) => {
      if (payload.sessionId !== sessionId || payload.updatedBy === user?.id) return;
      setNotes(payload.collaborativeNotes);
      setLanguage(payload.notesLanguage);
      setLastSavedAt(payload.notesUpdatedAt);
      setSyncNotice('Partner updated notes live');
    };

    socket.on('session:notes_updated', onRemoteUpdate);
    return () => {
      socket.off('session:notes_updated', onRemoteUpdate);
    };
  }, [socket, sessionId, user?.id]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const persistNotes = async (nextNotes: string, nextLang: string, manual = false) => {
    if (manual) setIsSaving(true);
    try {
      if (socket && isConnected) {
        socket.emit(
          'session:notes_change',
          { sessionId, collaborativeNotes: nextNotes, notesLanguage: nextLang },
          (ack?: { ok: boolean; notesUpdatedAt?: string }) => {
            if (ack?.ok && ack.notesUpdatedAt) {
              setLastSavedAt(ack.notesUpdatedAt);
              setSyncNotice(manual ? 'Saved & synced with partner' : 'Live synced');
            }
          },
        );
      } else {
        const res = await api.patch<{ notesUpdatedAt: string }>(`/sessions/${sessionId}/notes`, {
          collaborativeNotes: nextNotes,
          notesLanguage: nextLang,
        });
        setLastSavedAt(res.notesUpdatedAt);
        setSyncNotice('Saved to database');
      }
    } catch {
      setSyncNotice('Save failed — retry');
    } finally {
      if (manual) setIsSaving(false);
    }
  };

  const scheduleSync = (nextNotes: string, nextLang: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      persistNotes(nextNotes, nextLang, false);
    }, 450);
  };

  const handleNotesChange = (value: string) => {
    setNotes(value);
    setSyncNotice('Typing...');
    scheduleSync(value, language);
  };

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    persistNotes(notes, nextLang, true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notes);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Code2 className="h-4 w-4 text-primary-600" />
            <CardTitle className="text-base">Live Collaborative Notes & Code Pad</CardTitle>
            <Badge variant={isConnected ? 'success' : 'secondary'} className="gap-1 text-[10px]">
              {isConnected ? (
                <>
                  <Wifi className="h-3 w-3" />
                  Live Sync
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" />
                  Offline Save
                </>
              )}
            </Badge>
          </div>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            Write code snippets, formulas, or lecture notes together in real time during your session.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            aria-label="Collaborative pad mode"
            className="h-8 w-full rounded-lg border border-surface-200 bg-white px-2.5 text-xs font-medium text-surface-700 focus:border-primary-500 focus:outline-none sm:w-auto dark:border-surface-700 dark:bg-surface-900 dark:text-surface-200"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>

          <Button size="sm" variant="outline" onClick={handleCopy} disabled={!notes}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>

          <Button
            size="sm"
            onClick={() => persistNotes(notes, language, true)}
            disabled={isSaving}
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        <textarea
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          rows={9}
          placeholder={
            language === 'markdown'
              ? 'Type shared session notes, agenda items, or key takeaways here...'
              : `Write ${language} code together with your peer...`
          }
          className="min-h-[190px] w-full rounded-xl border border-surface-200 bg-surface-950 p-3 font-mono text-xs leading-relaxed text-surface-100 placeholder:text-surface-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 sm:min-h-[240px] sm:p-4 dark:border-surface-700"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-surface-400">
          <span>{syncNotice || 'Ready to collaborate'}</span>
          <span>
            {lastSavedAt
              ? `Last updated ${new Date(lastSavedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : 'Not saved yet'}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
