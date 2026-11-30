/**
 * src/components/reports/ReportExportButton.jsx
 * Reusable CSV export button for report data.
 * Converts report datasets into CSV format and triggers a browser download.
 */

import React from 'react';
import PropTypes from 'prop-types';
import { Download } from 'lucide-react';
import { Button } from '../ui';
import { formatDate } from '../../utils/dateUtils';
import { formatNumber } from '../../utils/format';

/**
 * Converts a cell value into a clean CSV cell string.
 */
function formatCsvCell(column, row) {
  const value = row[column.key];

  if (value === null || value === undefined) {
    return '""';
  }

  let cellStr = '';

  switch (column.format) {
    case 'currency':
      cellStr = typeof value === 'number' ? String(value) : String(value).replace(/[₹$,]/g, '').trim();
      break;

    case 'number':
      cellStr = String(value);
      break;

    case 'percent':
      cellStr = typeof value === 'string' && value.endsWith('%') ? value : `${value}%`;
      break;

    case 'date':
      cellStr = formatDate(value);
      break;

    default:
      if (typeof value === 'object') {
        cellStr = JSON.stringify(value);
      } else {
        cellStr = String(value);
      }
      break;
  }

  // Escape double quotes by doubling them
  const escaped = cellStr.replace(/"/g, '""');
  return `"${escaped}"`;
}

export default function ReportExportButton({
  data = [],
  columns = [],
  filename = 'report',
  disabled = false,
  className = '',
  children,
}) {
  const handleExport = () => {
    if (!data || data.length === 0 || !columns || columns.length === 0) return;

    // Header row
    const headerRow = columns
      .map((col) => `"${String(col.label || col.key).replace(/"/g, '""')}"`)
      .join(',');

    // Data rows
    const dataRows = data.map((row) =>
      columns.map((col) => formatCsvCell(col, row)).join(',')
    );

    // Combine with UTF-8 BOM for Excel compatibility
    const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const cleanFilename = String(filename).trim().replace(/\.csv$/i, '') || 'report';
    link.setAttribute('href', url);
    link.setAttribute('download', `${cleanFilename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isButtonDisabled = disabled || !data || data.length === 0;

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={isButtonDisabled}
      onClick={handleExport}
      icon={<Download size={14} />}
      className={className}
    >
      {children || 'Export CSV'}
    </Button>
  );
}

ReportExportButton.propTypes = {
  data: PropTypes.array,
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      format: PropTypes.string,
    })
  ).isRequired,
  filename: PropTypes.string,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  children: PropTypes.node,
};
