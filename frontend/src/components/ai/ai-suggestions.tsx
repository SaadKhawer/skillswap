import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, RefreshCw, Search, Plus, X, Compass, BookOpen, Target, AlertCircle,
} from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { AiSuggestion, AiSuggestionsResponse } from '@/types';

export function AiSuggestionsCard() {
  const [data, setData] = useState<AiSuggestionsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadSuggestions = useCallback(async () => {
    setError('');
    try {
      const res = await api.get<AiSuggestionsResponse>('/ai/suggestions');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Could not load skill suggestions');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setError('');
    try {
      const res = await api.post<AiSuggestionsResponse>('/ai/suggestions/refresh');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to refresh AI suggestions');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDismiss = async (suggestion: AiSuggestion) => {
    setDismissingId(suggestion.id);
    try {
      await api.patch(`/ai/suggestions/${suggestion.id}/dismiss`);
      setData((prev) =>
        prev
          ? {
              ...prev,
              suggestions: prev.suggestions.filter((s) => s.id !== suggestion.id),
            }
          : prev,
      );
    } catch {
      // Keep UI responsive if dismiss fails
    } finally {
      setDismissingId(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary-600 to-lavender-600 text-white shadow-soft">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <CardTitle>AI Skill Suggestions</CardTitle>
            {data && (
              <Badge
                variant={data.source === 'GEMINI' ? 'lavender' : 'secondary'}
                className="text-[10px]"
              >
                {data.source === 'GEMINI' ? 'Powered by Gemini AI' : 'Smart Catalog Picks'}
              </Badge>
            )}
          </div>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            {data?.summary ||
              'Personalized skill recommendations based on your teaching skills and learning goals.'}
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={handleRefresh}
          disabled={isLoading || isRefreshing}
          className="shrink-0"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
          {isRefreshing ? 'Generating...' : 'Refresh Suggestions'}
        </Button>
      </CardHeader>

      <CardContent>
        {error && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : !data || data.suggestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-200 py-8 text-center dark:border-surface-800">
            <Compass className="h-7 w-7 text-surface-400" />
            <p className="mt-2 text-sm font-medium text-surface-700 dark:text-surface-200">
              No active skill suggestions right now
            </p>
            <p className="mt-0.5 text-xs text-surface-500 dark:text-surface-400">
              Generate fresh personalized recommendations tailored to your profile.
            </p>
            <Button size="sm" className="mt-3" onClick={handleRefresh} disabled={isRefreshing}>
              <Sparkles className="h-3.5 w-3.5" />
              Generate Suggestions
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.suggestions.map((item) => {
              const isTeach = item.type === 'TEACH';
              const actionUrl = isTeach
                ? `/app/skills/new?skillName=${encodeURIComponent(item.skillName)}${
                    item.category ? `&category=${encodeURIComponent(item.category)}` : ''
                  }`
                : `/app/goals/new?skillName=${encodeURIComponent(item.skillName)}${
                    item.category ? `&category=${encodeURIComponent(item.category)}` : ''
                  }`;

              return (
                <div
                  key={item.id}
                  className="group relative flex flex-col justify-between rounded-xl border border-surface-200/80 bg-surface-50/50 p-4 transition-all hover:border-primary-300 hover:bg-white hover:shadow-card dark:border-surface-800 dark:bg-surface-900/50 dark:hover:border-primary-700 dark:hover:bg-surface-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="truncate text-sm font-semibold text-surface-900 dark:text-white">
                            {item.skillName}
                          </h4>
                          <Badge
                            variant={isTeach ? 'success' : 'default'}
                            className="text-[10px]"
                          >
                            {isTeach ? (
                              <span className="inline-flex items-center gap-1">
                                <BookOpen className="h-2.5 w-2.5" /> Teach
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Target className="h-2.5 w-2.5" /> Learn
                              </span>
                            )}
                          </Badge>
                        </div>
                        {item.category && (
                          <p className="mt-0.5 text-[11px] font-medium text-surface-400">
                            {item.category}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDismiss(item)}
                        disabled={dismissingId === item.id}
                        title="Dismiss suggestion"
                        className="rounded-lg p-1 text-surface-400 opacity-70 transition-colors hover:bg-surface-200 hover:text-surface-700 group-hover:opacity-100 dark:hover:bg-surface-800 dark:hover:text-surface-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-surface-600 dark:text-surface-300">
                      {item.reason}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-surface-100 pt-3 dark:border-surface-800">
                    <Link
                      to={`/app/browse?search=${encodeURIComponent(item.skillName)}`}
                      className="flex-1"
                    >
                      <Button variant="outline" size="sm" className="w-full text-xs">
                        <Search className="h-3 w-3" />
                        Browse
                      </Button>
                    </Link>
                    <Link to={actionUrl} className="flex-1">
                      <Button size="sm" className="w-full text-xs">
                        <Plus className="h-3 w-3" />
                        {isTeach ? 'Add Skill' : 'Add Goal'}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
