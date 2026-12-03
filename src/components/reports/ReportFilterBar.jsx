/**
 * src/components/reports/ReportFilterBar.jsx
 * Reusable dynamic filter bar component for Reports.
 * Renders filter controls dynamically based on the configuration array.
 */

import { useMemo, useState, useEffect, useRef } from 'react';
import { Search, RotateCcw, X } from 'lucide-react';
import {
  Card,
  Button,
  Input,
  SearchableSelect,
  DatePicker,
} from '../ui';
import { formatDate } from '../../utils/dateUtils';
import { useReportMasters } from './useReportMasters';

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

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPeriodPresets() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  const today = toIsoDate(now);

  // This Week (Monday to Sunday)
  const day = now.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const weekStart = new Date(y, m, now.getDate() + diffToMon);
  const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);

  // This Month
  const monthStart = new Date(y, m, 1);
  const monthEnd = new Date(y, m + 1, 0);

  // This Quarter
  const qStartMonth = Math.floor(m / 3) * 3;
  const qStart = new Date(y, qStartMonth, 1);
  const qEnd = new Date(y, qStartMonth + 3, 0);

  // Indian Financial Year (Apr 1 - Mar 31)
  const fyStartYear = m >= 3 ? y : y - 1;
  const thisFyStart = `${fyStartYear}-04-01`;
  const thisFyEnd = `${fyStartYear + 1}-03-31`;
  const lastFyStart = `${fyStartYear - 1}-04-01`;
  const lastFyEnd = `${fyStartYear}-03-31`;

  return [
    { label: 'Today', from: today, to: today },
    { label: 'This Week', from: toIsoDate(weekStart), to: toIsoDate(weekEnd) },
    { label: 'This Month', from: toIsoDate(monthStart), to: toIsoDate(monthEnd) },
    { label: 'This Quarter', from: toIsoDate(qStart), to: toIsoDate(qEnd) },
    { label: 'This FY', from: thisFyStart, to: thisFyEnd },
    { label: 'Last FY', from: lastFyStart, to: lastFyEnd },
  ];
}

function DebouncedNumberInput({ id, min, max, placeholder, value, onCommit }) {
  const [draft, setDraft] = useState(value ?? '');
  const timerRef = useRef(null);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setDraft(value ?? '');
    }
  }, [value]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const handleChange = (e) => {
    const next = e.target.value;
    setDraft(next);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      prevValueRef.current = next;
      onCommit?.(next);
    }, 400);
  };

  const handleBlur = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (String(draft) !== String(value ?? '')) {
      prevValueRef.current = draft;
      onCommit?.(draft);
    }
  };

  return (
    <Input
      id={id}
      type="number"
      size="sm"
      min={min}
      max={max}
      placeholder={placeholder}
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
    />
  );
}

export default function ReportFilterBar({
  filters = [],
  values = {},
  onChange,
  onMultiChange,
  onClearKeys,
  onApply,
  onReset,
  isLoading = false,
  className = '',
}) {
  const requestedSources = useMemo(() => {
    const sources = [];
    filters.forEach((f) => {
      if (f.type === 'financialYear' && !(f.options && f.options.length)) {
        sources.push('financialYears');
      } else if (f.type === 'master' && f.source) {
        sources.push(f.source);
      }
    });
    return sources;
  }, [filters]);

  const { optionsBySource, loadingSources } = useReportMasters(requestedSources);
  const fyOptions = useMemo(
    () => optionsBySource.financialYears || [{ value: '', label: 'All Financial Years' }],
    [optionsBySource.financialYears]
  );
  const isLoadingYears = Boolean(loadingSources.financialYears);

  const activeChips = useMemo(() => {
    const chips = [];
    const seenKeys = new Set();

    filters.forEach((filter) => {
      if (filter.type === 'daterange') {
        const fromKey = filter.fromKey || 'FromDate';
        const toKey = filter.toKey || 'ToDate';
        seenKeys.add(fromKey);
        seenKeys.add(toKey);
        const fromVal = values[fromKey];
        const toVal = values[toKey];
        if (fromVal || toVal) {
          const fromLabel = fromVal ? formatDate(fromVal) : '…';
          const toLabel = toVal ? formatDate(toVal) : '…';
          chips.push({
            id: `${fromKey}-${toKey}`,
            keys: [fromKey, toKey],
            label: `${filter.label || 'Period'}: ${fromLabel} → ${toLabel}`,
          });
        }
        return;
      }

      const key = filter.key;
      if (!key) return;
      seenKeys.add(key);
      const rawVal = values[key];
      if (rawVal === '' || rawVal === null || rawVal === undefined || rawVal === false) return;

      if (filter.type === 'segmented' && filter.defaultValue !== undefined && String(rawVal) === String(filter.defaultValue)) {
        return;
      }

      const title = filter.label || key;
      if (filter.type === 'checkbox' || filter.type === 'boolean') {
        const isTrue = rawVal === true || String(rawVal) === 'true';
        chips.push({ id: key, keys: [key], label: `${title}: ${isTrue ? 'Yes' : 'No'}` });
        return;
      }

      let displayVal = String(rawVal);
      if (filter.type === 'master' && filter.source) {
        const opts = filter.options?.length ? filter.options : (optionsBySource[filter.source] || []);
        const found = opts.find((o) => String(o.value) === String(rawVal));
        if (found) displayVal = found.label;
      } else if (filter.type === 'financialYear') {
        const opts = filter.options?.length ? filter.options : fyOptions;
        const found = opts.find((o) => String(o.value) === String(rawVal));
        if (found) displayVal = found.label;
      } else if (filter.type === 'month') {
        const opts = filter.options || DEFAULT_MONTH_OPTIONS;
        const found = opts.find((o) => String(o.value) === String(rawVal));
        if (found) displayVal = found.label;
      } else if (filter.type === 'select' || filter.type === 'segmented') {
        const opts = filter.options || [];
        const found = opts.find((o) => String(o.value) === String(rawVal));
        if (found) displayVal = found.label;
      }

      chips.push({ id: key, keys: [key], label: `${title}: ${displayVal}` });
    });

    // Also show any extra filter (e.g. summary-card filter not in filter bar)
    Object.entries(values || {}).forEach(([key, rawVal]) => {
      if (seenKeys.has(key)) return;
      if (rawVal === '' || rawVal === null || rawVal === undefined || rawVal === false) return;
      const prettyKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim();
      chips.push({ id: key, keys: [key], label: `${prettyKey}: ${String(rawVal)}` });
    });

    return chips;
  }, [filters, values, optionsBySource, fyOptions]);

  const hasActiveFilters = activeChips.length > 0;

  const dateRangeFilter = useMemo(
    () => filters.find((f) => f.type === 'daterange'),
    [filters]
  );

  const periodPresets = useMemo(() => getPeriodPresets(), []);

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
            const currentVal =
              values[key] === true
                ? 'true'
                : values[key] === false
                  ? ''
                  : (values[key] ?? '');
            return (
              <div key={key || index} className="w-full sm:w-40 min-w-[140px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <SearchableSelect
                  id={`filter-${key}`}
                  size="sm"
                  placeholder={`All (${filter.label || key})`}
                  searchPlaceholder={`Search ${filter.label || 'options'}...`}
                  options={[
                    { value: '', label: 'All' },
                    { value: 'true', label: 'Yes' },
                    { value: 'false', label: 'No' },
                  ]}
                  value={currentVal}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onChange?.(key, val);
                  }}
                />
              </div>
            );
          }

          if (type === 'number') {
            const key = filter.key;
            return (
              <div key={key || index} className="w-full sm:w-36 min-w-[130px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <DebouncedNumberInput
                  id={`filter-${key}`}
                  min={filter.min}
                  max={filter.max}
                  placeholder={filter.placeholder || filter.label || 'Enter number'}
                  value={values[key] ?? ''}
                  onCommit={(val) => onChange?.(key, val)}
                />
              </div>
            );
          }

          if (type === 'master') {
            const key = filter.key;
            const opts = filter.options?.length
              ? filter.options
              : (optionsBySource[filter.source] || []);
            const isLoadingSource = Boolean(loadingSources[filter.source]);
            return (
              <div key={key || index} className="w-full sm:w-48 min-w-[160px]">
                {filter.label && (
                  <label htmlFor={`filter-${key}`} className="block text-2xs font-semibold text-text-muted mb-1">
                    {filter.label}
                  </label>
                )}
                <SearchableSelect
                  id={`filter-${key}`}
                  size="sm"
                  placeholder={filter.placeholder || filter.label || 'All...'}
                  searchPlaceholder={`Search ${filter.label || 'options'}...`}
                  options={opts}
                  disabled={isLoadingSource}
                  value={values[key] ?? ''}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onChange?.(key, val);
                  }}
                />
              </div>
            );
          }

          if (type === 'segmented') {
            const key = filter.key;
            const currentVal = values[key] ?? filter.defaultValue ?? '';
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
                  value={currentVal}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    onChange?.(key, val);
                  }}
                />
              </div>
            );
          }

          return null;
        })}

        {/* Clear all Action Button (Live filtering applies automatically) */}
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
              Clear all
            </Button>
          </div>
        )}
      </form>

      {dateRangeFilter && (() => {
        const fromKey = dateRangeFilter.fromKey || 'FromDate';
        const toKey = dateRangeFilter.toKey || 'ToDate';
        return (
          <div className="mt-2.5 pt-2.5 border-t border-border/60 flex flex-wrap items-center gap-1.5">
            <span className="text-2xs font-semibold text-text-muted mr-1">Quick Period:</span>
            {periodPresets.map((preset) => {
              const isSelected = values[fromKey] === preset.from && values[toKey] === preset.to;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    if (onMultiChange) {
                      onMultiChange({ [fromKey]: preset.from, [toKey]: preset.to });
                    } else {
                      onChange?.(fromKey, preset.from);
                      onChange?.(toKey, preset.to);
                    }
                  }}
                  className={`rounded-md px-2 py-1 text-2xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-white shadow-2xs'
                      : 'bg-surface text-text-muted hover:text-heading hover:bg-surface/80 border border-border/60'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        );
      })()}

      {activeChips.length > 0 && (
        <div className="mt-2.5 pt-2.5 border-t border-border/60 flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-2xs font-medium text-primary"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={() => {
                  if (onClearKeys) {
                    onClearKeys(chip.keys);
                  } else {
                    chip.keys.forEach((k) => onChange?.(k, ''));
                  }
                }}
                className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}
