/**
 * src/pages/reports/ReportViewPage.jsx
 * Universal Report View Engine.
 * Dynamically renders filter bars, summary KPI cards, data tables, charts, and CSV/Excel export.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

import { PageHeader, Button, Card, Badge } from '../../components/ui';
import { IconChartBar } from '../../constants/icons';
import {
  ReportFilterBar,
  ReportSummaryCards,
  ReportTable,
  ReportExportButton,
  ReportChartSection,
} from '../../components/reports';
import { REPORT_CONFIGS } from './reportConfigs';
import { SHOW_REPORT_CHARTS } from './reportFlags';
import { useReportUrlState } from './useReportUrlState';
import {
  SHOW_REPORT_DEBUG_BADGES,
  SHOW_FRONTEND_CALC_FIELDS,
  getReportDebugMeta,
  isFrontendOnlyField,
} from './reportDebugMeta';

/**
 * Derives column definitions automatically from row data if config is not available.
 */
function deriveColumnsFromData(rows = []) {
  if (!rows || rows.length === 0) return [];
  const first = rows[0];
  return Object.keys(first).map((key) => {
    const label = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();

    const val = first[key];
    let format = 'text';
    if (typeof val === 'number') format = 'number';
    if (key.toLowerCase().includes('date')) format = 'date';
    if (key.toLowerCase().includes('status')) format = 'badge';
    if (key.toLowerCase().includes('value') || key.toLowerCase().includes('amount') || key.toLowerCase().includes('cost')) {
      format = 'currency';
    }
    if (key.toLowerCase().includes('percent') || key.toLowerCase().includes('rate')) {
      format = 'percent';
    }

    return { key, label, format };
  });
}

const BACKEND_SEARCH_SLUGS = new Set([
  'inquiry-register',
  'lost-business',
  'product-catalogue',
  'client-business',
  'client-directory',
  'vendor-compliance',
  'dormant-clients',
]);

export default function ReportViewPage() {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const cameFromDashboard = state?.from === '/dashboard';

  const slug = pathname.split('/').filter(Boolean).pop() || '';
  const config = REPORT_CONFIGS[slug];

  const reportTitle =
    config?.title ||
    slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const defaultFilters = useMemo(() => {
    const defaults = { ...(config?.defaultFilters || {}) };
    (config?.filters || []).forEach((f) => {
      if (f.type === 'segmented' && f.defaultValue !== undefined && defaults[f.key] === undefined) {
        defaults[f.key] = String(f.defaultValue);
      }
    });
    return defaults;
  }, [config]);

  const {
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
  } = useReportUrlState(defaultFilters, 20);

  const [reportState, setReportState] = useState({ slug: '', data: null });
  const rawResponse = reportState.slug === slug ? reportState.data : null;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  // Fetch report data from the backend API (ignoring stale out-of-order responses)
  const loadReport = useCallback(
    async (appliedFilters = {}, page = 1) => {
      if (!config?.fetchFn) {
        setIsLoading(false);
        return;
      }

      const reqId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const baseParams = { ...appliedFilters };

        // Clean out empty string values
        Object.keys(baseParams).forEach((k) => {
          if (baseParams[k] === '' || baseParams[k] === null || baseParams[k] === undefined) {
            delete baseParams[k];
          }
        });

        let res;
        if (pageSize === 'ALL') {
          const batchSize = 100;
          const allRows = [];
          let firstRes = null;
          let expectedTotal = null;

          for (let cur = 1; cur <= 50; cur += 1) {
            const pageRes = await config.fetchFn({
              ...baseParams,
              PageNumber: cur,
              PageSize: batchSize,
            });
            if (requestIdRef.current !== reqId) return;
            if (!firstRes) firstRes = pageRes;

            let rows = [];
            if (Array.isArray(pageRes)) {
              rows = pageRes;
              expectedTotal = pageRes.length;
            } else if (Array.isArray(pageRes?.items)) {
              rows = pageRes.items;
              expectedTotal = pageRes.totalCount ?? expectedTotal;
            } else if (Array.isArray(pageRes?.items?.items)) {
              rows = pageRes.items.items;
              expectedTotal = pageRes.items.totalCount ?? expectedTotal;
            } else if (Array.isArray(pageRes?.data)) {
              rows = pageRes.data;
              expectedTotal = pageRes.totalCount ?? expectedTotal;
            } else {
              break;
            }

            allRows.push(...rows);
            if (rows.length < batchSize || (expectedTotal !== null && allRows.length >= expectedTotal)) {
              break;
            }
          }

          if (Array.isArray(firstRes)) {
            res = allRows;
          } else if (Array.isArray(firstRes?.items)) {
            res = { ...firstRes, items: allRows, totalCount: allRows.length };
          } else if (Array.isArray(firstRes?.items?.items)) {
            res = {
              ...firstRes,
              items: { ...firstRes.items, items: allRows, totalCount: allRows.length },
            };
          } else if (Array.isArray(firstRes?.data)) {
            res = { ...firstRes, data: allRows, totalCount: allRows.length };
          } else {
            res = firstRes;
          }
        } else {
          res = await config.fetchFn({
            ...baseParams,
            PageNumber: page,
            PageSize: pageSize,
          });
        }
        if (requestIdRef.current !== reqId) return;
        setReportState({ slug, data: res });
      } catch (err) {
        if (requestIdRef.current !== reqId) return;
        console.error(`Error loading report ${slug}:`, err);
        setError(err);
      } finally {
        if (requestIdRef.current === reqId) {
          setIsLoading(false);
        }
      }
    },
    [config, pageSize, slug]
  );

  // Live filtering: automatically triggers whenever filterValues, pageNumber, or pageSize change (debounced)
  useEffect(() => {
    if (config?.clientSidePagination && pageNumber > 1) return undefined;
    const timer = setTimeout(() => {
      loadReport(filterValues, pageNumber);
    }, 300);

    return () => clearTimeout(timer);
  }, [config, filterValues, pageNumber, pageSize, loadReport]);

  const handleFilterChange = setFilter;
  const handleResetFilters = resetAllFilters;
  const handlePageChange = setPage;

  // Safely extract paginated tableData, totalCount, and KPI summaries
  const { tableData, totalCount, summaryData } = useMemo(() => {
    if (!rawResponse) return { tableData: [], totalCount: 0, summaryData: null };

    let items = [];
    let total = 0;
    let summary = null;

    if (Array.isArray(rawResponse)) {
      total = rawResponse.length;
      items = config?.clientSidePagination
        ? rawResponse.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
        : rawResponse;
    } else if (Array.isArray(rawResponse.stages)) {
      items = rawResponse.stages;
      total = rawResponse.stages.length;
      if (Array.isArray(rawResponse.summary)) summary = rawResponse.summary;
    } else if (Array.isArray(rawResponse.months) && !rawResponse.items) {
      items = rawResponse.months;
      total = rawResponse.months.length;
      if (Array.isArray(rawResponse.summary)) summary = rawResponse.summary;
    } else if (Array.isArray(rawResponse.data)) {
      items = rawResponse.data;
      total = rawResponse.totalCount ?? rawResponse.data.length;
    } else if (rawResponse.items) {
      if (Array.isArray(rawResponse.items)) {
        items = rawResponse.items;
        total = rawResponse.totalCount ?? rawResponse.items.length;
      } else if (rawResponse.items.items && Array.isArray(rawResponse.items.items)) {
        items = rawResponse.items.items;
        total = rawResponse.items.totalCount ?? rawResponse.items.items.length;
      }
      if (Array.isArray(rawResponse.summary)) {
        summary = rawResponse.summary;
      }
    } else if (Array.isArray(rawResponse.summary)) {
      summary = rawResponse.summary;
      items = [];
    }

    const searchTerm = String(filterValues?.Search || '').trim().toLowerCase();
    if (searchTerm && !BACKEND_SEARCH_SLUGS.has(slug) && items.length > 0) {
      items = items.filter((row) =>
        Object.values(row || {}).some(
          (val) => val !== null && val !== undefined && String(val).toLowerCase().includes(searchTerm)
        )
      );
      total = items.length;
    }

    return { tableData: items, totalCount: total, summaryData: summary };
  }, [rawResponse, config, pageNumber, pageSize, filterValues?.Search, slug]);

  // Determine active columns (from config or derived)
  const columns = useMemo(() => {
    const baseCols =
      config?.columns && config.columns.length > 0
        ? config.columns
        : deriveColumnsFromData(tableData);
    return SHOW_FRONTEND_CALC_FIELDS
      ? baseCols
      : baseCols.filter((col) => !isFrontendOnlyField(slug, col.key));
  }, [config, tableData, slug]);

  // Columns to export to Excel (matches UI fields: table columns + any extra exportColumns)
  const exportColumns = useMemo(() => {
    const merged = [...columns];
    const seenKeys = new Set(merged.map((c) => c?.key).filter(Boolean));
    (config?.exportColumns || []).forEach((col) => {
      if (col?.key && !seenKeys.has(col.key)) {
        seenKeys.add(col.key);
        merged.push(col);
      }
    });
    return SHOW_FRONTEND_CALC_FIELDS
      ? merged
      : merged.filter((col) => !isFrontendOnlyField(slug, col.key));
  }, [config, columns, slug]);

  // Fetch full dataset for export (all pages, max 100 per request)
  const handleExportAll = useCallback(async (customFilters = null, scope = 'all') => {
    if (!config?.fetchFn) return tableData;
    if (scope === 'current') return tableData;

    const activeExportFilters = customFilters || filterValues;
    const isSameFilters =
      customFilters === null ||
      JSON.stringify(activeExportFilters) === JSON.stringify(filterValues);

    // If current tableData already contains all records for the same filters, no extra request needed
    if (isSameFilters && totalCount <= tableData.length && tableData.length > 0) {
      return tableData;
    }

    const baseParams = { ...activeExportFilters };
    Object.keys(baseParams).forEach((k) => {
      if (baseParams[k] === '' || baseParams[k] === null || baseParams[k] === undefined) {
        delete baseParams[k];
      }
    });

    const extractItems = (res) => {
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.stages)) return res.stages;
      if (Array.isArray(res?.months) && !res?.items) return res.months;
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res?.items)) return res.items;
      if (Array.isArray(res?.items?.items)) return res.items.items;
      return [];
    };

    const exportPageSize = 100;
    const allRows = [];
    let currentPage = 1;
    const maxPages = 1000;

    while (currentPage <= maxPages) {
      const res = await config.fetchFn({
        ...baseParams,
        PageNumber: currentPage,
        PageSize: exportPageSize,
      });
      const pageRows = extractItems(res);
      if (pageRows.length === 0) break;
      allRows.push(...pageRows);
      if (pageRows.length < exportPageSize) {
        break;
      }
      currentPage += 1;
    }

    const searchTerm = String(activeExportFilters?.Search || '').trim().toLowerCase();
    if (searchTerm && !BACKEND_SEARCH_SLUGS.has(slug) && allRows.length > 0) {
      return allRows.filter((row) =>
        Object.values(row || {}).some(
          (val) => val !== null && val !== undefined && String(val).toLowerCase().includes(searchTerm)
        )
      );
    }

    return allRows;
  }, [config, filterValues, tableData, totalCount, slug]);

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title={reportTitle}
        subtitle={config?.subtitle || 'Detailed analytical reporting breakdown.'}
        icon={<IconChartBar size={24} className="text-primary" />}
      />

      {SHOW_REPORT_DEBUG_BADGES && (() => {
        const meta = getReportDebugMeta(slug);
        if (!meta) return null;
        const isMerged = meta.mode.startsWith('Merged');
        return (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border bg-surface/60 px-3 py-2 text-xs">
            <span className="font-semibold text-text-muted">QA Source:</span>
            <Badge variant={isMerged ? 'info' : 'active'} size="sm">
              {meta.mode}
            </Badge>
            {meta.sources.map((src) => (
              <span
                key={src}
                className="rounded bg-card px-2 py-0.5 font-mono text-[11px] text-heading border border-border/70"
              >
                /api/reports/{src}
              </span>
            ))}
          </div>
        );
      })()}

      {/* Action Bar: Back to Reports (left) aligned with Export Excel (right) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(cameFromDashboard ? '/dashboard' : '/reports')}
          icon={<ArrowLeft size={16} />}
        >
          {cameFromDashboard ? 'Back to Dashboard' : 'Back to Reports'}
        </Button>
        <ReportExportButton
          data={tableData}
          columns={exportColumns}
          filename={`${slug}-report`}
          reportSlug={slug}
          reportTitle={reportTitle}
          filters={config?.filters || []}
          filterValues={filterValues}
          includeExtraFields={true}
          disabled={isLoading || tableData.length === 0}
          onExportAll={handleExportAll}
        />
      </div>

      {/* Date & Time Filter Bar */}
      {config?.filters && config.filters.length > 0 && (
        <ReportFilterBar
          filters={config.filters}
          values={filterValues}
          onChange={handleFilterChange}
          onMultiChange={setFilters}
          onClearKeys={clearFilterKeys}
          onReset={handleResetFilters}
          isLoading={isLoading}
        />
      )}

      {/* KPI Metric Summary Cards */}
      {!config?.hideSummaryCards && summaryData && summaryData.length > 0 && (
        <ReportSummaryCards
          summary={summaryData}
          isLoading={isLoading}
          summaryFilter={config?.summaryFilter}
          activeFilters={filterValues}
          onCardFilterToggle={handleFilterChange}
        />
      )}

      {/* Charts (only rendered when SHOW_REPORT_CHARTS is true and config defines chart) */}
      {SHOW_REPORT_CHARTS && config?.chart && rawResponse && !isLoading && (
        <ReportChartSection chart={config.chart} data={rawResponse} />
      )}

      {/* Error State with Retry Button */}
      {error && !isLoading && (
        <Card padding="lg" className="border border-danger/20 bg-danger/5 shadow-2xs">
          <div className="flex flex-col items-center justify-center py-12 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-danger/10 text-danger flex items-center justify-center mb-4">
              <AlertCircle size={28} />
            </div>
            <h3 className="text-base font-bold text-heading">Failed to Load Report Data</h3>
            <p className="text-xs text-text-muted mt-2">
              {error?.detail || error?.message || 'Unable to retrieve report records from the server.'}
            </p>
            <div className="mt-6">
              <Button
                variant="primary"
                size="sm"
                onClick={() => loadReport(filterValues, pageNumber)}
                icon={<RefreshCw size={14} />}
              >
                Retry
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Live Data Table with Sorting and Pagination */}
      {(!error || isLoading) && (
        <ReportTable
          key={slug}
          columns={columns}
          allColumns={exportColumns}
          data={tableData}
          totalCount={totalCount}
          pageNumber={pageNumber}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onPageSizeChange={setSize}
          sortConfig={sortConfig}
          onSortChange={setSort}
          summaryTotals={summaryData}
          getRowRoute={config?.getRowRoute}
          isLoading={isLoading}
          reportTitle={reportTitle}
          reportSlug={slug}
          emptyMessage={`No records found in ${reportTitle} for the selected filter criteria.`}
        />
      )}
    </div>
  );
}
