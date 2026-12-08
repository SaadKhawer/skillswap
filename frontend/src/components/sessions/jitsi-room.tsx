import { useState } from 'react';
import {
  Video, ExternalLink, Copy, Check, Maximize2, Minimize2, Sparkles, X,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui';

interface JitsiRoomSectionProps {
  meetingLink?: string | null;
  meetingRoom?: string | null;
  skillName?: string;
  displayName?: string;
  autoOpen?: boolean;
  canJoin: boolean;
  canGenerate?: boolean;
  isGenerating?: boolean;
  onGenerateRoom?: () => Promise<void>;
}

function getJitsiRoomSlug(meetingLink?: string | null, meetingRoom?: string | null): string | null {
  if (meetingRoom && meetingRoom.trim()) {
    return meetingRoom.trim();
  }
  if (!meetingLink) return null;
  try {
    const parsed = new URL(meetingLink);
    if (parsed.hostname === 'meet.jit.si' || parsed.hostname.endsWith('.jit.si')) {
      const slug = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return slug || null;
    }
  } catch {
    return null;
  }
  return null;
}

export function JitsiRoomSection({
  meetingLink,
  meetingRoom,
  skillName,
  displayName,
  autoOpen = false,
  canJoin,
  canGenerate = false,
  isGenerating = false,
  onGenerateRoom,
}: JitsiRoomSectionProps) {
  const jitsiSlug = getJitsiRoomSlug(meetingLink, meetingRoom);
  const isJitsi = !!jitsiSlug;
  const [showEmbed, setShowEmbed] = useState(Boolean(autoOpen && isJitsi && canJoin));
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!meetingLink) return;
    try {
      await navigator.clipboard.writeText(meetingLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  if (!meetingLink) {
    if (!canGenerate || !onGenerateRoom) return null;
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-dashed border-primary-200 bg-primary-50/30 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-primary-800/60 dark:bg-primary-950/20">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-surface-900 dark:text-white">
            <Video className="h-4 w-4 text-primary-600" />
            Jitsi Meet Video Room
          </p>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            This online session does not have a video link yet. Generate a free instant Jitsi Meet room for both participants.
          </p>
        </div>
        <Button size="sm" onClick={onGenerateRoom} disabled={isGenerating}>
          <Sparkles className="h-3.5 w-3.5" />
          {isGenerating ? 'Creating Room...' : 'Generate Video Room'}
        </Button>
      </div>
    );
  }

  const cleanRoomName = jitsiSlug || '';
  const jitsiEmbedUrl = isJitsi
    ? `https://meet.jit.si/${encodeURIComponent(cleanRoomName)}#config.prejoinPageEnabled=true&config.startWithAudioMuted=false${
        displayName ? `&userInfo.displayName=${encodeURIComponent(`"${displayName}"`)}` : ''
      }`
    : '';

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-xl border border-primary-100 bg-primary-50/40 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-primary-900/60 dark:bg-primary-950/30">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-primary-700 dark:text-primary-300">
              <Video className="h-3.5 w-3.5" />
              {isJitsi ? 'Jitsi Meet Video Room' : 'Online Meeting Link'}
            </span>
            {cleanRoomName && (
              <Badge variant="outline" className="font-mono text-[10px]">
                {cleanRoomName}
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-surface-600 dark:text-surface-300">
            {meetingLink}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </>
            )}
          </Button>

          {isJitsi && canJoin && (
            <Button
              size="sm"
              variant={showEmbed ? 'secondary' : 'default'}
              onClick={() => setShowEmbed((prev) => !prev)}
            >
              {showEmbed ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Close Call
                </>
              ) : (
                <>
                  <Video className="h-3.5 w-3.5" />
                  Join in App
                </>
              )}
            </Button>
          )}

          <a href={meetingLink} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant={isJitsi ? 'outline' : 'default'}>
              {isJitsi ? 'Open Tab' : 'Join Meeting'}
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>

      {showEmbed && isJitsi && canJoin && (
        <div className="overflow-hidden rounded-2xl border border-surface-200 bg-surface-950 shadow-card dark:border-surface-800">
          <div className="flex items-center justify-between border-b border-surface-800 bg-surface-900 px-4 py-2.5 text-xs text-surface-200">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-medium">
                Live Video Room {skillName ? `· ${skillName}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-surface-300 transition-colors hover:bg-surface-800 hover:text-white"
              >
                {expanded ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    Compact
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    Expand
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowEmbed(false)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-surface-300 transition-colors hover:bg-surface-800 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Leave View
              </button>
            </div>
          </div>

          <iframe
            title={`Jitsi Meet - ${cleanRoomName}`}
            src={jitsiEmbedUrl}
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
            className={`w-full border-0 transition-all ${expanded ? 'h-[460px] sm:h-[660px]' : 'h-[340px] sm:h-[480px]'}`}
          />
        </div>
      )}
    </div>
  );
}
