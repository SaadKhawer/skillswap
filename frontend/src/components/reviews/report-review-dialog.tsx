import { useState } from 'react';
import { Flag, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, Select, Textarea,
} from '@/components/ui';
import { api } from '@/lib/api';
import { REPORT_REASONS } from '@/lib/constants';
import type { ReportReason } from '@/types';

interface ReportReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reviewId: string | null;
}

export function ReportReviewDialog({
  open,
  onOpenChange,
  reviewId,
}: ReportReviewDialogProps) {
  const [reason, setReason] = useState<ReportReason>('INAPPROPRIATE_REVIEW');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewId) return;
    setError('');

    if (description.trim().length < 5) {
      setError('Please describe why you are reporting this review (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post(`/reviews/${reviewId}/report`, {
        reason,
        description: description.trim(),
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setDescription('');
        onOpenChange(false);
      }, 900);
    } catch (err: any) {
      setError(err.message || 'Failed to submit report');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-red-600" />
            Report Review
          </DialogTitle>
          <DialogDescription>
            Flag inappropriate, abusive, or spam reviews for moderation.
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Report submitted. Our moderation team will review it.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-1">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <Select
              label="Reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
            >
              {Object.entries(REPORT_REASONS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </Select>

            <Textarea
              label="Details"
              placeholder="Explain why this review violates community guidelines..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

