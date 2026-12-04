/**
 * src/components/reports/ReportExportButton.jsx
 * Reusable Native Excel (.xlsx) & CSV export button for report data.
 * Exports formatted full report datasets using SheetJS (xlsx) for direct Excel compatibility.
 */

import { useState } from 'react';
import XLSX from 'xlsx-js-style';
import { FileSpreadsheet, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal, Input, SearchableSelect } from '../ui';
import { formatDate, formatDateTime } from '../../utils/dateUtils';
import {
  SHOW_FRONTEND_CALC_FIELDS,
  isFrontendOnlyField,
} from '../../pages/reports/reportDebugMeta';
import { SHOW_EXPORT_OPTIONS_MODAL } from '../../pages/reports/reportFlags';
import ReportFilterBar from './ReportFilterBar';

const SKIP_EXTRA_KEYS = new Set([
  'id', 'moduleId', 'referenceId', 'assignedToUserId', 'clientId', 'vendorId', 'productId',
  'projectId', 'dealId', 'inquiryId', 'quotationId', 'orderId', 'userId', 'companyId',
  'initiatedBy', 'pendingWithUserId', 'pendingWithRoleId', 'approverUserId', 'approverRoleId',
  'actionedBy', 'actionedOnBehalfOf', 'actionUrl', 'actionLink', 'bankAccountsWithProof',
  'kycComplete', 'addressCount', '__actions', 'actions', '_sourceParams',
]);

const ADDRESS_FRAGMENT_KEYS = new Set([
  'state', 'deliveryState', 'pincode', 'pinCode', 'zipCode', 'postalCode',
  'country', 'countryName', 'address', 'address1', 'address2', 'addressLine1', 'addressLine2',
]);

function formatExtraFieldLabel(key) {
  if (key === 'isActive') return 'Active';
  return String(key)
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}

function inferExtraColumnDef(key, exportRows) {
  const sample = exportRows.find(
    (r) => r && r[key] !== null && r[key] !== undefined && r[key] !== ''
  )?.[key];

  const label = formatExtraFieldLabel(key);
  const k = key.toLowerCase();

  if (typeof sample === 'boolean') {
    return {
      key,
      label,
      format: 'text',
      formatValue: (v) => (v === true ? 'Yes' : v === false ? 'No' : ''),
    };
  }
  if (typeof sample === 'number') {
    if (k.includes('percent')) return { key, label, format: 'percent' };
    if (
      k.includes('value') ||
      k.includes('amount') ||
      k.includes('cost') ||
      k.includes('price') ||
      k.includes('revenue') ||
      k.includes('rate')
    ) {
      return { key, label, format: 'currency' };
    }
    return { key, label, format: 'number' };
  }
  if (typeof sample === 'string' && (k.includes('date') || k.endsWith('on'))) {
    return { key, label, format: 'date' };
  }
  if (Array.isArray(sample)) {
    return {
      key,
      label,
      format: 'text',
    };
  }
  return { key, label, format: 'text' };
}

function expandExportColumns(baseColumns, exportRows, reportSlug = '') {
  const seen = new Set(baseColumns.map((col) => col.key));
  const hasAddressOrCity = seen.has('city') || seen.has('address') || seen.has('deliveryCity');
  const extraCols = [];

  exportRows.forEach((row) => {
    if (!row || typeof row !== 'object') return;
    Object.keys(row).forEach((key) => {
      const isRawIdKey = /^.+Id$/.test(key) || key.startsWith('_');
      const isHiddenCalc = !SHOW_FRONTEND_CALC_FIELDS && isFrontendOnlyField(reportSlug, key);
      const isDuplicateAddress = hasAddressOrCity && ADDRESS_FRAGMENT_KEYS.has(key);
      if (
        seen.has(key) ||
        SKIP_EXTRA_KEYS.has(key) ||
        isRawIdKey ||
        isHiddenCalc ||
        isDuplicateAddress ||
        typeof row[key] === 'function'
      ) {
        return;
      }
      seen.add(key);
      extraCols.push(inferExtraColumnDef(key, exportRows));
    });
  });

  return [...baseColumns, ...extraCols];
}

/**
 * Formats an array (or JSON-encoded array string) into clean comma-separated text.
 */
function formatArrayAsText(arr) {
  return arr
    .map((item) => {
      if (item === null || item === undefined) return '';
      if (typeof item !== 'object') return String(item);
      return (
        item.standardCode ||
        item.standardName ||
        item.productName ||
        item.name ||
        item.code ||
        item.label ||
        item.title ||
        JSON.stringify(item)
      );
    })
    .filter(Boolean)
    .join(', ');
}

function tryParseJsonArray(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Formats cell values cleanly for Excel sheets.
 */
function formatCellForExcel(column, row) {
  const rawValue = row[column.key];
  const value = typeof column.formatValue === 'function' ? column.formatValue(rawValue, row) : rawValue;

  if (value === null || value === undefined || value === '') {
    return '';
  }

  switch (column.format) {
    case 'currency': {
      if (typeof value === 'number') return value;
      const parsed = parseFloat(String(value).replace(/[₹$,]/g, '').trim());
      return isNaN(parsed) ? String(value) : parsed;
    }

    case 'number': {
      if (typeof value === 'number') return value;
      const parsed = parseFloat(String(value).replace(/,/g, '').trim());
      return isNaN(parsed) ? String(value) : parsed;
    }

    case 'percent': {
      if (typeof value === 'number') return value;
      const parsed = parseFloat(String(value).replace(/%/g, '').trim());
      return isNaN(parsed) ? String(value) : `${parsed}%`;
    }

    case 'date':
      return formatDate(value);

    case 'datetime':
      return formatDateTime(value);

    default: {
      if (Array.isArray(value)) {
        return formatArrayAsText(value);
      }
      const parsedArray = tryParseJsonArray(value);
      if (parsedArray) {
        return formatArrayAsText(parsedArray);
      }
      if (typeof value === 'object') {
        return value.name || value.label || value.title || value.code || JSON.stringify(value);
      }
      return String(value);
    }
  }
}

export default function ReportExportButton({
  data = [],
  columns = [],
  filename = 'report',
  reportSlug = '',
  reportTitle = '',
  filters = [],
  filterValues = {},
  enableOptionsModal = SHOW_EXPORT_OPTIONS_MODAL,
  disabled = false,
  className = '',
  onExportAll = null,
  includeExtraFields = true,
  format = 'xlsx', // 'xlsx' | 'csv'
  children,
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalFilters, setModalFilters] = useState({});
  const [exportScope, setExportScope] = useState('all');
  const [customFilename, setCustomFilename] = useState(filename);

  const openOptionsModal = () => {
    setModalFilters({ ...(filterValues || {}) });
    setExportScope('all');
    setCustomFilename(filename);
    setIsModalOpen(true);
  };

  const runExport = async (overrideFilters = null, scope = 'all', targetFilename = filename) => {
    let exportRows = data;

    // If a full-fetch callback is provided, retrieve all matching records
    if (typeof onExportAll === 'function' && (scope === 'all' || overrideFilters !== null)) {
      try {
        setIsExporting(true);
        const fullData = await onExportAll(overrideFilters ?? filterValues, scope);
        if (!Array.isArray(fullData)) throw new Error('The full report export did not return a dataset.');
        exportRows = fullData;
      } catch (err) {
        console.error('Failed to fetch full report for export:', err);
        toast.error(err?.message || 'Could not fetch the complete dataset. No file was exported.');
        return false;
      } finally {
        setIsExporting(false);
      }
    }

    if (!exportRows || exportRows.length === 0 || !columns || columns.length === 0) {
      toast.error('No records available to export.');
      return false;
    }

    const cleanFilename =
      String(targetFilename || filename)
        .trim()
        .replace(/\.(xlsx|csv|xls)$/i, '') || 'report';

    try {
      const exportableBaseColumns = columns.filter(
        (col) =>
          col &&
          col.format !== 'link' &&
          col.key !== 'actionUrl' &&
          col.key !== 'actionLink' &&
          col.key !== '__actions' &&
          col.key !== 'actions'
      );
      const resolvedColumns = includeExtraFields
        ? expandExportColumns(exportableBaseColumns, exportRows, reportSlug)
        : exportableBaseColumns;

      // Build headers & data matrix
      const headers = resolvedColumns.map((col) => String(col.label || col.key));
      const rowsMatrix = exportRows.map((row) =>
        resolvedColumns.map((col) => formatCellForExcel(col, row))
      );

      // Create Worksheet with optional Report Name header row
      const hasTitle = Boolean(reportTitle && String(reportTitle).trim());
      const wsData = hasTitle
        ? [[String(reportTitle).trim()], [], headers, ...rowsMatrix]
        : [headers, ...rowsMatrix];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      if (hasTitle && headers.length > 1) {
        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
      }

      // Bold the report title and column header cells
      const headerRowIdx = hasTitle ? 2 : 0;
      if (hasTitle && ws.A1) {
        ws.A1.s = { font: { bold: true, sz: 14 } };
      }
      for (let c = 0; c < headers.length; c += 1) {
        const cellRef = XLSX.utils.encode_cell({ r: headerRowIdx, c });
        if (ws[cellRef]) {
          ws[cellRef].s = { font: { bold: true } };
        }
      }

      // Auto-fit column widths
      const colWidths = resolvedColumns.map((col, cIdx) => {
        let maxLen = String(col.label || col.key).length;
        for (let rIdx = 0; rIdx < Math.min(exportRows.length, 50); rIdx++) {
          const val = rowsMatrix[rIdx]?.[cIdx];
          const len = val !== null && val !== undefined ? String(val).length : 0;
          if (len > maxLen) maxLen = len;
        }
        return { wch: Math.min(Math.max(maxLen + 3, 12), 40) };
      });
      ws['!cols'] = colWidths;

      // Create Workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Report Data');

      if (format === 'csv') {
        XLSX.writeFile(wb, `${cleanFilename}.csv`, { bookType: 'csv' });
      } else {
        XLSX.writeFile(wb, `${cleanFilename}.xlsx`, { bookType: 'xlsx' });
      }

      const displayReportName = (reportTitle && String(reportTitle).trim()) || cleanFilename;
      toast.success(`${displayReportName} exported to ${format === 'csv' ? 'CSV' : 'Excel'}`);
      return true;
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to export Excel file.');
      return false;
    }
  };

  const handleButtonClick = () => {
    if (enableOptionsModal) {
      openOptionsModal();
    } else {
      runExport();
    }
  };

  const handleModalDownload = async () => {
    const ok = await runExport(modalFilters, exportScope, customFilename);
    if (ok) setIsModalOpen(false);
  };

  const isButtonDisabled = enableOptionsModal
    ? isExporting || !columns || columns.length === 0
    : disabled || isExporting || !data || data.length === 0;

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={isButtonDisabled}
        loading={isExporting}
        onClick={handleButtonClick}
        icon={isExporting ? undefined : <FileSpreadsheet size={15} className="text-emerald-600" />}
        className={className}
      >
        {isExporting ? 'Exporting...' : children || 'Export Excel'}
      </Button>

      {enableOptionsModal && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => !isExporting && setIsModalOpen(false)}
          title="Export Excel"
          subtitle={reportTitle ? `${reportTitle} — choose filters and export scope (all columns included).` : 'Choose filters and export scope.'}
          size="lg"
        >
          <div className="space-y-4 py-1">
            {filters && filters.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-heading">Filters for Export</p>
                <ReportFilterBar
                  filters={filters}
                  values={modalFilters}
                  onChange={(k, v) => setModalFilters((prev) => ({ ...prev, [k]: v }))}
                  onMultiChange={(updates) => setModalFilters((prev) => ({ ...prev, ...updates }))}
                  onClearKeys={(keys) =>
                    setModalFilters((prev) => {
                      const next = { ...prev };
                      keys.forEach((k) => delete next[k]);
                      return next;
                    })
                  }
                  onReset={() => setModalFilters({})}
                  isLoading={isExporting}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="export-scope" className="block text-2xs font-semibold text-text-muted mb-1">
                  Rows to Export
                </label>
                <SearchableSelect
                  id="export-scope"
                  size="sm"
                  options={[
                    { value: 'all', label: 'All matching records' },
                    { value: 'current', label: 'Current page only' },
                  ]}
                  value={exportScope}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e;
                    setExportScope(val || 'all');
                  }}
                />
              </div>
              <div>
                <label htmlFor="export-filename" className="block text-2xs font-semibold text-text-muted mb-1">
                  File Name
                </label>
                <Input
                  id="export-filename"
                  size="sm"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="report"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isExporting}
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={isExporting}
                icon={isExporting ? undefined : <Download size={14} />}
                onClick={handleModalDownload}
              >
                {isExporting ? 'Downloading...' : 'Download Excel'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
