import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Users, SlidersHorizontal, AlertCircle, RotateCcw,
} from 'lucide-react';
import {
  Button, Card, CardContent, EmptyState, Input, LoadingState, Pagination, Select,
} from '@/components/ui';
import { StudentCard } from '@/components/explore/student-card';
import { api } from '@/lib/api';
import { SKILL_LEVELS } from '@/lib/constants';
import type { PaginatedResponse, SkillCategory, User } from '@/types';

export default function FindStudentsPage() {
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [results, setResults] = useState<PaginatedResponse<User> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    categoryId: '',
    level: '',
    university: '',
    location: '',
    sortBy: 'newest',
    page: 1,
  });

  useEffect(() => {
    api.get<SkillCategory[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {
        page: String(filters.page),
        limit: '12',
        sortBy: filters.sortBy,
      };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.level) params.level = filters.level;
      if (filters.university.trim()) params.university = filters.university.trim();
      if (filters.location.trim()) params.location = filters.location.trim();

      const data = await api.get<PaginatedResponse<User>>('/explore/students', params);
      setResults(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load students');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const updateFilter = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      categoryId: '',
      level: '',
      university: '',
      location: '',
      sortBy: 'newest',
      page: 1,
    });
  };

  const hasActiveFilters =
    filters.search || filters.categoryId || filters.level || filters.university || filters.location;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-surface-900">Find Students</h1>
          <p className="mt-1 text-sm text-surface-500">
            Browse students by university, location, skills offered, and learning interests.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/browse">
            <Button variant="outline" size="sm">Explore Skills</Button>
          </Link>
          <Link to="/app/matches">
            <Button size="sm">Smart Matches</Button>
          </Link>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-surface-400" />
              <Input
                placeholder="Search students by name, university, department, or skill..."
                className="pl-9"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <Select
                value={filters.sortBy}
                onChange={(e) => updateFilter('sortBy', e.target.value)}
                className="w-36"
                aria-label="Sort by"
              >
                <option value="newest">Newest</option>
                <option value="name">Name A–Z</option>
              </Select>

              <Button
                type="button"
                variant={showFilters ? 'secondary' : 'outline'}
                onClick={() => setShowFilters((v) => !v)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
            </div>
          </div>

          {showFilters && (
            <div className="grid gap-3 border-t border-surface-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                label="Skill Category"
                value={filters.categoryId}
                onChange={(e) => updateFilter('categoryId', e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>

              <Select
                label="Teaching Proficiency"
                value={filters.level}
                onChange={(e) => updateFilter('level', e.target.value)}
              >
                <option value="">Any level</option>
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl.value} value={lvl.value}>
                    {lvl.label}
                  </option>
                ))}
              </Select>

              <Input
                label="University"
                placeholder="Filter by university"
                value={filters.university}
                onChange={(e) => updateFilter('university', e.target.value)}
              />

              <Input
                label="Location"
                placeholder="Filter by city or campus"
                value={filters.location}
                onChange={(e) => updateFilter('location', e.target.value)}
              />
            </div>
          )}

          {hasActiveFilters && (
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {isLoading ? (
        <LoadingState message="Finding students..." />
      ) : !results || results.data.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Users}
              title="No students found"
              description={
                hasActiveFilters
                  ? 'No students matched your current search criteria. Try broadening your filters.'
                  : 'No other students have registered yet.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset filters
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.data.map((student) => (
              <StudentCard key={student.id} student={student} />
            ))}
          </div>

          <Pagination
            page={results.page}
            totalPages={results.totalPages}
            total={results.total}
            onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
          />
        </>
      )}
    </div>
  );
}

