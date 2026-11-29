import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, BookOpen, Target, AlertCircle } from 'lucide-react';
import {
  Button, Card, CardContent, EmptyState, LoadingState, Pagination, Select,
} from '@/components/ui';
import { StudentCard } from '@/components/explore/student-card';
import { api } from '@/lib/api';
import type { RecommendationsResponse } from '@/types';

export default function MatchesPage() {
  const [results, setResults] = useState<RecommendationsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [type, setType] = useState<'all' | 'reciprocal' | 'one-way'>('all');
  const [minScore, setMinScore] = useState('0');
  const [page, setPage] = useState(1);

  const fetchMatches = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await api.get<RecommendationsResponse>('/matching/recommendations', {
        type,
        minScore,
        page: String(page),
        limit: '12',
      });
      setResults(data);
    } catch (err: any) {
      setError(err.message || 'Failed to compute match recommendations');
    } finally {
      setIsLoading(false);
    }
  }, [type, minScore, page]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900">Match Recommendations</h1>
          <p className="mt-1 text-sm text-surface-500">
            Smart peer matches ranked by reciprocal skill exchange, proficiency, category, and availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={type}
            onChange={(e) => {
              setType(e.target.value as 'all' | 'reciprocal' | 'one-way');
              setPage(1);
            }}
            className="w-40"
            aria-label="Match type"
          >
            <option value="all">All matches</option>
            <option value="reciprocal">Reciprocal only</option>
            <option value="one-way">One-way only</option>
          </Select>

          <Select
            value={minScore}
            onChange={(e) => {
              setMinScore(e.target.value);
              setPage(1);
            }}
            className="w-36"
            aria-label="Minimum score"
          >
            <option value="0">Any score</option>
            <option value="30">30%+ match</option>
            <option value="50">50%+ match</option>
            <option value="70">70%+ match</option>
          </Select>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingState message="Calculating smart matches..." />
      ) : results && !results.hasUserSetup ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Sparkles}
              title="Add your skills and learning goals first"
              description="Our matching engine compares what you can teach and what you want to learn against other students."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link to="/app/skills/new">
                    <Button size="sm">
                      <BookOpen className="h-4 w-4" />
                      Add teaching skill
                    </Button>
                  </Link>
                  <Link to="/app/goals/new">
                    <Button variant="outline" size="sm">
                      <Target className="h-4 w-4" />
                      Add learning goal
                    </Button>
                  </Link>
                </div>
              }
            />
          </CardContent>
        </Card>
      ) : !results || results.data.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Sparkles}
              title="No matching students found"
              description="No students currently match your selected filters or skill exchange criteria. Try relaxing the filters or exploring all students."
              action={
                <Link to="/app/students">
                  <Button variant="outline" size="sm">
                    Browse all students
                  </Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.data.map((match) => (
              <StudentCard
                key={match.student.id}
                student={match.student}
                matchScore={match.matchScore}
                isReciprocal={match.isReciprocal}
                reasons={match.reasons}
              />
            ))}
          </div>

          <Pagination
            page={results.page}
            totalPages={results.totalPages}
            total={results.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

