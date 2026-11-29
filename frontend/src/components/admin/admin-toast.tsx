import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui';
import { cn } from '@/lib/utils';

export interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

export function AdminToast({
  toast,
  onClose,
}: {
  toast: ToastMessage | null;
  onClose: () => void;
}) {
  if (!toast) return null;

  return (
    <div
      role="status"
      className={cn(
        'fixed bottom-20 right-4 z-50 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-modal md:bottom-6',
        toast.type === 'success'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-[#172521] dark:text-emerald-300'
          : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-[#172521] dark:text-red-300',
      )}
    >
      {toast.type === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0E7C66]" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
      )}
      <span>{toast.text}</span>
      <button onClick={onClose} className="ml-1 rounded p-0.5 hover:bg-black/5">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  children?: React.ReactNode;
}

export function AdminConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  isBusy = false,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[20px] dark:border-[#1D3530] dark:bg-[#172521]">
        <DialogHeader>
          <DialogTitle className="dark:text-white">{title}</DialogTitle>
          <DialogDescription className="dark:text-surface-400">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isBusy}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            className={!destructive ? 'bg-[#0E7C66] hover:bg-[#0B6552]' : ''}
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy ? 'Processing...' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

