/**
 * DashboardFilterBar.jsx — Responsive Filter Toolbar for the Main Dashboard.
 *
 * Dynamically loads Financial Years from financialYearService.
 * Emits filter changes { datePreset, fromDate, toDate, financialYearId } to parent.
 */

import React, { useState, useEffect } from 'react';
import { Select, Button, IconButton } from '../../../components/ui';
import { IconCalendar, IconRefresh, IconClock } from '../../../constants/icons';
import { financialYearService } from '../../../services';

export const DATE_PRESETS = [
  { value: 'THIS_MONTH', label: 'This Month' },
  { value: 'THIS_QUARTER', label: 'This Quarter' },
  { value: 'THIS_YEAR', label: 'Current Financial Year' },
  { value: 'ALL', label: 'All Time' },
];

/**
 * Calculates start and end dates from a preset key.
 */
export function getDatesFromPreset(preset) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based

  switch (preset) {
    case 'THIS_MONTH': {
      const from = new Date(year, month, 1).toISOString().split('T')[0];
      const to = now.toISOString().split('T')[0];
      return { fromDate: from, toDate: to };
    }
    case 'THIS_QUARTER': {
      const qMonth = Math.floor(month / 3) * 3;
      const from = new Date(year, qMonth, 1).toISOString().split('T')[0];
      const to = now.toISOString().split('T')[0];
      return { fromDate: from, toDate: to };
    }
    case 'THIS_YEAR': {
      // Indian Financial Year: April 1 to March 31
      const fyStartYear = month >= 3 ? year : year - 1;
      const from = `${fyStartYear}-04-01`;
      const to = now.toISOString().split('T')[0];
      return { fromDate: from, toDate: to };
    }
    case 'ALL':
    default:
      return { fromDate: undefined, toDate: undefined };
  }
}

export default function DashboardFilterBar({
  filters,
  onChange,
  onRefresh,
  isRefreshing = false,
  lastUpdated,
  className = '',
}) {
  const [financialYears, setFinancialYears] = useState([]);
  const [isLoadingYears, setIsLoadingYears] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadYears() {
      setIsLoadingYears(true);
      try {
        const res = await financialYearService.listFinancialYears();
        const items = Array.isArray(res) ? res : res?.items || [];
        if (isMounted) {
          setFinancialYears(items);
        }
      } catch (err) {
        console.warn('Failed to fetch financial years for dashboard:', err);
      } finally {
        if (isMounted) setIsLoadingYears(false);
      }
    }
    loadYears();
    return () => {
      isMounted = false;
    };
  }, []);

  const fyOptions = [
    { value: '', label: 'All Financial Years' },
    ...financialYears.map((fy) => ({
      value: String(fy.id || fy.financialYearId),
      label: fy.name || fy.yearName || fy.code || `FY ${fy.id}`,
    })),
  ];

  function handlePresetChange(e) {
    const preset = e.target.value;
    const { fromDate, toDate } = getDatesFromPreset(preset);
    onChange({
      ...filters,
      datePreset: preset,
      fromDate,
      toDate,
    });
  }

  function handleFyChange(e) {
    onChange({
      ...filters,
      financialYearId: e.target.value || undefined,
    });
  }

  return (
    <div
      className={`bg-surface/80 backdrop-blur-xs border border-border/70 rounded-2xl p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs ${className}`}
    >
      {/* Left Filters Group */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-[280px]">
        {/* Date Preset Selector */}
        <div className="w-44 sm:w-48 shrink-0">
          <Select
            value={filters.datePreset || 'THIS_YEAR'}
            onChange={handlePresetChange}
            options={DATE_PRESETS}
            className="w-full text-xs"
            aria-label="Filter Date Range Preset"
          />
        </div>

        {/* Financial Year Selector */}
        <div className="w-44 sm:w-48 shrink-0">
          <Select
            value={filters.financialYearId || ''}
            onChange={handleFyChange}
            options={fyOptions}
            disabled={isLoadingYears}
            className="w-full text-xs"
            aria-label="Filter Financial Year"
          />
        </div>
      </div>

      {/* Right Action & Timestamp Group */}
      <div className="flex items-center gap-3 shrink-0 ml-auto">
        {lastUpdated && (
          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-text-muted font-mono">
            <IconClock size={12} className="text-text-muted/70" />
            <span>Updated {lastUpdated}</span>
          </span>
        )}

        <Button
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="gap-1.5 text-xs font-medium cursor-pointer"
          title="Refresh Dashboard Data"
        >
          <IconRefresh
            size={13}
            className={isRefreshing ? 'animate-spin text-primary' : ''}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </Button>
      </div>
    </div>
  );
}
