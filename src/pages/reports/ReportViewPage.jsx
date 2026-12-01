/**
 * src/pages/reports/ReportViewPage.jsx
 * Universal Report View Engine.
 * Dynamically renders filter bars, summary KPI cards, data tables, charts, and CSV/Excel export.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

import { PageHeader, Button, Card } from '../../components/ui';
import { IconChartBar } from '../../constants/icons';
import {
  ReportFilterBar,
  ReportSummaryCards,
  ReportTable,
  ReportExportButton,
  ReportChartSection,
} from '../../components/reports';
import { REPORT_CONFIGS } from './reportConfigs';
import { MERGED_REPORT_CONFIGS } from './mergedReportConfigs';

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

export default function ReportViewPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const slug = pathname.split('/').filter(Boolean).pop() || '';
  const config = MERGED_REPORT_CONFIGS[slug] || REPORT_CONFIGS[slug];

  const reportTitle =
    config?.title ||
    slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const [filterValues, setFilterValues] = useState({});
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize] = useState(20);
  const [rawResponse, setRawResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch report data from the backend API
  const loadReport = useCallback(
    async (appliedFilters = {}, page = 1) => {
      if (!config?.fetchFn) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const queryParams = {
          ...appliedFilters,
          PageNumber: page,
          PageSize: pageSize,
        };

        // Clean out empty string values
        Object.keys(queryParams).forEach((k) => {
          if (queryParams[k] === '' || queryParams[k] === null || queryParams[k] === undefined) {
            delete queryParams[k];
          }
        });

        const res = await config.fetchFn(queryParams);
        setRawResponse(res);
      } catch (err) {
        console.error(`Error loading report ${slug}:`, err);
        setError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [config, pageSize, slug]
  );

  // Reset state on report route change
  useEffect(() => {
    setFilterValues({});
    setPageNumber(1);
    setRawResponse(null);
  }, [slug]);

  // Live filtering: automatically triggers whenever filterValues or pageNumber change (debounced for smooth typing)
  useEffect(() => {
    if (config?.clientSidePagination && pageNumber > 1) return undefined;
    const timer = setTimeout(() => {
      loadReport(filterValues, pageNumber);
    }, 300);

    return () => clearTimeout(timer);
  }, [config, filterValues, pageNumber, loadReport]);

  const handleFilterChange = (key, value) => {
    setPageNumber(1);
    setFilterValues((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleResetFilters = () => {
    setPageNumber(1);
    setFilterValues({});
  };

  const handlePageChange = (newPage) => {
    setPageNumber(newPage);
  };

  // Safely extract allRows, paginated tableData, totalCount, and KPI summaries
  const { allRows, tableData, totalCount, summaryData } = useMemo(() => {
    if (!rawResponse) return { allRows: [], tableData: [], totalCount: 0, summaryData: null };

    let fullRows = [];
    let items = [];
    let total = 0;
    let summary = null;

    if (Array.isArray(rawResponse)) {
      fullRows = rawResponse;
      total = rawResponse.length;
      items = config?.clientSidePagination
        ? rawResponse.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
        : rawResponse;
    } else if (rawResponse.items) {
      if (Array.isArray(rawResponse.items)) {
        fullRows = rawResponse.items;
        items = rawResponse.items;
        total = rawResponse.totalCount ?? rawResponse.items.length;
      } else if (rawResponse.items.items && Array.isArray(rawResponse.items.items)) {
        fullRows = rawResponse.items.items;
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

    return { allRows: fullRows, tableData: items, totalCount: total, summaryData: summary };
  }, [rawResponse, config, pageNumber, pageSize]);

  // Determine active columns (from config or derived)
  const columns = useMemo(() => {
    if (config?.columns && config.columns.length > 0) return config.columns;
    return deriveColumnsFromData(tableData);
  }, [config, tableData]);

  // Columns to export to Excel (includes all fields even if some are hidden from the table view)
  const exportColumns = useMemo(() => {
    return config?.exportColumns || columns;
  }, [config, columns]);

  // Chart config & data extraction (supports merged config.chart and legacy config.hasChart)
  const { chartSpec, chartData } = useMemo(() => {
    if (!Array.isArray(allRows) || allRows.length === 0) {
      return { chartSpec: null, chartData: null };
    }

    if (config?.chart && typeof config.chart.buildData === 'function') {
      return {
        chartSpec: config.chart,
        chartData: config.chart.buildData(allRows),
      };
    }

    if (!config?.hasChart) {
      return { chartSpec: null, chartData: null };
    }

    const mapped = allRows.map((row) => {
      const name =
        (config.chartNameKey && row[config.chartNameKey]) ||
        row.userName ||
        row.sourceName ||
        row.stage ||
        row.source ||
        row.salespersonName ||
        row.name ||
        'Item';

      const val =
        (config.chartValueKey && row[config.chartValueKey] !== undefined ? row[config.chartValueKey] : null) ??
        row.orderValue ??
        row.value ??
        row.totalValue ??
        row.totalSalesValue ??
        row.count ??
        0;

      const count = Number(row.count ?? row.inquiries ?? row.inquiriesCount ?? row.orders ?? 0);

      return {
        name,
        value: Number(val) || 0,
        count,
      };
    });

    return {
      chartSpec: {
        type: 'bar',
        title: config?.chartTitle || 'Visual Metric Breakdown',
        valueFormat: 'currency',
      },
      chartData: mapped,
    };
  }, [config, allRows]);

  // Fetch full dataset for export (all pages)
  const handleExportAll = useCallback(async () => {
    if (!config?.fetchFn) return tableData;

    // If current tableData already contains all records, no extra request needed
    if (totalCount <= tableData.length && tableData.length > 0) {
      return tableData;
    }

    const queryParams = {
      ...filterValues,
      PageNumber: 1,
      PageSize: Math.max(totalCount || 500, 100),
    };

    Object.keys(queryParams).forEach((k) => {
      if (queryParams[k] === '' || queryParams[k] === null || queryParams[k] === undefined) {
        delete queryParams[k];
      }
    });

    const res = await config.fetchFn(queryParams);
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.items)) return res.items;
    if (Array.isArray(res?.items?.items)) return res.items.items;
    return tableData;
  }, [config, filterValues, tableData, totalCount]);

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Page Header */}
      <PageHeader
        title={reportTitle}
        subtitle={config?.subtitle || 'Detailed analytical reporting breakdown.'}
        icon={<IconChartBar size={24} className="text-primary" />}
      />

      {/* Action Bar: Back to Reports (left) aligned with Export Excel (right) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate('/reports')}
          icon={<ArrowLeft size={16} />}
        >
          Back to Reports
        </Button>
        <ReportExportButton
          data={tableData}
          columns={exportColumns}
          filename={`${slug}-report`}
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
          onReset={handleResetFilters}
          isLoading={isLoading}
        />
      )}

      {/* KPI Metric Summary Cards */}
      {!config?.hideSummaryCards && summaryData && summaryData.length > 0 && (
        <ReportSummaryCards summary={summaryData} isLoading={isLoading} />
      )}

      {/* Visual Chart View */}
      {chartSpec && chartData && !isLoading && (
        <ReportChartSection chart={chartSpec} data={chartData} />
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
              {error?.message || 'Unable to retrieve report records from the server.'}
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
          columns={columns}
          allColumns={exportColumns}
          data={tableData}
          totalCount={totalCount}
          pageNumber={pageNumber}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          isLoading={isLoading}
          reportTitle={reportTitle}
          emptyMessage={`No records found in ${reportTitle} for the selected filter criteria.`}
        />
      )}
    </div>
  );
}
