/**
 * src/pages/reports/useReportUrlState.js
 * Shared helper for persisting report filters, pagination, page size, and sort in URL search params.
 */

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const RESERVED_KEYS = new Set(['page', 'pageSize', 'sortKey', 'sortDir']);
const VALID_PAGE_SIZES = new Set([10, 20, 50, 100, 'ALL']);

export function useReportUrlState(defaultFilters = {}, defaultPageSize = 20) {
  const [searchParams, setSearchParams] = useSearchParams();

  const { filterValues, pageNumber, pageSize, sortConfig } = useMemo(() => {
    const nextFilters = { ...defaultFilters };

    searchParams.forEach((value, key) => {
      if (RESERVED_KEYS.has(key)) return;
      if (value === 'true') {
        nextFilters[key] = true;
      } else if (value !== '') {
        nextFilters[key] = value;
      }
    });

    const rawPage = Number(searchParams.get('page'));
    const parsedPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

    const rawSizeParam = searchParams.get('pageSize');
    const parsedSize =
      rawSizeParam === 'ALL'
        ? 'ALL'
        : VALID_PAGE_SIZES.has(Number(rawSizeParam))
          ? Number(rawSizeParam)
          : defaultPageSize;

    const sortKey = searchParams.get('sortKey') || null;
    const rawDir = searchParams.get('sortDir');
    const sortDir = rawDir === 'desc' ? 'desc' : 'asc';

    return {
      filterValues: nextFilters,
      pageNumber: parsedPage,
      pageSize: parsedSize,
      sortConfig: { key: sortKey, direction: sortDir },
    };
  }, [searchParams, defaultFilters, defaultPageSize]);

  const updateParams = useCallback(
    (mutator) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          mutator(next);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setFilter = useCallback(
    (key, value) => {
      updateParams((next) => {
        next.delete('page');
        if (value === '' || value === null || value === undefined || value === false) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
    },
    [updateParams]
  );

  const setFilters = useCallback(
    (updates = {}) => {
      updateParams((next) => {
        next.delete('page');
        Object.entries(updates).forEach(([key, value]) => {
          if (value === '' || value === null || value === undefined || value === false) {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        });
      });
    },
    [updateParams]
  );

  const clearFilterKeys = useCallback(
    (keys = []) => {
      updateParams((next) => {
        next.delete('page');
        keys.forEach((k) => {
          if (defaultFilters[k] !== undefined && defaultFilters[k] !== '') {
            next.set(k, String(defaultFilters[k]));
          } else {
            next.delete(k);
          }
        });
      });
    },
    [updateParams, defaultFilters]
  );

  const resetAllFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        const size = prev.get('pageSize');
        if (size) next.set('pageSize', size);
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const setPage = useCallback(
    (newPage) => {
      updateParams((next) => {
        if (!newPage || newPage <= 1) {
          next.delete('page');
        } else {
          next.set('page', String(newPage));
        }
      });
    },
    [updateParams]
  );

  const setSize = useCallback(
    (newSize) => {
      const normalized = newSize === 'ALL' ? 'ALL' : Number(newSize);
      updateParams((next) => {
        next.delete('page');
        if (!VALID_PAGE_SIZES.has(normalized) || normalized === defaultPageSize) {
          next.delete('pageSize');
        } else {
          next.set('pageSize', String(normalized));
        }
      });
    },
    [updateParams, defaultPageSize]
  );

  const setSort = useCallback(
    (nextSort) => {
      updateParams((next) => {
        if (!nextSort?.key) {
          next.delete('sortKey');
          next.delete('sortDir');
        } else {
          next.set('sortKey', nextSort.key);
          next.set('sortDir', nextSort.direction === 'desc' ? 'desc' : 'asc');
        }
      });
    },
    [updateParams]
  );

  return {
    filterValues,
    pageNumber,
    pageSize,
    sortConfig,
    setFilter,
    setFilters,
    clearFilterKeys,
    resetAllFilters,
    setPage,
    setSize,
    setSort,
  };
}
