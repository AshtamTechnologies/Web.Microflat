/**
 * src/components/reports/ReportExportButton.jsx
 * Reusable Native Excel (.xlsx) & CSV export button for report data.
 * Exports formatted full report datasets using SheetJS (xlsx) for direct Excel compatibility.
 */

import { useState } from 'react';
import * as XLSX from 'xlsx';
import { FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui';
import { formatDate, formatDateTime } from '../../utils/dateUtils';
import {
  SHOW_FRONTEND_CALC_FIELDS,
  isFrontendOnlyField,
} from '../../pages/reports/reportDebugMeta';

const SKIP_EXTRA_KEYS = new Set([
  'id', 'moduleId', 'referenceId', 'assignedToUserId', 'clientId', 'vendorId', 'productId',
  'initiatedBy', 'pendingWithUserId', 'pendingWithRoleId', 'approverUserId', 'approverRoleId',
  'actionedBy', 'actionedOnBehalfOf', '__actions', 'actions', '_sourceParams',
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
      formatValue: (v) => (Array.isArray(v) ? `${v.length} item(s)` : ''),
    };
  }
  return { key, label, format: 'text' };
}

function expandExportColumns(baseColumns, exportRows, reportSlug = '') {
  const seen = new Set(baseColumns.map((col) => col.key));
  const extraCols = [];

  exportRows.forEach((row) => {
    if (!row || typeof row !== 'object') return;
    Object.keys(row).forEach((key) => {
      const isRawIdKey = /^.+Id$/.test(key);
      const isHiddenCalc = !SHOW_FRONTEND_CALC_FIELDS && isFrontendOnlyField(reportSlug, key);
      if (
        seen.has(key) ||
        SKIP_EXTRA_KEYS.has(key) ||
        isRawIdKey ||
        isHiddenCalc ||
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

    default:
      if (typeof value === 'object') {
        return JSON.stringify(value);
      }
      return String(value);
  }
}

export default function ReportExportButton({
  data = [],
  columns = [],
  filename = 'report',
  reportSlug = '',
  disabled = false,
  className = '',
  onExportAll = null,
  includeExtraFields = true,
  format = 'xlsx', // 'xlsx' | 'csv'
  children,
}) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    let exportRows = data;

    // If a full-fetch callback is provided, retrieve all records
    if (typeof onExportAll === 'function') {
      try {
        setIsExporting(true);
        const fullData = await onExportAll();
        if (!Array.isArray(fullData)) throw new Error('The full report export did not return a dataset.');
        exportRows = fullData;
      } catch (err) {
        console.error('Failed to fetch full report for export:', err);
        toast.error(err?.message || 'Could not fetch the complete dataset. No file was exported.');
        return;
      } finally {
        setIsExporting(false);
      }
    }

    if (!exportRows || exportRows.length === 0 || !columns || columns.length === 0) {
      toast.error('No records available to export.');
      return;
    }

    const cleanFilename =
      String(filename)
        .trim()
        .replace(/\.(xlsx|csv|xls)$/i, '') || 'report';

    try {
      const resolvedColumns = includeExtraFields
        ? expandExportColumns(columns, exportRows, reportSlug)
        : columns;

      // Build headers & data matrix
      const headers = resolvedColumns.map((col) => String(col.label || col.key));
      const rowsMatrix = exportRows.map((row) =>
        resolvedColumns.map((col) => formatCellForExcel(col, row))
      );

      // Create Worksheet
      const wsData = [headers, ...rowsMatrix];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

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

      toast.success(`Exported ${exportRows.length} records to Excel`);
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to export Excel file.');
    }
  };

  const isButtonDisabled = disabled || isExporting || (!data || data.length === 0);

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={isButtonDisabled}
      loading={isExporting}
      onClick={handleExport}
      icon={isExporting ? undefined : <FileSpreadsheet size={15} className="text-emerald-600" />}
      className={className}
    >
      {isExporting ? 'Exporting...' : children || 'Export Excel'}
    </Button>
  );
}
