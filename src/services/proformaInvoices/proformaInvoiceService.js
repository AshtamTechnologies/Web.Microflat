/**
 * src/services/proformaInvoices/proformaInvoiceService.js
 * Real API service for Proforma Invoices.
 */

import { axiosInstance } from '../../axiosConfig/axiosInstance';
import { PROFORMA_INVOICE_ENDPOINTS } from './proformaInvoiceEndpoints';
import { normalizeApiError } from '../../utils/apiError';

export async function getProformaInvoiceLookups() {
  try {
    const response = await axiosInstance.get(PROFORMA_INVOICE_ENDPOINTS.LOOKUPS);
    return response.data || {};
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function getNextProformaInvoiceNumber(date) {
  try {
    const response = await axiosInstance.get(PROFORMA_INVOICE_ENDPOINTS.NEXT_NUMBER(date));
    const data = response.data;
    if (!data) return '';
    if (typeof data === 'string') return data.trim();
    return data.documentNumber || data.proformaInvoiceNo || data.nextNumber || '';
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function listProformaInvoices(params = {}) {
  try {
    const query = {};
    if (params.pageNumber) query.pageNumber = Number(params.pageNumber);
    if (params.pageSize) query.pageSize = Number(params.pageSize);
    if (params.search?.trim()) query.search = params.search.trim();
    if (params.status && params.status !== 'ALL') query.status = params.status;
    if (params.invoiceType && params.invoiceType !== 'ALL') query.invoiceType = params.invoiceType;
    if (params.orderConfirmationId) query.orderConfirmationId = Number(params.orderConfirmationId);
    if (params.clientId) query.clientId = Number(params.clientId);
    if (params.isReceived !== undefined && params.isReceived !== '' && params.isReceived !== 'ALL') {
      query.isReceived = params.isReceived;
    }
    if (params.fromDate) query.fromDate = params.fromDate;
    if (params.toDate) query.toDate = params.toDate;

    const response = await axiosInstance.get(PROFORMA_INVOICE_ENDPOINTS.LIST, { params: query });
    return response.data || { items: [], pageNumber: 1, pageSize: 20, totalCount: 0, totalPages: 1 };
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function getProformaInvoiceById(id) {
  try {
    const response = await axiosInstance.get(PROFORMA_INVOICE_ENDPOINTS.BY_ID(id));
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function createProformaInvoice(payload) {
  try {
    const response = await axiosInstance.post(PROFORMA_INVOICE_ENDPOINTS.LIST, payload);
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function updateProformaInvoice(id, payload) {
  try {
    const response = await axiosInstance.put(PROFORMA_INVOICE_ENDPOINTS.BY_ID(id), payload);
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function updateProformaInvoiceStatus(id, status) {
  try {
    const response = await axiosInstance.patch(PROFORMA_INVOICE_ENDPOINTS.STATUS(id), { status });
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function recordProformaInvoiceReceipt(id, payload) {
  try {
    const response = await axiosInstance.put(PROFORMA_INVOICE_ENDPOINTS.RECEIPT(id), payload);
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function removeProformaInvoiceReceipt(id) {
  try {
    const response = await axiosInstance.delete(PROFORMA_INVOICE_ENDPOINTS.RECEIPT(id));
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function previewProformaInvoicePdf(id) {
  try {
    const response = await axiosInstance.get(PROFORMA_INVOICE_ENDPOINTS.PDF_PREVIEW(id), {
      responseType: 'blob',
    });
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function generateProformaInvoicePdf(id) {
  try {
    const response = await axiosInstance.post(PROFORMA_INVOICE_ENDPOINTS.PDF_GENERATE(id));
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function downloadProformaInvoicePdf(id) {
  try {
    const response = await axiosInstance.get(PROFORMA_INVOICE_ENDPOINTS.PDF_DOWNLOAD(id), {
      responseType: 'blob',
    });
    return response.data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}
