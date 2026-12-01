/**
 * DashboardFilterBar.jsx — Period filter for the Dashboard.
 *
 * One "Period" dropdown: quick ranges, financial years (from Financial Year Setup) and a custom range.
 * Always emits { datePreset, fromDate, toDate } — the dates are the single source of truth.
 */

import { useState, useEffect, useMemo } from 'react';
import { Select, Button, DatePicker } from '../../../components/ui';
import { IconRefresh, IconClock, IconCalendar } from '../../../constants/icons';
import { financialYearService } from '../../../services';
import { formatDate } from '../../../utils/dateUtils';
import {
  QUICK_PRESETS,
  CUSTOM_PRESET,
  DEFAULT_PRESET,
  FY_PRESET_PREFIX,
  getDatesFromPreset,
  toLocalISO,
} from '../utils/dashboardFormatters';

export default function DashboardFilterBar({
  filters,
  onChange,
  onRefresh,
  isRefreshing = false,
  lastUpdated,
  className = '',
}) {
  const [financialYears, setFinancialYears] = useState([]);

  useEffect(() => {
    let isMounted = true;
    async function loadYears() {
      try {
        const res = await financialYearService.listFinancialYears();
        const items = Array.isArray(res) ? res : res?.items || [];
        if (isMounted) setFinancialYears(items);
      } catch (err) {
        console.warn('Failed to fetch financial years for dashboard:', err);
      }
    }
    loadYears();
    return () => {
      isMounted = false;
    };
  }, []);

  const periodOptions = useMemo(
    () => [
      ...QUICK_PRESETS,
      ...financialYears
        .filter((fy) => fy.startDate && fy.endDate)
        .map((fy) => ({
          value: `${FY_PRESET_PREFIX}${fy.id ?? fy.financialYearId}`,
          label: `Financial Year ${fy.fyCode || fy.code || fy.id}${fy.isCurrent ? ' (current)' : ''}`,
        })),
      CUSTOM_PRESET,
    ],
    [financialYears]
  );

  const preset = filters.datePreset || DEFAULT_PRESET;
  const isCustom = preset === CUSTOM_PRESET.value;
  const today = toLocalISO(new Date());

  function handlePresetChange(e) {
    const next = e.target.value;
    if (next === CUSTOM_PRESET.value) {
      // Keep the dates currently shown so the user can adjust them
      onChange({ ...filters, datePreset: next });
      return;
    }
    const { fromDate, toDate } = getDatesFromPreset(next, financialYears);
    onChange({ ...filters, datePreset: next, fromDate, toDate });
  }

  function handleCustomDate(field, e) {
    const val = e?.target?.value !== undefined ? e.target.value : e;
    onChange({ ...filters, datePreset: CUSTOM_PRESET.value, [field]: val || undefined });
  }

  function handleReset() {
    const { fromDate, toDate } = getDatesFromPreset(DEFAULT_PRESET);
    onChange({ ...filters, datePreset: DEFAULT_PRESET, fromDate, toDate });
  }

  const isDefault = preset === DEFAULT_PRESET;

  const rangeText =
    filters.fromDate || filters.toDate
      ? `${filters.fromDate ? formatDate(filters.fromDate) : 'Start'} – ${
          filters.toDate ? formatDate(filters.toDate) : 'Today'
        }`
      : 'All dates';

  return (
    <div
      className={`bg-surface/80 backdrop-blur-xs border border-border/70 rounded-2xl p-3 sm:p-3.5 space-y-2.5 shadow-2xs ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Period controls */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-[280px]">
          <span className="text-xs font-semibold text-text-muted uppercase tracking-wide">Period:</span>

          <div className="w-52 shrink-0">
            <Select
              value={preset}
              onChange={handlePresetChange}
              options={periodOptions}
              className="w-full text-xs"
              aria-label="Choose the period to show"
            />
          </div>

          {isCustom && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <DatePicker
                  value={filters.fromDate || ''}
                  onChange={(e) => handleCustomDate('fromDate', e)}
                  max={filters.toDate || today}
                  placeholder="From date"
                />
              </div>
              <span className="text-xs text-text-muted">to</span>
              <div className="w-40">
                <DatePicker
                  value={filters.toDate || ''}
                  onChange={(e) => handleCustomDate('toDate', e)}
                  min={filters.fromDate || undefined}
                  max={today}
                  placeholder="To date"
                />
              </div>
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 text-xs text-text-muted font-mono">
            <IconCalendar size={13} className="text-text-muted/70" aria-hidden="true" />
            <span>{rangeText}</span>
          </span>

          {!isDefault && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {/* Right: Refresh & last updated */}
        <div className="flex items-center gap-3 shrink-0 ml-auto">
          {lastUpdated && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-text-muted font-mono">
              <IconClock size={12} className="text-text-muted/70" />
              <span>Last updated {lastUpdated}</span>
            </span>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="gap-1.5 text-xs font-medium cursor-pointer"
            title="Reload the latest numbers"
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

      <p className="text-[11px] text-text-muted">
        Cards marked <strong className="font-semibold text-heading">Current status</strong> show today&apos;s
        numbers and do not change with the period.
      </p>
    </div>
  );
}
