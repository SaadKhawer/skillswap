import { useState } from 'react';
import { Star, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, Textarea,
} from '@/components/ui';
import { StarRating } from './star-rating';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import type { Review, Session } from '@/types';

interface ReviewFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: Session | null;
  onSubmitted?: (review: Review) => void;
}

export function ReviewFormDialog({
  open,
  onOpenChange,
  session,
  onSubmitted,
}: ReviewFormDialogProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!session) return null;

  const partner = session.teacherId === user?.id ? session.learner : session.teacher;
  const partnerName = partner?.profile
    ? `${partner.profile.firstName} ${partner.profile.lastName}`.trim()
    : 'your partner';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5');
      return;
    }

    setIsSubmitting(true);
    try {
      const review = await api.post<Review>('/reviews', {
        sessionId: session.id,
        rating,
        comment: comment.trim() || undefined,
      });
      setSubmitted(true);
      onSubmitted?.(review);
      setTimeout(() => {
        setSubmitted(false);
        setComment('');
        setRating(5);
        onOpenChange(false);
      }, 700);
    } catch (err: any) {
      setError(err.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" />
            Review {partnerName}
          </DialogTitle>
          <DialogDescription>
            Share your feedback for your completed{' '}
            <span className="font-medium text-surface-700 dark:text-surface-200">
              {session.skill?.name}
            </span>{' '}
            session.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Review submitted! Thank you for your feedback.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-1">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-200">
                Rating
              </label>
              <div className="flex items-center gap-3">
                <StarRating value={rating} onChange={setRating} size="lg" />
                <span className="text-xs font-medium text-surface-500">{rating} / 5</span>
              </div>
            </div>

            <Textarea
              label="Comment (optional)"
              placeholder="What went well? How helpful was the session?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={1000}
              hint={`${comment.length}/1000 characters`}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

