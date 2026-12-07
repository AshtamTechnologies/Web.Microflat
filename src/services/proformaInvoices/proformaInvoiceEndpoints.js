/**
 * src/services/proformaInvoices/proformaInvoiceEndpoints.js
 * Centralized API endpoint constants for Proforma Invoices.
 */

export const PROFORMA_INVOICE_ENDPOINTS = {
  LOOKUPS: '/api/proforma-invoices/lookups',
  NEXT_NUMBER: (date) =>
    `/api/proforma-invoices/next-number${date ? `?proformaInvoiceDate=${encodeURIComponent(date)}` : ''}`,
  LIST: '/api/proforma-invoices',
  BY_ID: (id) => `/api/proforma-invoices/${id}`,
  STATUS: (id) => `/api/proforma-invoices/${id}/status`,
  RECEIPT: (id) => `/api/proforma-invoices/${id}/receipt`,
  PDF_PREVIEW: (id) => `/api/proforma-invoices/${id}/pdf/preview`,
  PDF_GENERATE: (id) => `/api/proforma-invoices/${id}/pdf`,
  PDF_DOWNLOAD: (id) => `/api/proforma-invoices/${id}/pdf`,
};
