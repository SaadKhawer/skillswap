import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, total, onPageChange }: PaginationProps) {
  if (totalPages <= 1 && total === 0) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-surface-100 pt-4 sm:flex-row">
      <p className="text-xs text-surface-500">
        Page <span className="font-medium text-surface-700">{page}</span> of{' '}
        <span className="font-medium text-surface-700">{totalPages}</span> ({total}{' '}
        {total === 1 ? 'result' : 'results'})
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

