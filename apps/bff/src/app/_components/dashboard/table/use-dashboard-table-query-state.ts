'use client';

import { useMemo } from 'react';
import {
  parseAsInteger,
  parseAsString,
  useQueryStates,
} from 'nuqs';
import type { DashboardTableQuery } from './dashboard-table-props';

export function useDashboardTableQueryState(initial: DashboardTableQuery) {
  const parsers = useMemo(
    () => ({
      page: parseAsInteger.withDefault(initial.page),
      limit: parseAsInteger.withDefault(initial.limit),
      search: parseAsString.withDefault(initial.search),
    }),
    [initial.limit, initial.page, initial.search],
  );

  return useQueryStates(parsers, { clearOnDefault: false });
}
