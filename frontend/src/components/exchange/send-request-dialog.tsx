import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, AlertCircle, CheckCircle2, Send } from 'lucide-react';
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, Select, Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import type { ExchangeRequest, User, UserSkill } from '@/types';

interface SendRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receiver: User;
  defaultRequestedSkillId?: string;
}

export function SendRequestDialog({
  open,
  onOpenChange,
  receiver,
  defaultRequestedSkillId,
}: SendRequestDialogProps) {
  const [mySkills, setMySkills] = useState<UserSkill[]>([]);
  const [isLoadingSkills, setIsLoadingSkills] = useState(false);
  const [offeredSkillId, setOfferedSkillId] = useState('');
  const [requestedSkillId, setRequestedSkillId] = useState(defaultRequestedSkillId || '');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdRequest, setCreatedRequest] = useState<ExchangeRequest | null>(null);

  const receiverSkills = receiver.userSkills ?? [];
  const receiverName = receiver.profile
    ? `${receiver.profile.firstName} ${receiver.profile.lastName}`.trim()
    : 'this student';

  useEffect(() => {
    if (!open) return;
    setError('');
    setCreatedRequest(null);
    setRequestedSkillId(defaultRequestedSkillId || receiverSkills[0]?.skillId || '');

    setIsLoadingSkills(true);
    api
      .get<UserSkill[]>('/user-skills/me')
      .then((data) => {
        setMySkills(data);
        if (data.length > 0 && !offeredSkillId) {
          setOfferedSkillId(data[0].skillId);
        }
      })
      .catch(() => {
        setError('Failed to load your teaching skills');
      })
      .finally(() => {
        setIsLoadingSkills(false);
      });
  }, [open, defaultRequestedSkillId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!offeredSkillId) {
      setError('Please select a skill you offer to teach.');
      return;
    }
    if (!requestedSkillId) {
      setError('Please select a skill you want to learn.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await api.post<ExchangeRequest>('/exchange-requests', {
        receiverId: receiver.id,
        offeredSkillId,
        requestedSkillId,
        message: message.trim() || undefined,
      });
      setCreatedRequest(created);
    } catch (err: any) {
      setError(err.message || 'Failed to send exchange request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-primary-600" />
            Request Skill Exchange
          </DialogTitle>
          <DialogDescription>
            Propose a skill exchange with {receiverName}.
          </DialogDescription>
        </DialogHeader>

        {createdRequest ? (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="font-medium">Exchange request sent!</p>
                <p className="mt-0.5 text-xs text-emerald-700">
                  {receiverName} has been notified and can now accept or reject your proposal.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Link to={`/app/requests/${createdRequest.id}`}>
                <Button>View Request</Button>
              </Link>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-1">
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {isLoadingSkills ? (
              <p className="text-xs text-surface-500">Loading your teaching skills...</p>
            ) : mySkills.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                You need at least one teaching skill before sending an exchange request.{' '}
                <Link to="/app/skills/new" className="font-semibold underline">
                  Add a teaching skill
                </Link>
              </div>
            ) : receiverSkills.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                {receiverName} has not listed any teaching skills yet.
              </div>
            ) : (
              <>
                <Select
                  label="Skill you offer to teach"
                  value={offeredSkillId}
                  onChange={(e) => setOfferedSkillId(e.target.value)}
                >
                  <option value="">Select your teaching skill</option>
                  {mySkills.map((us) => (
                    <option key={us.id} value={us.skillId}>
                      {us.skill?.name} ({us.level})
                    </option>
                  ))}
                </Select>

                <Select
                  label={`Skill you want to learn from ${receiverName}`}
                  value={requestedSkillId}
                  onChange={(e) => setRequestedSkillId(e.target.value)}
                >
                  <option value="">Select skill to learn</option>
                  {receiverSkills.map((us) => (
                    <option key={us.id} value={us.skillId}>
                      {us.skill?.name} ({us.level})
                    </option>
                  ))}
                </Select>

                <Textarea
                  label="Introductory message (optional)"
                  placeholder={`Hi ${receiverName}, I'd love to swap skills and schedule a session...`}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={1000}
                  hint={`${message.length}/1000 characters`}
                />
              </>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || mySkills.length === 0 || receiverSkills.length === 0}
              >
                <Send className="h-3.5 w-3.5" />
                {isSubmitting ? 'Sending...' : 'Send Request'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

