/**
 * src/components/reports/ReportFilterBar.jsx
 * Reusable dynamic filter bar component for Reports.
 * Renders filter controls dynamically based on the configuration array.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { financialYearService } from '../../services';
import { Search, Filter, RotateCcw } from 'lucide-react';
import {
  Card,
  Button,
  Input,
  SearchableSelect,
  DatePicker,
  Checkbox,
} from '../ui';

const DEFAULT_MONTH_OPTIONS = [
  { value: '', label: 'All Months' },
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function ReportFilterBar({
  filters = [],
  values = {},
  onChange,
  onApply,
  onReset,
  isLoading = false,
  className = '',
}) {
  const [financialYears, setFinancialYears] = useState([]);
  const [isLoadingYears, setIsLoadingYears] = useState(false);

  const needsFinancialYears = useMemo(
    () => filters.some((filter) =>
      filter.type === 'financialYear' && !(filter.options && filter.options.length)
    ),
    [filters]
  );

  useEffect(() => {
    if (!needsFinancialYears) return undefined;

    let isMounted = true;
    async function loadFinancialYears() {
      setIsLoadingYears(true);
      try {
        const res = await financialYearService.listFinancialYears();
        const items = Array.isArray(res) ? res : (res?.items || []);
        if (isMounted) setFinancialYears(items);
      } catch (error) {
        console.warn('Failed to fetch financial years for report filters:', error);
      } finally {
        if (isMounted) setIsLoadingYears(false);
      }
    }

    loadFinancialYears();
    return () => {
      isMounted = false;
    };
  }, [needsFinancialYears]);

  const fyOptions = useMemo(() => [
    { value: '', label: 'All Financial Years' },
    ...financialYears.map((fy) => ({
      value: String(fy.id ?? fy.financialYearId),
      label: fy.name || fy.yearName || fy.code || `FY ${fy.id ?? fy.financialYearId}`,
    })),
  ], [financialYears]);

  const hasActiveFilters = useMemo(() => {
    return Object.values(values || {}).some(
      (v) => v !== '' && v !== null && v !== undefined && v !== false
    );
  }, [values]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onApply) onApply();
  };

  return (
    <Card padding="sm" className={`border border-border bg-card shadow-2xs ${className}`}>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        {filters.map((filter, index) => {
          const type = filter.type;

          if (type === 'search') {
            const key = filter.key || 'Search';
            return (
              <div key={key || index} className="w-full sm:w-64 min-w-[200px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <Input
                  id={`filter-${key}`}
                  size="sm"
                  placeholder={filter.placeholder || 'Search...'}
                  value={values[key] ?? ''}
                  onChange={(e) => onChange?.(key, e.target.value)}
                  leftIcon={<Search size={14} className="text-text-muted" />}
                />
              </div>
            );
          }

          if (type === 'daterange') {
            const fromKey = filter.fromKey || 'FromDate';
            const toKey = filter.toKey || 'ToDate';
            return (
              <div key={`daterange-${fromKey}-${toKey}-${index}`} className="flex flex-col gap-1 w-full sm:w-auto">
                {filter.label && (
                  <span className="block text-2xs font-semibold text-text-muted">
                    {filter.label}
                  </span>
                )}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <div className="w-full sm:w-36 min-w-[130px]">
                    <DatePicker
                      id={`filter-${fromKey}`}
                      size="sm"
                      placeholder={filter.fromPlaceholder || 'From Date'}
                      value={values[fromKey] ?? ''}
                      onChange={(e) => {
                        const val = e?.target?.value !== undefined ? e.target.value : e;
                        onChange?.(fromKey, val);
                      }}
                    />
                  </div>
                  <span className="text-text-muted text-xs hidden sm:inline">to</span>
                  <div className="w-full sm:w-36 min-w-[130px]">
                    <DatePicker
                      id={`filter-${toKey}`}
                      size="sm"
                      placeholder={filter.toPlaceholder || 'To Date'}
                      value={values[toKey] ?? ''}
                      onChange={(e) => {
                        const val = e?.target?.value !== undefined ? e.target.value : e;
                        onChange?.(toKey, val);
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          }

          if (type === 'financialYear') {
            const key = filter.key || 'FinancialYearId';
            return (
              <div key={key || index} className="w-full sm:w-44 min-w-[150px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <SearchableSelect
                  id={`filter-${key}`}
                  size="sm"
                  placeholder={filter.placeholder || filter.label || 'Financial Year'}
                  searchPlaceholder="Search FY..."
                  options={filter.options?.length ? filter.options : fyOptions}
                  disabled={isLoadingYears}
                  value={values[key] ?? ''}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onChange?.(key, val);
                  }}
                />
              </div>
            );
          }

          if (type === 'month') {
            const key = filter.key || 'Month';
            return (
              <div key={key || index} className="w-full sm:w-36 min-w-[130px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <SearchableSelect
                  id={`filter-${key}`}
                  size="sm"
                  placeholder={filter.placeholder || filter.label || 'Month'}
                  searchPlaceholder="Search month..."
                  options={filter.options || DEFAULT_MONTH_OPTIONS}
                  value={values[key] ?? ''}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onChange?.(key, val);
                  }}
                />
              </div>
            );
          }

          if (type === 'select') {
            const key = filter.key;
            return (
              <div key={key || index} className="w-full sm:w-44 min-w-[150px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <SearchableSelect
                  id={`filter-${key}`}
                  size="sm"
                  placeholder={filter.placeholder || filter.label || 'Select...'}
                  searchPlaceholder={`Search ${filter.label || 'options'}...`}
                  options={filter.options || []}
                  value={values[key] ?? ''}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onChange?.(key, val);
                  }}
                />
              </div>
            );
          }

          if (type === 'checkbox' || type === 'boolean') {
            const key = filter.key;
            return (
              <div key={key || index} className="flex items-center gap-2 h-9 pt-2 sm:pt-0">
                <Checkbox
                  id={`filter-${key}`}
                  label={filter.label || key}
                  checked={Boolean(values[key])}
                  onChange={(e) => onChange?.(key, e.target.checked)}
                />
              </div>
            );
          }

          return null;
        })}

        {/* Reset Filters Action Button (Live filtering applies automatically) */}
        {hasActiveFilters && onReset && (
          <div className="flex items-center gap-2 pt-1 sm:pt-0 ml-auto sm:ml-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isLoading}
              onClick={onReset}
              icon={<RotateCcw size={14} />}
              className="text-xs text-text-muted hover:text-heading"
            >
              Reset Filters
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}
