import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2, CalendarDays } from 'lucide-react';
import {
  Button, Card, CardContent, CardHeader, CardTitle,
  Input, LoadingState, Select, Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import type { ExchangeRequest, PaginatedResponse, Session, SessionMode } from '@/types';

function toLocalDateTimeInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function SessionFormPage() {
  const { id } = useParams<{ id: string }>();
  const isReschedule = !!id;
  const [searchParams] = useSearchParams();
  const preselectedExchangeId = searchParams.get('exchangeId') || '';
  const navigate = useNavigate();
  const { user } = useAuth();

  const [acceptedExchanges, setAcceptedExchanges] = useState<ExchangeRequest[]>([]);
  const [existingSession, setExistingSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    exchangeRequestId: preselectedExchangeId,
    skillId: '',
    scheduledAt: '',
    duration: '60',
    mode: 'ONLINE' as SessionMode,
    location: '',
    meetingLink: '',
    notes: '',
  });

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        if (isReschedule && id) {
          const s = await api.get<Session>(`/sessions/${id}`);
          if (!mounted) return;
          setExistingSession(s);
          setForm({
            exchangeRequestId: s.exchangeRequestId || '',
            skillId: s.skillId,
            scheduledAt: toLocalDateTimeInput(s.scheduledAt),
            duration: String(s.duration || 60),
            mode: s.mode || 'ONLINE',
            location: s.location || '',
            meetingLink: s.meetingLink || '',
            notes: s.notes || '',
          });
        } else {
          const res = await api.get<PaginatedResponse<ExchangeRequest>>('/exchange-requests', {
            box: 'all',
            status: 'ACCEPTED',
            limit: '50',
          });
          if (!mounted) return;
          setAcceptedExchanges(res.data);

          const initialEx =
            res.data.find((ex) => ex.id === preselectedExchangeId) || res.data[0];
          if (initialEx) {
            setForm((prev) => ({
              ...prev,
              exchangeRequestId: initialEx.id,
              skillId: initialEx.requestedSkillId,
            }));
          }
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load session form data');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    init();
    return () => { mounted = false; };
  }, [id, isReschedule, preselectedExchangeId]);

  const selectedExchange = acceptedExchanges.find((ex) => ex.id === form.exchangeRequestId);

  const update = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    setError('');
  };

  const handleExchangeChange = (exchangeId: string) => {
    const ex = acceptedExchanges.find((item) => item.id === exchangeId);
    setForm((prev) => ({
      ...prev,
      exchangeRequestId: exchangeId,
      skillId: ex ? ex.requestedSkillId : '',
    }));
    setFieldErrors((prev) => ({ ...prev, exchangeRequestId: '', skillId: '' }));
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!isReschedule) {
      if (!form.exchangeRequestId) errors.exchangeRequestId = 'Please select an accepted exchange';
      if (!form.skillId) errors.skillId = 'Please select the skill for this session';
    }
    if (!form.scheduledAt) {
      errors.scheduledAt = 'Date and time are required';
    } else if (new Date(form.scheduledAt) <= new Date()) {
      errors.scheduledAt = 'Scheduled date and time must be in the future';
    }
    const dur = parseInt(form.duration, 10);
    if (isNaN(dur) || dur < 15 || dur > 480) {
      errors.duration = 'Duration must be between 15 and 480 minutes';
    }
    if (form.mode === 'IN_PERSON' && !form.location.trim()) {
      errors.location = 'Location is required for in-person sessions';
    }
    if (
      form.mode === 'ONLINE' &&
      form.meetingLink.trim() &&
      !/^https?:\/\/.+/i.test(form.meetingLink.trim())
    ) {
      errors.meetingLink = 'Meeting link must start with http:// or https://';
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
      const isoDate = new Date(form.scheduledAt).toISOString();
      const duration = parseInt(form.duration, 10);

      if (isReschedule && id) {
        await api.patch<Session>(`/sessions/${id}/reschedule`, {
          scheduledAt: isoDate,
          duration,
          mode: form.mode,
          location: form.location.trim() || undefined,
          meetingLink: form.mode === 'ONLINE' ? form.meetingLink.trim() || '' : '',
          notes: form.notes.trim() || undefined,
        });
        setSuccess('Session rescheduled successfully');
        setTimeout(() => navigate(`/app/sessions/${id}`), 700);
      } else {
        const created = await api.post<Session>('/sessions', {
          exchangeRequestId: form.exchangeRequestId,
          skillId: form.skillId,
          scheduledAt: isoDate,
          duration,
          mode: form.mode,
          location: form.location.trim() || undefined,
          meetingLink: form.mode === 'ONLINE' ? form.meetingLink.trim() || undefined : undefined,
          notes: form.notes.trim() || undefined,
        });
        setSuccess('Session scheduled successfully');
        setTimeout(() => navigate(`/app/sessions/${created.id}`), 700);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save session');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={isReschedule && id ? `/app/sessions/${id}` : '/app/sessions'}
          className="inline-flex items-center gap-1.5 text-sm text-surface-500 hover:text-surface-700 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {isReschedule ? 'Session Details' : 'Sessions'}
        </Link>
        <h1 className="text-xl font-semibold text-surface-900 dark:text-white">
          {isReschedule ? 'Reschedule Session' : 'Schedule a Learning Session'}
        </h1>
        <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
          {isReschedule
            ? `Update date, time, or details for your ${existingSession?.skill?.name || ''} session.`
            : 'Schedule a 1-on-1 session with an accepted skill exchange partner.'}
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary-600" />
            Session Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!isReschedule && acceptedExchanges.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <p>
                You do not have any accepted skill exchanges yet. Sessions can only be scheduled after an exchange request is accepted.
              </p>
              <Link to="/app/requests">
                <Button size="sm" variant="outline" className="mt-1">
                  View Exchange Requests
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isReschedule && (
                <>
                  <Select
                    label="Accepted Exchange"
                    value={form.exchangeRequestId}
                    onChange={(e) => handleExchangeChange(e.target.value)}
                    error={fieldErrors.exchangeRequestId}
                  >
                    <option value="">Select an accepted exchange</option>
                    {acceptedExchanges.map((ex) => {
                      const isSender = ex.senderId === user?.id;
                      const partner = isSender ? ex.receiver : ex.sender;
                      const partnerName = partner?.profile
                        ? `${partner.profile.firstName} ${partner.profile.lastName}`.trim()
                        : 'Student';
                      return (
                        <option key={ex.id} value={ex.id}>
                          {partnerName}: {ex.offeredSkill?.name} ↔ {ex.requestedSkill?.name}
                        </option>
                      );
                    })}
                  </Select>

                  {selectedExchange && (
                    <>
                      <Select
                        label="Skill focus for this session"
                        value={form.skillId}
                        onChange={(e) => update('skillId', e.target.value)}
                        error={fieldErrors.skillId}
                      >
                        <option value={selectedExchange.offeredSkillId}>
                          {selectedExchange.offeredSkill?.name} (
                          {selectedExchange.senderId === user?.id ? 'You teach' : 'You learn'})
                        </option>
                        <option value={selectedExchange.requestedSkillId}>
                          {selectedExchange.requestedSkill?.name} (
                          {selectedExchange.receiverId === user?.id ? 'You teach' : 'You learn'})
                        </option>
                      </Select>

                      {(() => {
                        const partner =
                          selectedExchange.senderId === user?.id
                            ? selectedExchange.receiver
                            : selectedExchange.sender;
                        const slots = partner?.profile?.weeklyAvailability;
                        if (!Array.isArray(slots) || slots.length === 0) return null;
                        return (
                          <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-3 dark:border-primary-900/40 dark:bg-primary-950/20">
                            <p className="text-xs font-semibold text-primary-800 dark:text-primary-300">
                              Partner&apos;s Weekly Free Slots
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {slots.map((s, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-surface-700 shadow-soft dark:bg-surface-900 dark:text-surface-200"
                                >
                                  {s.day} {s.startTime}–{s.endTime}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Date & Time"
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => update('scheduledAt', e.target.value)}
                  error={fieldErrors.scheduledAt}
                />

                <Select
                  label="Duration"
                  value={form.duration}
                  onChange={(e) => update('duration', e.target.value)}
                  error={fieldErrors.duration}
                >
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes (1 hour)</option>
                  <option value="90">90 minutes (1.5 hours)</option>
                  <option value="120">120 minutes (2 hours)</option>
                </Select>
              </div>

              <Select
                label="Session Format"
                value={form.mode}
                onChange={(e) => update('mode', e.target.value as SessionMode)}
              >
                <option value="ONLINE">Online (Video Call)</option>
                <option value="IN_PERSON">In-Person (Campus / Library)</option>
              </Select>

              {form.mode === 'ONLINE' ? (
                <Input
                  label="Meeting Link (optional — auto-generates Jitsi Meet)"
                  placeholder="Leave blank to auto-generate a Jitsi Meet room, or paste a custom link"
                  value={form.meetingLink}
                  onChange={(e) => update('meetingLink', e.target.value)}
                  error={fieldErrors.meetingLink}
                  hint="If left blank, SkillSwap automatically creates a free private Jitsi Meet video room for this session."
                />
              ) : (
                <Input
                  label="Meeting Location"
                  placeholder="e.g. Main Campus Library, Room 204"
                  value={form.location}
                  onChange={(e) => update('location', e.target.value)}
                  error={fieldErrors.location}
                />
              )}

              <Textarea
                label="Session Notes (optional)"
                placeholder="Topics to cover, prerequisites, or agenda..."
                value={form.notes}
                onChange={(e) => update('notes', e.target.value)}
                maxLength={1000}
                hint={`${form.notes.length}/1000 characters`}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Link to={isReschedule && id ? `/app/sessions/${id}` : '/app/sessions'}>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={isSaving}>
                  {isSaving
                    ? 'Saving...'
                    : isReschedule
                    ? 'Save Reschedule'
                    : 'Schedule Session'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

