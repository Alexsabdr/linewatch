import { useInfiniteQuery } from '@tanstack/react-query';
import { INCIDENTS_KEY } from '@/entities/incident/cache';
import { backend, type IncidentFilter } from '@/shared/api';

export const PAGE_SIZE = 500;

/** Journal pages for the virtual list: the next page is requested when the user scrolls near the end. */
export function useIncidentPages(filter: IncidentFilter) {
  return useInfiniteQuery({
    queryKey: [...INCIDENTS_KEY, filter],
    queryFn: ({ pageParam }) => backend().getIncidents(filter, pageParam, PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 30_000,
  });
}
