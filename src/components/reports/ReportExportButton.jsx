/**
 * src/components/reports/ReportExportButton.jsx
 * Reusable Native Excel (.xlsx) & CSV export button for report data.
 * Exports formatted full report datasets using SheetJS (xlsx) for direct Excel compatibility.
 */

import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../ui';
import { formatDate } from '../../utils/dateUtils';
import { formatNumber } from '../../utils/format';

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
  disabled = false,
  className = '',
  onExportAll = null,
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
        if (Array.isArray(fullData) && fullData.length > 0) {
          exportRows = fullData;
        }
      } catch (err) {
        console.warn('Failed to fetch full report for export, falling back to current page:', err);
        toast.error('Could not fetch complete dataset; exporting visible records.');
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
      // Build headers & data matrix
      const headers = columns.map((col) => String(col.label || col.key));
      const rowsMatrix = exportRows.map((row) =>
        columns.map((col) => formatCellForExcel(col, row))
      );

      // Create Worksheet
      const wsData = [headers, ...rowsMatrix];
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Auto-fit column widths
      const colWidths = columns.map((col, cIdx) => {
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
