/**
 * src/pages/reports/reportConfigs.js
 * Central configuration registry for all 21 Reports.
 * Maps columns, formats, filter bars, and service functions.
 */

import { reportService } from '../../services';
import { ApprovalStatusLabel } from '../../constants/approvalStatus';

function mapReportResponse(response, mapper) {
  if (Array.isArray(response)) return response.map(mapper);

  if (response?.items && Array.isArray(response.items)) {
    return { ...response, items: response.items.map(mapper) };
  }

  if (response?.items?.items && Array.isArray(response.items.items)) {
    return {
      ...response,
      items: {
        ...response.items,
        items: response.items.items.map(mapper),
      },
    };
  }

  return response;
}

function numberValue(value) {
  if (value === null || value === undefined || value === '') return undefined;
  const parsed = Number(String(value).replace(/[₹,%\s,]/g, ''));
  return Number.isFinite(parsed) ? parsed : undefined;
}

async function enhanceInquiryRegister(params) {
  const response = await reportService.getInquiryRegister(params);
  return mapReportResponse(response, (row) => {
    const inquiryDate = row.inquiryDate;
    const daysSinceInquiry =
      inquiryDate && !Number.isNaN(new Date(inquiryDate).getTime())
        ? Math.floor((new Date() - new Date(inquiryDate)) / (1000 * 60 * 60 * 24))
        : undefined;
    return { ...row, daysSinceInquiry };
  });
}

async function enhancePendingFollowUp(params) {
  const response = await reportService.getPendingFollowUp(params);
  return mapReportResponse(response, (row) => {
    const daysPending = numberValue(row.daysPending);
    const urgencyLevel =
      daysPending > 30
        ? 'Critical (>30d)'
        : daysPending > 15
          ? 'Moderate (15-30d)'
          : 'Normal (<15d)';
    return { ...row, urgencyLevel };
  });
}

async function enhanceDealPipeline(params) {
  const response = await reportService.getDealPipeline(params);
  return mapReportResponse(response, (row) => {
    const expectedValue = numberValue(row.expectedValue);
    const negotiatedValue = numberValue(row.negotiatedValue);
    const concessionPercent =
      expectedValue > 0 && negotiatedValue !== undefined
        ? ((expectedValue - negotiatedValue) / expectedValue) * 100
        : undefined;
    return { ...row, concessionPercent };
  });
}

async function enhanceQuotationRegister(params) {
  const response = await reportService.getQuotationRegister(params);
  return mapReportResponse(response, (row) => {
    const subTotal = numberValue(row.subTotal);
    const taxAmount = numberValue(row.taxAmount);
    const taxRatePercent =
      subTotal > 0 && taxAmount !== undefined ? (taxAmount / subTotal) * 100 : undefined;
    return { ...row, taxRatePercent };
  });
}

async function enhanceOrderBook(params) {
  const response = await reportService.getOrderBook(params);
  return mapReportResponse(response, (row) => {
    const orderDate = row.orderConfirmationDate;
    const poDate = row.clientPoDate;
    const processingLeadTimeDays =
      orderDate && poDate
        ? Math.max(
          0,
          Math.floor(
            (new Date(orderDate).getTime() - new Date(poDate).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )
        : undefined;
    return { ...row, processingLeadTimeDays };
  });
}

async function enhancePendingDelivery(params) {
  const response = await reportService.getPendingDelivery(params);
  return mapReportResponse(response, (row) => {
    const daysLeft = numberValue(row.daysLeft);
    const isOverdue =
      daysLeft === undefined ? undefined : daysLeft < 0 ? 'Overdue' : 'On Schedule';
    const dispatchUrgency =
      daysLeft === undefined
        ? undefined
        : daysLeft < 0
          ? 'Overdue'
          : daysLeft <= 3
            ? 'Urgent (<=3d)'
            : daysLeft <= 7
              ? 'Due This Week'
              : 'On Track';
    return { ...row, isOverdue, dispatchUrgency };
  });
}

async function enhanceProductSales(params) {
  const response = await reportService.getProductSales(params);
  return mapReportResponse(response, (row) => {
    const inquiredQuantity = numberValue(row.inquiredQuantity);
    const orderedQuantity = numberValue(row.orderedQuantity);
    const quotedValue = numberValue(row.quotedValue);
    const orderValue = numberValue(row.orderValue);
    const conversionPercent =
      inquiredQuantity > 0 && orderedQuantity !== undefined
        ? (orderedQuantity / inquiredQuantity) * 100
        : undefined;
    const realizationPercent =
      quotedValue > 0 && orderValue !== undefined
        ? (orderValue / quotedValue) * 100
        : undefined;
    return { ...row, conversionPercent, realizationPercent };
  });
}

async function enhanceSalespersonScorecard(params) {
  const response = await reportService.getSalespersonScorecard(params);
  return mapReportResponse(response, (row) => {
    const orders = numberValue(row.orders) || 0;
    const quotations = numberValue(row.quotations) || 0;
    const orderValue = numberValue(row.orderValue) || 0;
    const aov = orders > 0 ? orderValue / orders : 0;
    const quoteToOrderPercent = quotations > 0 ? (orders / quotations) * 100 : 0;
    return { ...row, aov, quoteToOrderPercent };
  });
}

async function enhanceProjectStatus(params) {
  const response = await reportService.getProjectStatus(params);
  return mapReportResponse(response, (row) => {
    const phasesCompleted = numberValue(row.phasesCompleted) || 0;
    const phasesTotal = numberValue(row.phasesTotal) || 0;
    const phaseProgress = `${phasesCompleted} / ${phasesTotal}`;
    const phaseCompletionPercent =
      phasesTotal > 0 ? (phasesCompleted / phasesTotal) * 100 : undefined;
    return { ...row, phaseProgress, phaseCompletionPercent };
  });
}

async function enhanceProjectCost(params) {
  const response = await reportService.getProjectCost(params);
  return mapReportResponse(response, (row) => {
    const budgetedCost =
      numberValue(row.budgetedCost) ?? numberValue(row.estimatedCost);
    const actualCost =
      numberValue(row.actualCost) ?? numberValue(row.incurredCost);
    const estimatedMargin =
      numberValue(row.orderValue) !== undefined && budgetedCost !== undefined
        ? numberValue(row.orderValue) - budgetedCost
        : numberValue(row.estimatedMargin);
    const costOverrunPercent =
      budgetedCost > 0 && actualCost !== undefined
        ? ((actualCost - budgetedCost) / budgetedCost) * 100
        : undefined;
    return { ...row, estimatedMargin, costOverrunPercent };
  });
}

export const REPORT_CONFIGS = {
  // ── Sales & CRM ───────────────────────────────────────────────────────────
  'inquiry-register': {
    title: 'Inquiry Master',
    subtitle: 'Comprehensive registry of incoming inquiries, statuses, and assigned sales representatives.',
    fetchFn: enhanceInquiryRegister,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Inquiry Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search inquiry no, client...' },
    ],
    columns: [
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text', width: 140 },
      { key: 'inquiryDate', label: 'Date', format: 'date', width: 110 },
      { key: 'companyName', label: 'Company / Client', format: 'text', width: 220 },
      { key: 'isNewClient', label: 'New Client?', format: 'badge', width: 110 },
      { key: 'region', label: 'Region', format: 'text', width: 120 },
      { key: 'source', label: 'Source', format: 'text', width: 130 },
      { key: 'products', label: 'Products / Items', format: 'text', width: 180 },
      { key: 'estimateDate', label: 'Target Quote Date', format: 'date', width: 120 },
      { key: 'daysSinceInquiry', label: 'Days Open', format: 'number', align: 'right', width: 100 },
      { key: 'priority', label: 'Priority', format: 'badge', width: 100 },
      { key: 'status', label: 'Status', format: 'badge', width: 110 },
      { key: 'assignedToName', label: 'Assigned To', format: 'text', width: 150 },
    ],
    exportColumns: [
      { key: 'inquiryNo', label: 'Inquiry No' },
      { key: 'inquiryDate', label: 'Date', format: 'date' },
      { key: 'companyName', label: 'Company / Client' },
      { key: 'contactPersonName', label: 'Contact Person' },
      { key: 'email', label: 'Email' },
      { key: 'mobileNo', label: 'Phone' },
      { key: 'isNewClient', label: 'New Client?' },
      { key: 'region', label: 'Region' },
      { key: 'source', label: 'Source' },
      { key: 'products', label: 'Products / Items' },
      { key: 'estimateDate', label: 'Target Quote Date', format: 'date' },
      { key: 'daysSinceInquiry', label: 'Days Open', format: 'number' },
      { key: 'priority', label: 'Priority' },
      { key: 'status', label: 'Status' },
      { key: 'assignedToName', label: 'Assigned To' },
    ],
  },

  'pending-follow-up': {
    title: 'Follow-up Tracker',
    subtitle: 'Ageing and upcoming client follow-ups across inquiries and active negotiations.',
    fetchFn: enhancePendingFollowUp,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search client, doc no...' },
    ],
    columns: [
      { key: 'documentType', label: 'Doc Type', format: 'badge' },
      { key: 'documentNo', label: 'Doc No', format: 'text' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'lastActionOn', label: 'Last Action On', format: 'date' },
      { key: 'daysPending', label: 'Days Pending', format: 'number', align: 'right' },
      { key: 'ageingBucket', label: 'Ageing Bucket', format: 'badge' },
      { key: 'value', label: 'Deal Value (₹)', format: 'currency', align: 'right', width: 130 },
      { key: 'documentDate', label: 'Doc Date', format: 'date', width: 110 },
      { key: 'urgencyLevel', label: 'Urgency', format: 'badge', width: 120 },
      { key: 'assignedToName', label: 'Salesperson', format: 'text' },
    ],
    exportColumns: [
      { key: 'documentType', label: 'Doc Type', format: 'badge' },
      { key: 'documentNo', label: 'Doc No' },
      { key: 'clientName', label: 'Client' },
      { key: 'contactPerson', label: 'Contact Person' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'lastActionOn', label: 'Last Action On', format: 'date' },
      { key: 'nextFollowUpDate', label: 'Next Follow-up Date', format: 'date' },
      { key: 'daysPending', label: 'Days Pending', format: 'number' },
      { key: 'ageingBucket', label: 'Ageing Bucket', format: 'badge' },
      { key: 'value', label: 'Deal Value (₹)', format: 'currency' },
      { key: 'documentDate', label: 'Doc Date', format: 'date' },
      { key: 'urgencyLevel', label: 'Urgency', format: 'badge' },
      { key: 'notes', label: 'Notes / Remarks' },
      { key: 'assignedToName', label: 'Salesperson' },
    ],
  },

  'sales-funnel': {
    title: 'Sales Funnel',
    subtitle: 'Conversion stages and deal pipeline velocity from inquiry to won order.',
    fetchFn: reportService.getSalesFunnel,
    hasChart: true,
    chartNameKey: 'stage',
    chartValueKey: 'value',
    chartTitle: 'Pipeline Value by Stage (₹)',
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'stage', label: 'Funnel Stage', format: 'text' },
      { key: 'count', label: 'Count', format: 'number', align: 'right' },
      { key: 'value', label: 'Value', format: 'currency', align: 'right' },
      { key: 'conversionPercent', label: 'Conversion %', format: 'percent', align: 'right' },
    ],
    exportColumns: [
      { key: 'stage', label: 'Funnel Stage' },
      { key: 'count', label: 'Count', format: 'number' },
      { key: 'value', label: 'Value', format: 'currency' },
      { key: 'conversionPercent', label: 'Conversion %', format: 'percent' },
      { key: 'averageDealSize', label: 'Avg Deal Size', format: 'currency' },
    ],
  },

  'lost-business': {
    title: 'Loss Reason Analysis',
    subtitle: 'Dropped inquiries and lost negotiations with categorized loss reasons.',
    fetchFn: reportService.getLostBusiness,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Lost Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client, reason...' },
    ],
    columns: [
      { key: 'documentType', label: 'Type', format: 'badge' },
      { key: 'documentNo', label: 'Doc No', format: 'text' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'value', label: 'Lost Value', format: 'currency', align: 'right' },
      { key: 'lostOn', label: 'Lost Date', format: 'date' },
      { key: 'reason', label: 'Reason', format: 'text' },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
    exportColumns: [
      { key: 'documentType', label: 'Type', format: 'badge' },
      { key: 'documentNo', label: 'Doc No' },
      { key: 'clientName', label: 'Client' },
      { key: 'value', label: 'Lost Value', format: 'currency' },
      { key: 'lostOn', label: 'Lost Date', format: 'date' },
      { key: 'reason', label: 'Reason' },
      { key: 'remarks', label: 'Detailed Remarks' },
      { key: 'competitorName', label: 'Competitor / Alternate' },
      { key: 'assignedToName', label: 'Assigned To' },
    ],
  },

  'lead-source-performance': {
    title: 'Lead Channel ROI',
    subtitle: 'Effectiveness and conversion rates across different marketing and inquiry channels.',
    fetchFn: reportService.getLeadSourcePerformance,
    hasChart: true,
    chartNameKey: 'sourceName',
    chartValueKey: 'orderValue',
    chartTitle: 'Revenue by Lead Channel (₹)',
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'sourceName', label: 'Lead Source', format: 'text' },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'won', label: 'Won', format: 'number', align: 'right' },
      { key: 'lost', label: 'Lost', format: 'number', align: 'right' },
      { key: 'orders', label: 'Orders Won', format: 'number', align: 'right' },
      { key: 'conversionPercent', label: 'Win Rate %', format: 'percent', align: 'right' },
      { key: 'orderValue', label: 'Total Revenue', format: 'currency', align: 'right' },
    ],
    exportColumns: [
      { key: 'sourceName', label: 'Lead Source' },
      { key: 'inquiries', label: 'Inquiries', format: 'number' },
      { key: 'won', label: 'Won', format: 'number' },
      { key: 'lost', label: 'Lost', format: 'number' },
      { key: 'orders', label: 'Orders Won', format: 'number' },
      { key: 'conversionPercent', label: 'Win Rate %', format: 'percent' },
      { key: 'orderValue', label: 'Total Revenue', format: 'currency' },
      { key: 'averageOrderValue', label: 'Avg Order Value', format: 'currency' },
    ],
  },

  'deal-pipeline': {
    title: 'Active Deals',
    subtitle: 'Active opportunities in pipeline with expected values and negotiation stages.',
    fetchFn: enhanceDealPipeline,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Deal Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search deal no, client...' },
    ],
    columns: [
      { key: 'dealNo', label: 'Deal No', format: 'text' },
      { key: 'dealDate', label: 'Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text' },
      { key: 'expectedValue', label: 'Expected Value', format: 'currency', align: 'right' },
      { key: 'negotiatedValue', label: 'Negotiated Value', format: 'currency', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'negotiationCount', label: 'Negotiation Rounds', format: 'number', align: 'right', width: 140 },
      { key: 'lastNegotiationDate', label: 'Last Negotiated', format: 'date', width: 130 },
      { key: 'concessionPercent', label: 'Price Concession %', format: 'percent', align: 'right', width: 140 },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
    exportColumns: [
      { key: 'dealNo', label: 'Deal No' },
      { key: 'dealDate', label: 'Deal Date', format: 'date' },
      { key: 'clientName', label: 'Client' },
      { key: 'inquiryNo', label: 'Inquiry No' },
      { key: 'expectedCloseDate', label: 'Expected Close Date', format: 'date' },
      { key: 'probability', label: 'Win Probability %', format: 'percent' },
      { key: 'expectedValue', label: 'Expected Value', format: 'currency' },
      { key: 'negotiatedValue', label: 'Negotiated Value', format: 'currency' },
      { key: 'negotiationCount', label: 'Negotiation Rounds', format: 'number' },
      { key: 'lastNegotiationDate', label: 'Last Negotiated', format: 'date' },
      { key: 'concessionPercent', label: 'Price Concession %', format: 'percent' },
      { key: 'stage', label: 'Pipeline Stage' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'remarks', label: 'Remarks / Notes' },
      { key: 'assignedToName', label: 'Assigned To' },
    ],
  },

  // ── Quotations & Orders ───────────────────────────────────────────────────
  'quotation-register': {
    title: 'Quotes Master',
    subtitle: 'Official commercial quotations issued, latest revisions, validity, and statuses.',
    fetchFn: enhanceQuotationRegister,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Quotation Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search quotation no, client...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text' },
      { key: 'quotationDate', label: 'Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text' },
      { key: 'revisionNo', label: 'Rev No', format: 'number', align: 'right' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'subTotal', label: 'Base Value (₹)', format: 'currency', align: 'right', width: 130 },
      { key: 'taxAmount', label: 'Tax / GST (₹)', format: 'currency', align: 'right', width: 120 },
      { key: 'approvalStatus', label: 'Approval', format: 'badge', width: 110 },
      { key: 'revisionCount', label: 'Revisions', format: 'number', align: 'right', width: 100 },
      { key: 'taxRatePercent', label: 'Tax Rate %', format: 'percent', align: 'right', width: 110 },
      { key: 'validUntil', label: 'Valid Until', format: 'date' },
      { key: 'daysToExpiry', label: 'Days Left', format: 'number', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
    exportColumns: [
      { key: 'quotationNo', label: 'Quotation No' },
      { key: 'quotationDate', label: 'Quotation Date', format: 'date' },
      { key: 'clientName', label: 'Client' },
      { key: 'contactPerson', label: 'Contact Person' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'inquiryNo', label: 'Inquiry No' },
      { key: 'revisionNo', label: 'Revision No', format: 'number' },
      { key: 'subTotal', label: 'Base Value (₹)', format: 'currency' },
      { key: 'taxAmount', label: 'Tax / GST (₹)', format: 'currency' },
      { key: 'approvalStatus', label: 'Approval', format: 'badge' },
      { key: 'revisionCount', label: 'Revisions', format: 'number' },
      { key: 'taxRatePercent', label: 'Tax Rate %', format: 'percent' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency' },
      { key: 'validUntil', label: 'Valid Until', format: 'date' },
      { key: 'daysToExpiry', label: 'Days Left', format: 'number' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'paymentTerms', label: 'Payment Terms' },
      { key: 'deliveryTerms', label: 'Delivery Terms' },
      { key: 'assignedToName', label: 'Assigned To' },
    ],
  },

  'price-discount': {
    title: 'Price & Discount Variance',
    subtitle: 'Analysis of standard price deviations, special discounts, and margins offered.',
    fetchFn: reportService.getPriceDiscount,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client, quotation...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text' },
      { key: 'quotationDate', label: 'Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'firstQuotedValue', label: 'First Quote', format: 'currency', align: 'right' },
      { key: 'finalQuotedValue', label: 'Final Quote', format: 'currency', align: 'right' },
      { key: 'discount', label: 'Discount', format: 'currency', align: 'right' },
      { key: 'discountPercent', label: 'Discount %', format: 'percent', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
    ],
    exportColumns: [
      { key: 'quotationNo', label: 'Source Quote No' },
      { key: 'quotationDate', label: 'Quotation Date', format: 'date' },
      { key: 'clientName', label: 'Client' },
      { key: 'firstQuotedValue', label: 'First Quoted Value', format: 'currency' },
      { key: 'finalQuotedValue', label: 'Final Quoted Value', format: 'currency' },
      { key: 'discount', label: 'Discount Amount', format: 'currency' },
      { key: 'discountPercent', label: 'Discount %', format: 'percent' },
      { key: 'marginVerdict', label: 'Margin Concession' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'approvedBy', label: 'Approved By' },
      { key: 'remarks', label: 'Discount Remarks' },
    ],
  },

  'order-book': {
    title: 'Confirmed Orders',
    subtitle: 'Confirmed sales orders booked, order values, and fulfillment progress.',
    fetchFn: enhanceOrderBook,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Order Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client...' },
    ],
    columns: [
      { key: 'orderConfirmationNo', label: 'Order No', format: 'text' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'clientPoNo', label: 'PO No', format: 'text' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'quotationNo', label: 'Source Quote No', format: 'text', width: 140 },
      { key: 'clientPoDate', label: 'PO Date', format: 'date', width: 110 },
      { key: 'paymentTerm', label: 'Payment Terms', format: 'text', width: 150 },
      { key: 'processingLeadTimeDays', label: 'Booking Lead Time (Days)', format: 'number', align: 'right', width: 150 },
      { key: 'expectedDeliveryDate', label: 'Delivery Date', format: 'date' },
      { key: 'status', label: 'Status', format: 'badge' },
    ],
    exportColumns: [
      { key: 'orderConfirmationNo', label: 'Order No' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'clientName', label: 'Client' },
      { key: 'clientPoNo', label: 'Client PO No' },
      { key: 'clientPoDate', label: 'Client PO Date', format: 'date' },
      { key: 'quotationNo', label: 'Quotation No' },
      { key: 'subTotal', label: 'Subtotal', format: 'currency' },
      { key: 'taxAmount', label: 'Tax Amount', format: 'currency' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency' },
      { key: 'expectedDeliveryDate', label: 'Expected Delivery Date', format: 'date' },
      { key: 'paymentTerm', label: 'Payment Terms' },
      { key: 'processingLeadTimeDays', label: 'Booking Lead Time (Days)', format: 'number' },
      { key: 'deliveryTerm', label: 'Delivery Terms' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'remarks', label: 'Remarks' },
    ],
  },

  'pending-delivery': {
    title: 'Dispatch & Delivery Schedule',
    subtitle: 'Orders pending shipment, manufacturing progress, and overdue dispatch tracking.',
    fetchFn: enhancePendingDelivery,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Expected Date Range' },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client...' },
      { type: 'boolean', key: 'OverdueOnly', label: 'Overdue Only' },
    ],
    columns: [
      { key: 'orderConfirmationNo', label: 'Order No', format: 'text' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'totalQuantity', label: 'Quantity', format: 'number', align: 'right' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'expectedDeliveryDate', label: 'Expected Delivery', format: 'date' },
      { key: 'daysLeft', label: 'Days Left', format: 'number', align: 'right' },
      { key: 'clientPoNo', label: 'Client PO No', format: 'text', width: 130 },
      { key: 'isOverdue', label: 'Overdue?', format: 'badge', width: 110 },
      { key: 'dispatchUrgency', label: 'Dispatch Urgency', format: 'badge', width: 140 },
      { key: 'projectStatus', label: 'Status', format: 'badge' },
    ],
    exportColumns: [
      { key: 'orderConfirmationNo', label: 'Order No' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'clientName', label: 'Client' },
      { key: 'clientPoNo', label: 'Client PO No' },
      { key: 'totalQuantity', label: 'Quantity Ordered', format: 'number' },
      { key: 'dispatchedQuantity', label: 'Dispatched Qty', format: 'number' },
      { key: 'balanceQuantity', label: 'Balance Qty', format: 'number' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency' },
      { key: 'expectedDeliveryDate', label: 'Expected Delivery Date', format: 'date' },
      { key: 'daysLeft', label: 'Days Left / Overdue', format: 'number' },
      { key: 'isOverdue', label: 'Overdue?', format: 'badge' },
      { key: 'dispatchUrgency', label: 'Dispatch Urgency', format: 'badge' },
      { key: 'projectStatus', label: 'Manufacturing Status', format: 'badge' },
      { key: 'dispatchRisk', label: 'Dispatch Risk' },
    ],
  },

  'product-sales': {
    title: 'Sales by Product',
    subtitle: 'Quantity and volume sales breakdown by product family, category, and client.',
    fetchFn: enhanceProductSales,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search product...' },
    ],
    columns: [
      { key: 'productCode', label: 'Product Code', format: 'text' },
      { key: 'productName', label: 'Product Name', format: 'text' },
      { key: 'category', label: 'Category', format: 'text' },
      { key: 'uom', label: 'UOM', format: 'text' },
      { key: 'orderedQuantity', label: 'Qty Ordered', format: 'number', align: 'right' },
      { key: 'orderValue', label: 'Sales Value', format: 'currency', align: 'right' },
      { key: 'averageRate', label: 'Avg Rate', format: 'currency', align: 'right' },
      { key: 'inquiredQuantity', label: 'Inquired Qty', format: 'number', align: 'right', width: 120 },
      { key: 'quotedQuantity', label: 'Quoted Qty', format: 'number', align: 'right', width: 120 },
      { key: 'quotedValue', label: 'Quoted Value (₹)', format: 'currency', align: 'right', width: 130 },
      { key: 'conversionPercent', label: 'Inquiry-to-Order %', format: 'percent', align: 'right', width: 140 },
      { key: 'realizationPercent', label: 'Quote-to-Order %', format: 'percent', align: 'right', width: 140 },
    ],
    exportColumns: [
      { key: 'productCode', label: 'Product Code' },
      { key: 'productName', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'material', label: 'Material' },
      { key: 'standard', label: 'Standard' },
      { key: 'uom', label: 'UOM' },
      { key: 'orderedQuantity', label: 'Qty Ordered', format: 'number' },
      { key: 'orderValue', label: 'Sales Value', format: 'currency' },
      { key: 'averageRate', label: 'Avg Rate', format: 'currency' },
      { key: 'inquiredQuantity', label: 'Inquired Qty', format: 'number' },
      { key: 'quotedQuantity', label: 'Quoted Qty', format: 'number' },
      { key: 'quotedValue', label: 'Quoted Value (₹)', format: 'currency' },
      { key: 'conversionPercent', label: 'Inquiry-to-Order %', format: 'percent' },
      { key: 'realizationPercent', label: 'Quote-to-Order %', format: 'percent' },
    ],
  },

  'tax-summary': {
    title: 'Tax Summary',
    subtitle: 'Taxable supplies, CGST, SGST, IGST breakdown across commercial invoices and orders.',
    fetchFn: reportService.getTaxSummary,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Invoice Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'taxType', label: 'Tax Component', format: 'text' },
      { key: 'taxableAmount', label: 'Taxable Value', format: 'currency', align: 'right' },
      { key: 'taxRate', label: 'Tax Rate %', format: 'percent', align: 'right' },
      { key: 'taxAmount', label: 'Tax Amount', format: 'currency', align: 'right' },
    ],
    exportColumns: [
      { key: 'taxType', label: 'Tax Component' },
      { key: 'taxRate', label: 'Tax Rate %', format: 'percent' },
      { key: 'taxableAmount', label: 'Taxable Value', format: 'currency' },
      { key: 'taxAmount', label: 'Tax Amount', format: 'currency' },
      { key: 'totalValue', label: 'Total Value (with Tax)', format: 'currency' },
    ],
  },

  'client-business': {
    title: 'Customer Account Summary',
    subtitle: 'Inquiries, quotations, orders, value, win % and last activity per client.',
    fetchFn: reportService.getClientBusiness,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client code, name...' },
    ],
    columns: [
      { key: 'clientName', label: 'Client Name', format: 'text', width: 220 },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right', width: 110 },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right', width: 110 },
      { key: 'orders', label: 'Orders', format: 'number', align: 'right', width: 100 },
      { key: 'orderValue', label: 'Order Value', format: 'currency', align: 'right', width: 140 },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent', align: 'right', width: 110 },
    ],
    exportColumns: [
      { key: 'clientCode', label: 'Client Code' },
      { key: 'clientName', label: 'Client Name' },
      { key: 'inquiries', label: 'Inquiries' },
      { key: 'quotations', label: 'Quotations' },
      { key: 'orders', label: 'Orders' },
      { key: 'orderValue', label: 'Order Value', format: 'currency' },
      { key: 'wonInquiries', label: 'Won Inquiries' },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent' },
      { key: 'lastInquiryDate', label: 'Last Inquiry Date', format: 'date' },
      { key: 'lastOrderDate', label: 'Last Order Date', format: 'date' },
    ],
  },

  // ── People & Scorecards ───────────────────────────────────────────────────
  'salesperson-scorecard': {
    title: 'Executive Sales Scorecard',
    subtitle: 'Individual sales performance metrics, deal closures, conversion rates, and revenue.',
    fetchFn: enhanceSalespersonScorecard,
    hasChart: true,
    chartNameKey: 'userName',
    chartValueKey: 'orderValue',
    chartTitle: 'Revenue by Salesperson (₹)',
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'userName', label: 'Salesperson', format: 'text' },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right' },
      { key: 'orders', label: 'Orders Closed', format: 'number', align: 'right' },
      { key: 'winPercent', label: 'Win %', format: 'percent', align: 'right' },
      { key: 'orderValue', label: 'Total Revenue', format: 'currency', align: 'right' },
      { key: 'meetings', label: 'Client Meetings', format: 'number', align: 'right', width: 120 },
      { key: 'averageCycleDays', label: 'Avg Cycle (Days)', format: 'number', align: 'right', width: 130 },
      { key: 'aov', label: 'Avg Deal Size (₹)', format: 'currency', align: 'right', width: 140 },
      { key: 'quoteToOrderPercent', label: 'Quote-to-Order %', format: 'percent', align: 'right', width: 140 },
    ],
    exportColumns: [
      { key: 'userName', label: 'Salesperson' },
      { key: 'inquiries', label: 'Inquiries', format: 'number' },
      { key: 'quotations', label: 'Quotations', format: 'number' },
      { key: 'orders', label: 'Orders Closed', format: 'number' },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent' },
      { key: 'orderValue', label: 'Total Revenue', format: 'currency' },
      { key: 'averageOrderValue', label: 'Avg Order Value', format: 'currency' },
      { key: 'meetings', label: 'Client Meetings', format: 'number' },
      { key: 'averageCycleDays', label: 'Avg Cycle (Days)', format: 'number' },
      { key: 'aov', label: 'Avg Deal Size (₹)', format: 'currency' },
      { key: 'quoteToOrderPercent', label: 'Quote-to-Order %', format: 'percent' },
    ],
  },

  // ── Projects ──────────────────────────────────────────────────────────────
  'project-status': {
    title: 'Project Status',
    subtitle: 'Milestone tracking, manufacturing completion %, and target delivery schedules.',
    fetchFn: enhanceProjectStatus,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search project code, name...' },
      { type: 'boolean', key: 'OverdueOnly', label: 'Overdue Only' },
    ],
    columns: [
      { key: 'projectCode', label: 'Project Code', format: 'text' },
      { key: 'projectName', label: 'Project Name', format: 'text' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'startDate', label: 'Start Date', format: 'date' },
      { key: 'endDate', label: 'End Date', format: 'date' },
      { key: 'currentPhase', label: 'Current Phase', format: 'text' },
      { key: 'delayDays', label: 'Delay (Days)', format: 'number', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'orderConfirmationNo', label: 'Sales Order No', format: 'text', width: 140 },
      { key: 'projectType', label: 'Project Type', format: 'badge', width: 130 },
      { key: 'phaseProgress', label: 'Phase Progress', format: 'text', width: 120 },
      { key: 'phaseCompletionPercent', label: 'Phase Progress %', format: 'percent', align: 'right', width: 140 },
    ],
    exportColumns: [
      { key: 'projectCode', label: 'Project Code' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'clientName', label: 'Client' },
      { key: 'orderConfirmationNo', label: 'Order No' },
      { key: 'startDate', label: 'Start Date', format: 'date' },
      { key: 'endDate', label: 'Target End Date', format: 'date' },
      { key: 'currentPhase', label: 'Current Phase' },
      { key: 'completionPercent', label: 'Completion %', format: 'percent' },
      { key: 'delayDays', label: 'Delay (Days)', format: 'number' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'remarks', label: 'Phase Remarks' },
      { key: 'projectType', label: 'Project Type', format: 'badge' },
      { key: 'phaseProgress', label: 'Phase Progress' },
      { key: 'phaseCompletionPercent', label: 'Phase Progress %', format: 'percent' },
    ],
  },

  'project-cost': {
    title: 'Project Cost Variance',
    subtitle: 'Budgeted vs actual incurred costs, material expenses, and margin variance.',
    fetchFn: enhanceProjectCost,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'search', key: 'Search', placeholder: 'Search project...' },
    ],
    columns: [
      { key: 'projectCode', label: 'Project Code', format: 'text' },
      { key: 'projectName', label: 'Project Name', format: 'text' },
      { key: 'estimatedCost', label: 'Estimated Cost', format: 'currency', align: 'right' },
      { key: 'actualCost', label: 'Actual Cost', format: 'currency', align: 'right' },
      { key: 'variance', label: 'Variance', format: 'currency', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'orderConfirmationNo', label: 'Sales Order No', format: 'text', width: 140 },
      { key: 'orderValue', label: 'Revenue Booked (₹)', format: 'currency', align: 'right', width: 140 },
      { key: 'estimatedMargin', label: 'Estimated Margin (₹)', format: 'currency', align: 'right', width: 140 },
      { key: 'costOverrunPercent', label: 'Cost Overrun %', format: 'percent', align: 'right', width: 130 },
    ],
    exportColumns: [
      { key: 'projectCode', label: 'Project Code' },
      { key: 'projectName', label: 'Project Name' },
      { key: 'clientName', label: 'Client' },
      { key: 'estimatedCost', label: 'Estimated Budget', format: 'currency' },
      { key: 'actualCost', label: 'Actual Cost Incurred', format: 'currency' },
      { key: 'variance', label: 'Variance (Over/Under)', format: 'currency' },
      { key: 'realizedMarginPercent', label: 'Margin %', format: 'percent' },
      { key: 'status', label: 'Budget Status', format: 'badge' },
      { key: 'orderConfirmationNo', label: 'Sales Order No' },
      { key: 'orderValue', label: 'Revenue Booked (₹)', format: 'currency' },
      { key: 'estimatedMargin', label: 'Estimated Margin (₹)', format: 'currency' },
      { key: 'costOverrunPercent', label: 'Cost Overrun %', format: 'percent' },
    ],
  },

  // ── Approvals & Governance ────────────────────────────────────────────────
  'pending-approvals': {
    title: 'Pending Approvals',
    subtitle: 'Pending approval requests and work-queue items with who holds them and days pending.',
    fetchFn: reportService.getPendingApprovals,
    hideSummaryCards: true,
    filters: [
      {
        type: 'select',
        key: 'Source',
        label: 'Source',
        options: [
          { value: '', label: 'All Sources' },
          { value: 'Approval', label: 'Approvals' },
          { value: 'Task', label: 'Tasks' },
        ],
      },
      { type: 'search', key: 'Search', placeholder: 'Search doc no, requested by...' },
    ],
    columns: [
      { key: 'source', label: 'Type', format: 'badge', width: 110 },
      { key: 'reference', label: 'Document No', format: 'text', width: 140 },
      { key: 'moduleName', label: 'Module', format: 'badge', width: 140 },
      { key: 'title', label: 'Subject / Title', format: 'text', width: 260 },
      { key: 'pendingWith', label: 'Pending With', format: 'text', width: 140 },
      { key: 'daysPending', label: 'Days Pending', format: 'number', align: 'right', width: 100 },
    ],
    exportColumns: [
      { key: 'source', label: 'Type' },
      { key: 'reference', label: 'Document No' },
      { key: 'moduleName', label: 'Module' },
      { key: 'title', label: 'Subject / Title' },
      { key: 'initiatedByName', label: 'Requested By' },
      { key: 'initiatedOn', label: 'Submitted On', format: 'date' },
      { key: 'pendingWith', label: 'Pending With' },
      { key: 'daysPending', label: 'Days Pending' },
      { key: 'dueDate', label: 'Due Date', format: 'date' },
    ],
  },

  'approval-history': {
    title: 'Approval History & Turnaround',
    subtitle: 'Approved / rejected requests with approver, delegation, comments and turnaround hours.',
    fetchFn: reportService.getApprovalHistory,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Action Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search doc no, approver...' },
    ],
    columns: [
      { key: 'moduleName', label: 'Module', format: 'badge' },
      { key: 'reference', label: 'Document No', format: 'text' },
      { key: 'approvalType', label: 'Approval Type', format: 'text' },
      { key: 'actionedByName', label: 'Approver', format: 'text' },
      {
        key: 'status',
        label: 'Decision',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      { key: 'actionedOn', label: 'Action Date', format: 'date', width: 120 },
      { key: 'comments', label: 'Comments / Remarks', format: 'text' },
      { key: 'hoursTaken', label: 'Hours Taken', format: 'number', align: 'right', width: 140 },
    ],
    exportColumns: [
      { key: 'moduleName', label: 'Module' },
      { key: 'reference', label: 'Document No' },
      { key: 'approvalType', label: 'Approval Type' },
      { key: 'initiatedByName', label: 'Submitted By' },
      { key: 'actionedByName', label: 'Approver' },
      {
        key: 'status',
        label: 'Decision',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      { key: 'actionedOn', label: 'Action Date & Time', format: 'date' },
      { key: 'hoursTaken', label: 'Hours Taken', format: 'number' },
      { key: 'comments', label: 'Comments / Remarks' },
    ],
  },

  // ── Master Directories ────────────────────────────────────────────────────
  'client-directory': {
    title: 'Client Master Directory',
    subtitle: 'Complete customer database with regions, GST compliance, and primary contacts.',
    fetchFn: reportService.getClientDirectory,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search client code, company...' },
      { type: 'boolean', key: 'MissingGst', label: 'Missing GST' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'clientCode', label: 'Client Code', format: 'text' },
      { key: 'clientName', label: 'Company / Client', format: 'text' },
      { key: 'state', label: 'State', format: 'text' },
      { key: 'gstNo', label: 'GST No', format: 'text' },
      { key: 'primaryContactName', label: 'Primary Contact', format: 'text' },
      { key: 'primaryContactEmail', label: 'Email', format: 'text' },
      { key: 'primaryContactPhone', label: 'Phone', format: 'text' },
      {
        key: 'isActive',
        label: 'Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
    exportColumns: [
      { key: 'clientCode', label: 'Client Code' },
      { key: 'clientName', label: 'Company / Client' },
      { key: 'address', label: 'Billing Address' },
      { key: 'city', label: 'City' },
      { key: 'state', label: 'State / Region' },
      { key: 'pincode', label: 'PIN Code' },
      { key: 'panNo', label: 'PAN No' },
      { key: 'gstNo', label: 'GST No' },
      { key: 'primaryContactName', label: 'Primary Contact' },
      { key: 'primaryContactEmail', label: 'Email' },
      { key: 'primaryContactPhone', label: 'Phone' },
      {
        key: 'isActive',
        label: 'Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
  },

  'vendor-compliance': {
    title: 'Vendor Details',
    subtitle: 'Vendor qualification status, PAN/GST compliance, and bank account verification.',
    fetchFn: reportService.getVendorCompliance,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search vendor code, name...' },
      { type: 'boolean', key: 'BankVerified', label: 'Bank Verified' },
    ],
    columns: [
      { key: 'vendorCode', label: 'Vendor Code', format: 'text' },
      { key: 'vendorName', label: 'Vendor Name', format: 'text' },
      { key: 'panNo', label: 'PAN', format: 'text' },
      { key: 'gstNo', label: 'GST', format: 'text' },
      {
        key: 'bankVerified',
        label: 'Bank Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Verified' : 'Unverified'),
      },
      {
        key: 'latestApprovalStatus',
        label: 'Approval Status',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      {
        key: 'isActive',
        label: 'Active',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
    exportColumns: [
      { key: 'vendorCode', label: 'Vendor Code' },
      { key: 'vendorName', label: 'Vendor Name' },
      { key: 'address', label: 'Address' },
      { key: 'contactPerson', label: 'Contact Person' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'panNo', label: 'PAN No' },
      { key: 'gstNo', label: 'GST No' },
      {
        key: 'bankVerified',
        label: 'Bank Verification',
        format: 'badge',
        formatValue: (val) => (val ? 'Verified' : 'Unverified'),
      },
      {
        key: 'latestApprovalStatus',
        label: 'Approval Status',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      {
        key: 'isActive',
        label: 'Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
  },

  'product-catalogue': {
    title: 'Product Catalogue & Specs',
    subtitle: 'Master product listings, materials, technical standards, accuracy grades, and specs.',
    fetchFn: reportService.getProductCatalogue,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search product code, name...' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'productCode', label: 'Product Code', format: 'text' },
      { key: 'productName', label: 'Product Name', format: 'text' },
      { key: 'category', label: 'Category', format: 'text' },
      { key: 'primaryStandard', label: 'Standard', format: 'text' },
      { key: 'material', label: 'Material', format: 'text' },
      { key: 'finishType', label: 'Finish', format: 'text' },
      {
        key: 'isActive',
        label: 'Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
    exportColumns: [
      { key: 'productCode', label: 'Product Code' },
      { key: 'productName', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'primaryStandard', label: 'Standard' },
      { key: 'material', label: 'Material' },
      { key: 'finishType', label: 'Finish' },
      { key: 'accuracyGrade', label: 'Accuracy Grade' },
      { key: 'hsnCode', label: 'HSN Code' },
      { key: 'description', label: 'Description' },
      {
        key: 'isActive',
        label: 'Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
  },
};
