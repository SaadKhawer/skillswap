import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, SlidersHorizontal, Clock, Award, GraduationCap,
  MapPin, ExternalLink, AlertCircle, RotateCcw,
} from 'lucide-react';
import {
  Avatar, Badge, Button, Card, CardContent, CardHeader,
  EmptyState, Input, LoadingState, Pagination, Select,
} from '@/components/ui';
import { api } from '@/lib/api';
import { SKILL_LEVELS } from '@/lib/constants';
import type { PaginatedResponse, SkillCategory, UserSkill } from '@/types';

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [results, setResults] = useState<PaginatedResponse<UserSkill> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: initialSearch,
    categoryId: '',
    level: '',
    university: '',
    location: '',
    sortBy: 'newest',
    page: 1,
  });

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    setFilters((prev) => (prev.search === urlSearch ? prev : { ...prev, search: urlSearch, page: 1 }));
  }, [searchParams]);

  useEffect(() => {
    api.get<SkillCategory[]>('/categories').then(setCategories).catch(() => {});
  }, []);

  const fetchSkills = useCallback(async () => {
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

      const data = await api.get<PaginatedResponse<UserSkill>>('/explore/skills', params);
      setResults(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load skills');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSkills();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchSkills]);

  const updateFilter = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
    if (field === 'search') {
      const next = new URLSearchParams(searchParams);
      if (value.trim()) next.set('search', value);
      else next.delete('search');
      setSearchParams(next, { replace: true });
    }
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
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
          <h1 className="text-xl font-semibold text-surface-900">Explore Skills</h1>
          <p className="mt-1 text-sm text-surface-500">
            Discover skills taught by fellow students across universities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/students">
            <Button variant="outline" size="sm">Find Students</Button>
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
                placeholder="Search by skill name, description, or student..."
                className="pl-9"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <Select
                value={filters.sortBy}
                onChange={(e) => updateFilter('sortBy', e.target.value)}
                className="flex-1 sm:w-36 sm:flex-none"
                aria-label="Sort by"
              >
                <option value="newest">Newest</option>
                <option value="name">Skill A–Z</option>
                <option value="level">Proficiency</option>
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
                label="Category"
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
                label="Proficiency"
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
        <LoadingState message="Searching skills..." />
      ) : !results || results.data.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={Search}
              title="No matching skills found"
              description={
                hasActiveFilters
                  ? 'Try adjusting or clearing your search filters to see more skills.'
                  : 'No students have listed teaching skills yet.'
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
            {results.data.map((item) => {
              const p = item.user?.profile;
              const teacherName = p ? `${p.firstName} ${p.lastName}`.trim() : 'Student';
              return (
                <Card key={item.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/app/skills/${item.skillId}`}
                          className="inline-flex items-center gap-1 text-base font-semibold text-surface-900 hover:text-primary-600"
                        >
                          {item.skill?.name}
                          <ExternalLink className="h-3.5 w-3.5 text-surface-400" />
                        </Link>
                        {item.skill?.category && (
                          <p className="text-xs text-surface-500">{item.skill.category.name}</p>
                        )}
                      </div>
                      <Badge variant="lavender">{item.level}</Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      {item.description && (
                        <p className="line-clamp-2 text-sm text-surface-600">{item.description}</p>
                      )}

                      <div className="flex flex-wrap gap-3 text-xs text-surface-500">
                        {item.yearsOfExp !== undefined && item.yearsOfExp !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3.5 w-3.5 text-surface-400" />
                            {item.yearsOfExp} yrs exp
                          </span>
                        )}
                        {item.availability && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-surface-400" />
                            {item.availability}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-surface-100 pt-3">
                      <Link
                        to={`/app/matches/${item.userId}`}
                        className="flex items-center gap-2.5 min-w-0 hover:opacity-80"
                      >
                        <Avatar src={p?.avatar} alt={teacherName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-surface-900">
                            {teacherName}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-surface-400">
                            {p?.university && (
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <GraduationCap className="h-3 w-3 shrink-0" />
                                {p.university}
                              </span>
                            )}
                            {p?.location && (
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {p.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                      <Link to={`/app/matches/${item.userId}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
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
