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

function stripHtml(value) {
  if (value === null || value === undefined || value === '') return '—';
  const text = String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
  return text || '—';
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
  const mapped = mapReportResponse(response, (row) => {
    const daysPending = numberValue(row.daysPending);
    const urgencyLevel =
      daysPending > 30
        ? 'Critical (>30d)'
        : daysPending > 15
          ? 'Moderate (15-30d)'
          : 'Normal (<15d)';
    return { ...row, urgencyLevel };
  });

  if (mapped && Array.isArray(mapped.summary)) {
    return {
      ...mapped,
      summary: mapped.summary.map((s) => {
        const rawLabel = String(s?.label || '').trim();
        const isBucket = /^(0-7|0–7|8-15|8–15|16-30|16–30|30\+)$/.test(rawLabel);
        return {
          ...s,
          label: isBucket ? `${rawLabel} Days` : rawLabel,
          format: s.format || (isBucket ? 'currency' : undefined),
        };
      }),
    };
  }
  return mapped;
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
      row.isOverdue !== undefined && row.isOverdue !== null
        ? row.isOverdue
        : daysLeft === undefined
          ? undefined
          : daysLeft < 0;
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

async function enhanceSalesFunnel(params) {
  const response = await reportService.getSalesFunnel(params);
  const stages = Array.isArray(response)
    ? response
    : Array.isArray(response?.stages)
      ? response.stages
      : Array.isArray(response?.items)
        ? response.items
        : [];

  const mappedStages = stages.map((row) => ({
    ...row,
    conversionPercent: row.conversionPercent ?? row.conversionToNextPercent,
    statusBreakdown: Array.isArray(row.byStatus)
      ? row.byStatus.map((s) => `${s.label}: ${s.count}`).join(', ')
      : '',
    overallConversionPercent: response?.overallConversionPercent,
    fromDate: response?.fromDate,
    toDate: response?.toDate,
  }));

  if (!Array.isArray(response) && Array.isArray(response?.stages)) {
    return { ...response, stages: mappedStages };
  }
  return mappedStages;
}

async function fetchMonthlyMis(params) {
  const response = await reportService.getMonthlyMis(params);
  const months = Array.isArray(response?.months)
    ? response.months
    : Array.isArray(response)
      ? response
      : [];
  const mappedMonths = months.map((m) => ({
    ...m,
    periodLabel: m.period
      ? new Date(`${m.period}-01T00:00:00`).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        })
      : m.period,
  }));

  if (!Array.isArray(response) && Array.isArray(response?.months)) {
    return { ...response, months: mappedMonths };
  }
  return mappedMonths;
}

async function fetchQuotationExpiry(params) {
  return reportService.getQuotationRegister({
    expiringInDays: params?.expiringInDays || 30,
    ...params,
  });
}

async function fetchDormantClients(params) {
  return reportService.getDormantClients({
    inactiveForMonths: params?.inactiveForMonths || 6,
    ...params,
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
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
      { type: 'master', key: 'inquirySourceId', source: 'inquirySources', label: 'Lead Source' },
      { type: 'master', key: 'priorityLevelId', source: 'priorityLevels', label: 'Priority' },
      {
        type: 'select',
        key: 'status',
        label: 'Status',
        options: [
          { value: '', label: 'All Statuses' },
          { value: 'New', label: 'New' },
          { value: 'Deal', label: 'Deal' },
          { value: 'Quoting', label: 'Quoting' },
          { value: 'Won', label: 'Won' },
          { value: 'Lost', label: 'Lost' },
        ],
      },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
      {
        type: 'select',
        key: 'isNewClient',
        label: 'Client Type',
        options: [
          { value: '', label: 'All Clients' },
          { value: 'true', label: 'New Client' },
          { value: 'false', label: 'Existing Client' },
        ],
      },
      { type: 'search', key: 'Search', placeholder: 'Search inquiry no, client...' },
    ],
    columns: [
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text', width: 140 },
      { key: 'inquiryDate', label: 'Date', format: 'date', width: 110 },
      { key: 'companyName', label: 'Company / Client', format: 'text', width: 220 },
      {
        key: 'isNewClient',
        label: 'New Client?',
        format: 'badge',
        width: 110,
        defaultVisible: false,
        formatValue: (v) => (v === true ? 'New' : v === false ? 'Existing' : '—'),
      },
      { key: 'contactPersonName', label: 'Contact Person', format: 'text', width: 150, defaultVisible: false },
      { key: 'mobileNo', label: 'Mobile No', format: 'text', width: 130, defaultVisible: false },
      { key: 'region', label: 'Region', format: 'text', width: 120 },
      { key: 'source', label: 'Source', format: 'text', width: 130 },
      {
        key: 'products',
        label: 'Products / Items',
        format: 'text',
        width: 180,
        formatValue: (v) => (Array.isArray(v) ? v.join(', ') : v),
      },
      { key: 'estimateDate', label: 'Target Quote Date', format: 'date', width: 120, defaultVisible: false },
      { key: 'daysSinceInquiry', label: 'Days Open', format: 'number', align: 'right', width: 100, defaultVisible: false },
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
      {
        key: 'isNewClient',
        label: 'New Client?',
        formatValue: (v) => (v === true ? 'New' : v === false ? 'Existing' : '—'),
      },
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
    summaryFilter: {
      key: 'ageingBucket',
      resolveValue: (item) => {
        const lbl = String(item?.label || '');
        if (lbl.includes('0-7') || lbl.includes('0–7')) return '0-7';
        if (lbl.includes('8-15') || lbl.includes('8–15')) return '8-15';
        if (lbl.includes('16-30') || lbl.includes('16–30')) return '16-30';
        if (lbl.includes('30+')) return '30+';
        return null;
      },
    },
    filters: [
      {
        type: 'select',
        key: 'ageingBucket',
        label: 'Ageing Bucket',
        options: [
          { value: '', label: 'All Buckets' },
          { value: '0-7', label: '0-7 Days' },
          { value: '8-15', label: '8-15 Days' },
          { value: '16-30', label: '16-30 Days' },
          { value: '30+', label: '30+ Days' },
        ],
      },
      {
        type: 'select',
        key: 'documentType',
        label: 'Document Type',
        options: [
          { value: '', label: 'All Types' },
          { value: 'Inquiry', label: 'Inquiry' },
          { value: 'Deal', label: 'Deal' },
          { value: 'Quotation', label: 'Quotation' },
        ],
      },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
      { type: 'search', key: 'Search', placeholder: 'Search client, doc no...' },
    ],
    columns: [
      { key: 'documentNo', label: 'Document No', format: 'text' },
      { key: 'documentType', label: 'Doc Type', format: 'badge' },
      { key: 'documentDate', label: 'Document Date', format: 'date', width: 110, defaultVisible: false },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'contactPersonName', label: 'Contact Person', format: 'text', defaultVisible: false },
      { key: 'mobileNo', label: 'Mobile No', format: 'text', defaultVisible: false },
      { key: 'priority', label: 'Priority', format: 'badge', defaultVisible: false },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'value', label: 'Value (₹)', format: 'currency', align: 'right', width: 130 },
      { key: 'lastActionOn', label: 'Last Action On', format: 'date' },
      { key: 'lastActionType', label: 'Last Action Type', format: 'badge', defaultVisible: false },
      { key: 'lastComment', label: 'Last Comment', format: 'text', defaultVisible: false },
      { key: 'daysPending', label: 'Days Pending', format: 'number', align: 'right' },
      { key: 'ageingBucket', label: 'Ageing Bucket', format: 'badge' },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
  },

  'sales-funnel': {
    title: 'Sales Funnel',
    subtitle: 'Conversion stages and deal pipeline velocity from inquiry to won order.',
    fetchFn: enhanceSalesFunnel,
    chart: {
      type: 'funnel',
      title: 'Sales Funnel Stages',
      xKey: 'stage',
      yKey: 'count',
      valueFormat: 'number',
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
    ],
    columns: [
      { key: 'stage', label: 'Funnel Stage', format: 'text' },
      { key: 'count', label: 'Count', format: 'number', align: 'right' },
      { key: 'value', label: 'Value (₹)', format: 'currency', align: 'right' },
      { key: 'conversionPercent', label: 'Conversion to Next %', format: 'percent', align: 'right' },
      { key: 'dropOffCount', label: 'Drop-off Count', format: 'number', align: 'right' },
      { key: 'dropOffPercent', label: 'Drop-off %', format: 'percent', align: 'right' },
      { key: 'averageValue', label: 'Avg Value', format: 'currency', align: 'right' },
      { key: 'averageDaysInStage', label: 'Avg Days in Stage', format: 'number', align: 'right' },
      { key: 'previousPeriodCount', label: 'Prev Period', format: 'number', align: 'right' },
      { key: 'changePercent', label: 'Change %', format: 'percent', align: 'right' },
    ],
    exportColumns: [
      { key: 'stage', label: 'Funnel Stage' },
      { key: 'count', label: 'Count', format: 'number' },
      { key: 'value', label: 'Value', format: 'currency' },
      { key: 'conversionPercent', label: 'Conversion to Next %', format: 'percent' },
      { key: 'dropOffCount', label: 'Drop-off Count', format: 'number' },
      { key: 'dropOffPercent', label: 'Drop-off %', format: 'percent' },
      { key: 'averageValue', label: 'Avg Value', format: 'currency' },
      { key: 'averageDaysInStage', label: 'Avg Days in Stage', format: 'number' },
      { key: 'previousPeriodCount', label: 'Previous Period Count', format: 'number' },
      { key: 'changePercent', label: 'Change vs Previous %', format: 'percent' },
      { key: 'statusBreakdown', label: 'Status Breakdown' },
      { key: 'overallConversionPercent', label: 'Overall Conversion %', format: 'percent' },
    ],
  },

  'lost-business': {
    title: 'Loss Reason Analysis',
    subtitle: 'Dropped inquiries and lost negotiations with categorized loss reasons.',
    fetchFn: reportService.getLostBusiness,
    summaryFilter: {
      key: 'documentType',
      resolveValue: (item) => {
        const lbl = String(item?.label || '').toLowerCase();
        if (lbl.includes('inquiry') || lbl.includes('inquiries')) return 'Inquiry';
        if (lbl.includes('deal')) return 'Deal';
        if (lbl.includes('order')) return 'OrderConfirmation';
        return null;
      },
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Lost Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
      {
        type: 'select',
        key: 'documentType',
        label: 'Document Type',
        options: [
          { value: '', label: 'All Types' },
          { value: 'Inquiry', label: 'Inquiry' },
          { value: 'Deal', label: 'Deal' },
          { value: 'OrderConfirmation', label: 'Order Confirmation' },
        ],
      },
      { type: 'search', key: 'reason', placeholder: 'Search loss reason...' },
    ],
    columns: [
      { key: 'documentNo', label: 'Document No', format: 'text' },
      { key: 'documentType', label: 'Doc Type', format: 'badge' },
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text', defaultVisible: false },
      { key: 'lostOn', label: 'Lost Date', format: 'date' },
      { key: 'clientName', label: 'Client Name', format: 'text' },
      { key: 'contactPersonName', label: 'Contact Person', format: 'text', defaultVisible: false },
      { key: 'region', label: 'Region', format: 'text', defaultVisible: false },
      { key: 'leadSource', label: 'Lead Source', format: 'text', defaultVisible: false },
      {
        key: 'products',
        label: 'Products',
        format: 'text',
        formatValue: (val) => (Array.isArray(val) ? val.join(', ') : val || '—'),
      },
      { key: 'value', label: 'Value Lost', format: 'currency', align: 'right' },
      { key: 'currencyCode', label: 'Currency', format: 'text', defaultVisible: false },
      { key: 'reason', label: 'Reason for Loss', format: 'text' },
      { key: 'lastQuotedValue', label: 'Last Quoted Value', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'daysInPipeline', label: 'Days in Pipeline', format: 'number', align: 'right' },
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
    chart: {
      type: 'bar',
      title: 'Revenue by Lead Source',
      xKey: 'sourceName',
      yKey: 'orderValue',
      yLabel: 'Order Value',
      valueFormat: 'currency',
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
    ],
    columns: [
      { key: 'sourceName', label: 'Lead Source', format: 'text' },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'sharePercent', label: 'Share %', format: 'percent', align: 'right', defaultVisible: false },
      { key: 'open', label: 'Open', format: 'number', align: 'right', defaultVisible: false },
      { key: 'won', label: 'Won', format: 'number', align: 'right' },
      { key: 'lost', label: 'Lost', format: 'number', align: 'right' },
      { key: 'conversionPercent', label: 'Conversion %', format: 'percent', align: 'right' },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right' },
      { key: 'quotedValue', label: 'Quoted Value', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'orders', label: 'Orders', format: 'number', align: 'right' },
      { key: 'orderValue', label: 'Order Value', format: 'currency', align: 'right' },
      { key: 'averageOrderValue', label: 'Avg Order Value', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'revenueSharePercent', label: 'Revenue Share %', format: 'percent', align: 'right', defaultVisible: false },
      { key: 'averageCycleDays', label: 'Avg Cycle Days', format: 'number', align: 'right' },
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
    summaryFilter: {
      key: 'dealStatusId',
      resolveValue: (item) => {
        const lbl = String(item?.label || '').toLowerCase();
        if (lbl.includes('open')) return '1';
        if (lbl.includes('hold')) return '2';
        if (lbl.includes('won')) return '3';
        if (lbl.includes('lost')) return '4';
        return null;
      },
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Deal Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      {
        type: 'select',
        key: 'dealStatusId',
        label: 'Deal Status',
        options: [
          { value: '', label: 'Default (Open & On Hold)' },
          { value: '1', label: 'Open' },
          { value: '2', label: 'On Hold' },
          { value: '3', label: 'Won' },
          { value: '4', label: 'Lost' },
        ],
      },
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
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
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
      { type: 'search', key: 'Search', placeholder: 'Search quotation no, client...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text' },
      { key: 'quotationDate', label: 'Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text' },
      { key: 'revisionNo', label: 'Rev No', format: 'number', align: 'right' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'subTotal', label: 'Base Value (₹)', format: 'currency', align: 'right', width: 130, defaultVisible: false },
      { key: 'taxAmount', label: 'Tax / GST (₹)', format: 'currency', align: 'right', width: 120, defaultVisible: false },
      { key: 'approvalStatus', label: 'Approval', format: 'badge', width: 110 },
      { key: 'revisionCount', label: 'Revisions', format: 'number', align: 'right', width: 100, defaultVisible: false },
      { key: 'taxRatePercent', label: 'Tax Rate %', format: 'percent', align: 'right', width: 110, defaultVisible: false },
      { key: 'validUntil', label: 'Valid Until', format: 'date' },
      { key: 'daysToExpiry', label: 'Days Left', format: 'number', align: 'right', defaultVisible: false },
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
    hideSummaryCards: true,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
      { type: 'master', key: 'productId', source: 'products', label: 'Product' },
      { type: 'search', key: 'Search', placeholder: 'Search client, quotation...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text', width: 150 },
      { key: 'quotationDate', label: 'Date', format: 'date', width: 110 },
      { key: 'clientName', label: 'Client', format: 'text', width: 200 },
      { key: 'firstQuotedValue', label: 'First Quote', format: 'currency', align: 'right', width: 135 },
      { key: 'finalQuotedValue', label: 'Final Quote', format: 'currency', align: 'right', width: 135 },
      { key: 'clientCounterValue', label: 'Client Counter Value', format: 'currency', align: 'right', width: 150, defaultVisible: false },
      { key: 'discount', label: 'Discount', format: 'currency', align: 'right', width: 125 },
      { key: 'discountPercent', label: 'Discount %', format: 'percent', align: 'right', width: 110 },
      { key: 'status', label: 'Status', format: 'badge', width: 115 },
      { key: 'orderNo', label: 'Order No', format: 'text', width: 150 },
      { key: 'orderDate', label: 'Order Date', format: 'date', width: 115, defaultVisible: false },
      { key: 'orderValue', label: 'Order Value', format: 'currency', align: 'right', width: 135, defaultVisible: false },
      { key: 'assignedToName', label: 'Assigned To', format: 'text', width: 150 },
    ],
    exportColumns: [
      { key: 'quotationNo', label: 'Source Quote No' },
      { key: 'quotationDate', label: 'Quotation Date', format: 'date' },
      { key: 'clientName', label: 'Client' },
      { key: 'firstQuotedValue', label: 'First Quoted Value', format: 'currency' },
      { key: 'finalQuotedValue', label: 'Final Quoted Value', format: 'currency' },
      { key: 'clientCounterValue', label: 'Client Counter Value', format: 'currency' },
      { key: 'discount', label: 'Discount Amount', format: 'currency' },
      { key: 'discountPercent', label: 'Discount %', format: 'percent' },
      { key: 'marginVerdict', label: 'Margin Concession' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'orderNo', label: 'Order No' },
      { key: 'orderDate', label: 'Order Date', format: 'date' },
      { key: 'orderValue', label: 'Order Value', format: 'currency' },
      { key: 'assignedToName', label: 'Assigned To' },
      { key: 'approvedBy', label: 'Approved By' },
      { key: 'remarks', label: 'Discount Remarks' },
    ],
  },

  'order-book': {
    title: 'Order Register',
    subtitle: 'Confirmed sales orders booked, tax breakdown, order values, and delivery commitments.',
    fetchFn: enhanceOrderBook,
    chart: {
      type: 'bar',
      title: 'Monthly Order Value',
      dataKey: 'months',
      xKey: 'period',
      yKey: 'totalAmount',
      yLabel: 'Order Value',
      valueFormat: 'currency',
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Order Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      {
        type: 'select',
        key: 'status',
        label: 'Status',
        options: [
          { value: '', label: 'All Statuses' },
          { value: 'Draft', label: 'Draft' },
          { value: 'Confirmed', label: 'Confirmed' },
          { value: 'Cancelled', label: 'Cancelled' },
        ],
      },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client...' },
    ],
    columns: [
      { key: 'orderConfirmationNo', label: 'Order No', format: 'text' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'quotationNo', label: 'Quotation No', format: 'text', width: 140 },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'clientPoNo', label: 'Client PO No', format: 'text', defaultVisible: false },
      { key: 'clientPoDate', label: 'Client PO Date', format: 'date', width: 110, defaultVisible: false },
      { key: 'currencyCode', label: 'Currency', format: 'text', width: 90, defaultVisible: false },
      { key: 'subTotal', label: 'Sub Total', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'otherCharges', label: 'Other Charges', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'taxAmount', label: 'Tax Amount', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'paymentTerm', label: 'Payment Term', format: 'text', width: 150 },
      { key: 'expectedDeliveryDate', label: 'Expected Delivery', format: 'date' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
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
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client...' },
      { type: 'boolean', key: 'OverdueOnly', label: 'Overdue Only' },
    ],
    columns: [
      { key: 'orderConfirmationNo', label: 'Order No', format: 'text' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date', defaultVisible: false },
      { key: 'clientName', label: 'Client Name', format: 'text' },
      { key: 'clientPoNo', label: 'Client PO No', format: 'text', width: 130, defaultVisible: false },
      {
        key: 'lines',
        label: 'Products',
        format: 'text',
        formatValue: (val) =>
          Array.isArray(val)
            ? val.map((l) => `${l.productName || l.name} (${l.quantity ?? ''} ${l.uom ?? ''})`.trim()).join(', ')
            : '—',
      },
      { key: 'totalQuantity', label: 'Total Qty', format: 'number', align: 'right' },
      { key: 'totalAmount', label: 'Order Value', format: 'currency', align: 'right' },
      { key: 'paymentTerm', label: 'Payment Term', format: 'text', defaultVisible: false },
      { key: 'deliveryTerms', label: 'Delivery Terms', format: 'text', defaultVisible: false },
      {
        key: 'deliveryCity',
        label: 'City / State',
        format: 'text',
        defaultVisible: false,
        formatValue: (val, row) => [val, row?.deliveryState].filter(Boolean).join(', ') || '—',
      },
      { key: 'expectedDeliveryDate', label: 'Expected Delivery', format: 'date' },
      { key: 'daysLeft', label: 'Days Left', format: 'number', align: 'right' },
      {
        key: 'isOverdue',
        label: 'Overdue',
        format: 'badge',
        formatValue: (val) => (val === true || val === 'Overdue' ? 'Overdue' : 'On Schedule'),
      },
      { key: 'projectStatus', label: 'Project Status', format: 'badge' },
      { key: 'remarks', label: 'Order Remarks', format: 'text', defaultVisible: false },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
  },

  'product-sales': {
    title: 'Sales by Product',
    subtitle: 'Quantity and volume sales breakdown by product family, category, and client.',
    fetchFn: enhanceProductSales,
    chart: {
      type: 'bar',
      title: 'Sales Value by Product',
      xKey: 'productName',
      yKey: 'orderValue',
      yLabel: 'Sales Value',
      valueFormat: 'currency',
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'categoryId', source: 'productCategories', label: 'Category' },
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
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
      { key: 'inquiredQuantity', label: 'Inquired Qty', format: 'number', align: 'right', width: 120, defaultVisible: false },
      { key: 'quotedQuantity', label: 'Quoted Qty', format: 'number', align: 'right', width: 120, defaultVisible: false },
      { key: 'quotedValue', label: 'Quoted Value (₹)', format: 'currency', align: 'right', width: 130, defaultVisible: false },
      { key: 'conversionPercent', label: 'Inquiry-to-Order %', format: 'percent', align: 'right', width: 140, defaultVisible: false },
      { key: 'realizationPercent', label: 'Quote-to-Order %', format: 'percent', align: 'right', width: 140 },
      { key: 'clientCount', label: 'No. of Clients', format: 'number', align: 'right', width: 120 },
      { key: 'lastOrderDate', label: 'Last Order Date', format: 'date', width: 125, defaultVisible: false },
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
      { key: 'clientCount', label: 'No. of Clients', format: 'number' },
      { key: 'lastOrderDate', label: 'Last Order Date', format: 'date' },
    ],
  },

  'tax-summary': {
    title: 'GST & Tax Summary',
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
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
      { type: 'number', key: 'inactiveForMonths', label: 'Inactive (Months)', min: 0, placeholder: 'e.g. 6' },
      { type: 'search', key: 'Search', placeholder: 'Search client code, name...' },
    ],
    columns: [
      { key: 'clientCode', label: 'Client Code', format: 'text', width: 120 },
      { key: 'clientName', label: 'Client Name', format: 'text', width: 220 },
      { key: 'accountOwnerName', label: 'Account Owner', format: 'text', width: 150 },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right', width: 100 },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right', width: 110 },
      { key: 'orders', label: 'Orders', format: 'number', align: 'right', width: 95 },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent', align: 'right', width: 105 },
      { key: 'orderValue', label: 'Lifetime Revenue', format: 'currency', align: 'right', width: 145 },
      { key: 'lastOrderDate', label: 'Last Order Date', format: 'date', width: 125 },
      { key: 'monthsInactive', label: 'Months Inactive', format: 'number', align: 'right', width: 125, defaultVisible: false },
      { key: 'clientGrade', label: 'Client Grade', format: 'badge', width: 115 },
    ],
    exportColumns: [
      { key: 'clientCode', label: 'Client Code' },
      { key: 'clientName', label: 'Client Name' },
      { key: 'accountOwnerName', label: 'Account Owner' },
      { key: 'inquiries', label: 'Inquiries', format: 'number' },
      { key: 'quotations', label: 'Quotations', format: 'number' },
      { key: 'orders', label: 'Orders', format: 'number' },
      { key: 'orderValue', label: 'Lifetime Revenue', format: 'currency' },
      { key: 'wonInquiries', label: 'Won Inquiries', format: 'number' },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent' },
      { key: 'lastInquiryDate', label: 'Last Inquiry Date', format: 'date' },
      { key: 'lastOrderDate', label: 'Last Order Date', format: 'date' },
      { key: 'monthsInactive', label: 'Months Inactive', format: 'number' },
      { key: 'clientGrade', label: 'Client Grade' },
    ],
  },

  // ── People & Scorecards ───────────────────────────────────────────────────
  'salesperson-scorecard': {
    title: 'Salesperson Performance',
    subtitle: 'Individual sales performance metrics, deal closures, conversion rates, active pipeline, and overdue follow-ups.',
    fetchFn: enhanceSalespersonScorecard,
    chart: {
      type: 'bar',
      title: 'Order Value by Salesperson',
      xKey: 'userName',
      yKey: 'orderValue',
      yLabel: 'Order Value',
      valueFormat: 'currency',
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'userName', label: 'Salesperson', format: 'text' },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'meetings', label: 'Meetings', format: 'number', align: 'right', defaultVisible: false },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right' },
      { key: 'quotationsSent', label: 'Quotes Sent', format: 'number', align: 'right', defaultVisible: false },
      { key: 'orders', label: 'Orders', format: 'number', align: 'right' },
      { key: 'orderValue', label: 'Order Value (₹)', format: 'currency', align: 'right' },
      { key: 'averageOrderValue', label: 'Avg Order Value (₹)', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'wonInquiries', label: 'Won', format: 'number', align: 'right' },
      { key: 'lostInquiries', label: 'Lost', format: 'number', align: 'right', defaultVisible: false },
      { key: 'winPercent', label: 'Win %', format: 'percent', align: 'right' },
      { key: 'averageCycleDays', label: 'Avg Cycle Days', format: 'number', align: 'right', defaultVisible: false },
      { key: 'activeDeals', label: 'Active Deals (now)', format: 'number', align: 'right' },
      { key: 'pipelineValue', label: 'Pipeline Value (now)', format: 'currency', align: 'right' },
      { key: 'averageDiscountPercent', label: 'Avg Discount %', format: 'percent', align: 'right', defaultVisible: false },
      { key: 'overdueFollowUps', label: 'Overdue Follow-ups (now)', format: 'number', align: 'right' },
    ],
    exportColumns: [
      { key: 'userName', label: 'Salesperson' },
      { key: 'inquiries', label: 'Inquiries', format: 'number' },
      { key: 'meetings', label: 'Meetings', format: 'number' },
      { key: 'quotations', label: 'Quotations', format: 'number' },
      { key: 'quotationsSent', label: 'Quotations Sent', format: 'number' },
      { key: 'orders', label: 'Orders', format: 'number' },
      { key: 'orderValue', label: 'Order Value', format: 'currency' },
      { key: 'averageOrderValue', label: 'Avg Order Value', format: 'currency' },
      { key: 'wonInquiries', label: 'Won', format: 'number' },
      { key: 'lostInquiries', label: 'Lost', format: 'number' },
      { key: 'winPercent', label: 'Win %', format: 'percent' },
      { key: 'averageCycleDays', label: 'Avg Cycle Days', format: 'number' },
      { key: 'activeDeals', label: 'Active Deals (now)', format: 'number' },
      { key: 'pipelineValue', label: 'Pipeline Value (now)', format: 'currency' },
      { key: 'averageDiscountPercent', label: 'Avg Discount %', format: 'percent' },
      { key: 'overdueFollowUps', label: 'Overdue Follow-ups (now)', format: 'number' },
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
    filters: [
      { type: 'master', key: 'moduleId', source: 'modules', label: 'Module' },
      { type: 'master', key: 'userId', source: 'users', label: 'Pending With User' },
      { type: 'master', key: 'roleId', source: 'roles', label: 'Pending With Role' },
      { type: 'number', key: 'minDaysPending', label: 'Min Days Pending', min: 0, placeholder: 'e.g. 3' },
      {
        type: 'select',
        key: 'Source',
        label: 'Source',
        options: [
          { value: '', label: 'All Sources' },
          { value: 'Approval', label: 'Approvals' },
          { value: 'WorkQueue', label: 'Work Queue' },
        ],
      },
      { type: 'boolean', key: 'mine', label: 'My Items Only' },
      { type: 'search', key: 'Search', placeholder: 'Search ref no, title, pending with...' },
    ],
    columns: [
      { key: 'reference', label: 'Reference No', format: 'text', width: 140 },
      { key: 'source', label: 'Source', format: 'badge', width: 110 },
      { key: 'moduleName', label: 'Module', format: 'badge', width: 130 },
      { key: 'approvalType', label: 'Approval Type', format: 'text', width: 140, defaultVisible: false },
      { key: 'referenceType', label: 'Ref Type', format: 'text', width: 110, defaultVisible: false },
      { key: 'title', label: 'Title', format: 'text', width: 240 },
      { key: 'description', label: 'Description', format: 'text', width: 240, defaultVisible: false },
      { key: 'amount', label: 'Amount', format: 'currency', align: 'right', width: 120 },
      { key: 'initiatedByName', label: 'Initiated By', format: 'text', width: 140 },
      { key: 'initiatedOn', label: 'Initiated On', format: 'date', width: 110 },
      { key: 'pendingWith', label: 'Pending With', format: 'text', width: 140 },
      { key: 'dueDate', label: 'Due Date', format: 'date', width: 110, defaultVisible: false },
      { key: 'daysPending', label: 'Days Pending', format: 'number', align: 'right', width: 110 },
      {
        key: 'isOverdue',
        label: 'Overdue',
        format: 'badge',
        defaultVisible: false,
        formatValue: (val) => (val ? 'Overdue' : 'On Schedule'),
        width: 110,
      },
      {
        key: 'actionUrl',
        label: 'Action Link',
        format: 'link',
        getHref: (row) => row?.actionUrl || '',
        formatValue: (val) => (val ? 'Open' : '—'),
        width: 100,
      },
    ],
  },

  'approval-history': {
    title: 'Approval History & Turnaround',
    subtitle: 'Approved / rejected requests with approver, delegation, comments, and turnaround hours.',
    fetchFn: reportService.getApprovalHistory,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Action Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'moduleId', source: 'modules', label: 'Module' },
      { type: 'master', key: 'approverUserId', source: 'users', label: 'Approver' },
      {
        type: 'select',
        key: 'status',
        label: 'Decision',
        options: [
          { value: '', label: 'All Decisions' },
          { value: 3, label: 'Approved' },
          { value: 4, label: 'Rejected' },
        ],
      },
      { type: 'boolean', key: 'isAutoApproved', label: 'Auto Approved Only' },
      { type: 'search', key: 'Search', placeholder: 'Search doc no, approver...' },
    ],
    columns: [
      { key: 'reference', label: 'Reference No', format: 'text' },
      { key: 'moduleName', label: 'Module', format: 'badge' },
      { key: 'approvalType', label: 'Approval Type', format: 'text', defaultVisible: false },
      { key: 'amount', label: 'Amount', format: 'currency', align: 'right' },
      { key: 'initiatedByName', label: 'Initiated By', format: 'text' },
      { key: 'initiatedOn', label: 'Initiated On', format: 'date', width: 120, defaultVisible: false },
      { key: 'actionedByName', label: 'Actioned By', format: 'text' },
      { key: 'actionedOnBehalfOfName', label: 'On Behalf Of', format: 'text', defaultVisible: false },
      { key: 'actionedOn', label: 'Actioned On', format: 'date', width: 120 },
      {
        key: 'status',
        label: 'Decision',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      {
        key: 'isAutoApproved',
        label: 'Auto Approved',
        format: 'badge',
        defaultVisible: false,
        formatValue: (val) => (val ? 'Yes' : 'No'),
      },
      { key: 'hoursTaken', label: 'Hours Taken', format: 'number', align: 'right', width: 120 },
      { key: 'comments', label: 'Comments', format: 'text' },
      {
        key: 'isDocumentVerified',
        label: 'Doc Verified',
        format: 'badge',
        formatValue: (val) => (val ? 'Yes' : 'No'),
      },
      { key: 'documentVerifiedByName', label: 'Verified By', format: 'text' },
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
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
      { type: 'search', key: 'Search', placeholder: 'Search client code, company...' },
      { type: 'boolean', key: 'missingGst', label: 'Missing GST' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'clientCode', label: 'Client Code', format: 'text', width: 120 },
      { key: 'clientName', label: 'Company / Client', format: 'text', width: 210 },
      { key: 'city', label: 'City', format: 'text', width: 120 },
      { key: 'state', label: 'State', format: 'text', width: 120 },
      { key: 'gstNo', label: 'GST No', format: 'text', width: 150 },
      { key: 'primaryContactName', label: 'Primary Contact', format: 'text', width: 150 },
      { key: 'primaryContactEmail', label: 'Email', format: 'text', width: 180 },
      { key: 'primaryContactPhone', label: 'Phone', format: 'text', width: 130 },
      {
        key: 'paymentTerms',
        label: 'Payment Terms',
        format: 'text',
        width: 160,
        formatValue: (v) => (Array.isArray(v) ? v.join(', ') : v),
      },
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
    subtitle: 'Vendor qualification status, PAN/GST/MSME compliance, and bank account verification.',
    fetchFn: reportService.getVendorCompliance,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search vendor code, name...' },
      {
        type: 'select',
        key: 'approvalStatus',
        label: 'Approval Status',
        options: [
          { value: '', label: 'All Statuses' },
          { value: 1, label: 'Draft' },
          { value: 2, label: 'Pending' },
          { value: 3, label: 'Approved' },
          { value: 4, label: 'Rejected' },
        ],
      },
      { type: 'boolean', key: 'BankVerified', label: 'Bank Verified' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'vendorCode', label: 'Vendor Code', format: 'text' },
      { key: 'vendorName', label: 'Vendor Name', format: 'text' },
      { key: 'vendorCategory', label: 'Category', format: 'text' },
      { key: 'contactPersonName', label: 'Contact Person', format: 'text' },
      { key: 'phoneNo', label: 'Phone', format: 'text' },
      { key: 'email', label: 'Email', format: 'text' },
      {
        key: 'city',
        label: 'City / State',
        format: 'text',
        formatValue: (val, row) => [val, row?.state].filter(Boolean).join(', ') || '—',
      },
      { key: 'gstNo', label: 'GST No', format: 'text' },
      { key: 'panNo', label: 'PAN No', format: 'text' },
      { key: 'msmeType', label: 'MSME Type', format: 'text' },
      {
        key: 'latestApprovalStatus',
        label: 'Approval Status',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      {
        key: 'activeBankAccounts',
        label: 'Bank Accounts',
        format: 'text',
        formatValue: (val, row) =>
          val !== undefined && val !== null
            ? `${val} (${row?.bankAccountsWithProof ?? 0} w/ proof)`
            : '—',
      },
      {
        key: 'bankVerified',
        label: 'Bank Verified',
        format: 'badge',
        formatValue: (val) => (val ? 'Yes' : 'No'),
      },
      {
        key: 'kycComplete',
        label: 'KYC Complete',
        format: 'badge',
        formatValue: (val) => (val ? 'Yes' : 'No'),
      },
      { key: 'lastUpdatedOn', label: 'Last Updated On', format: 'date' },
      {
        key: 'isActive',
        label: 'Active',
        format: 'badge',
        formatValue: (val) => (val ? 'Yes' : 'No'),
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
      { type: 'master', key: 'categoryId', source: 'productCategories', label: 'Category' },
      { type: 'master', key: 'materialId', source: 'materials', label: 'Material' },
      { type: 'master', key: 'standardId', source: 'standards', label: 'Standard' },
      { type: 'search', key: 'Search', placeholder: 'Search product code, name...' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'productCode', label: 'Product Code', format: 'text', width: 135 },
      { key: 'productName', label: 'Product Name', format: 'text', width: 220 },
      { key: 'category', label: 'Category', format: 'text', width: 140 },
      { key: 'primaryStandard', label: 'Standard', format: 'text', width: 130 },
      { key: 'material', label: 'Material', format: 'text', width: 130 },
      { key: 'finishType', label: 'Finish', format: 'text', width: 120 },
      { key: 'uom', label: 'UoM', format: 'text', width: 85 },
      { key: 'variantCount', label: 'Variant Count', format: 'number', align: 'right', width: 120 },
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
      { key: 'uom', label: 'UoM' },
      { key: 'variantCount', label: 'Variant Count', format: 'number' },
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

  // ── New Reports (Reports.md §3.15–3.19) ───────────────────────────────────
  'quotation-expiry': {
    title: 'Quotation Expiry Alert',
    subtitle: 'Open quotations whose validity ends within the next N days, sorted soonest first.',
    fetchFn: fetchQuotationExpiry,
    filters: [
      {
        type: 'segmented',
        key: 'expiringInDays',
        label: 'Expiring Within',
        defaultValue: '30',
        options: [
          { value: '7', label: '7 Days' },
          { value: '15', label: '15 Days' },
          { value: '30', label: '30 Days' },
        ],
      },
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
      { type: 'search', key: 'Search', placeholder: 'Search quote no, client...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text' },
      { key: 'revisionNo', label: 'Rev', format: 'number', align: 'right', defaultVisible: false },
      { key: 'quotationDate', label: 'Quote Date', format: 'date', defaultVisible: false },
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text' },
      { key: 'clientName', label: 'Client Name', format: 'text' },
      { key: 'contactPersonName', label: 'Contact Person', format: 'text', defaultVisible: false },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'currencyCode', label: 'Currency', format: 'text', defaultVisible: false },
      { key: 'validUntil', label: 'Valid Until', format: 'date' },
      {
        key: 'daysToExpiry',
        label: 'Days to Expiry',
        format: 'badge',
        badgeVariant: (val) => {
          const n = Number(val);
          if (!Number.isFinite(n)) return 'neutral';
          if (n <= 3) return 'rejected';
          if (n <= 7) return 'pending';
          return 'active';
        },
      },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'negotiationCount', label: 'Negotiations', format: 'number', align: 'right', defaultVisible: false },
      { key: 'emailsSent', label: 'Emails Sent', format: 'number', align: 'right' },
      { key: 'lastEmailSentOn', label: 'Last Email On', format: 'date', defaultVisible: false },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
  },

  'monthly-mis': {
    title: 'Monthly Sales MIS',
    subtitle: 'Month-by-month inquiries, quotations, orders, revenue, conversion %, and MoM growth.',
    fetchFn: fetchMonthlyMis,
    chart: {
      type: 'line',
      title: 'Quoted Value vs Order Value',
      xKey: 'periodLabel',
      valueFormat: 'currency',
      series: [
        { key: 'quotedValue', label: 'Quoted Value', color: '#2563eb' },
        { key: 'orderTotalAmount', label: 'Order Value', color: '#16a34a' },
      ],
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'assignedToUserId', source: 'users', label: 'Salesperson' },
    ],
    columns: [
      { key: 'periodLabel', label: 'Month', format: 'text' },
      { key: 'inquiriesReceived', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'quotationsIssued', label: 'Quotes Issued', format: 'number', align: 'right' },
      { key: 'quotedValue', label: 'Quoted Value (₹)', format: 'currency', align: 'right' },
      { key: 'ordersBooked', label: 'Orders Booked', format: 'number', align: 'right' },
      { key: 'orderSubTotal', label: 'Order Sub Total', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'orderTaxAmount', label: 'Tax Amount', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'orderTotalAmount', label: 'Total Order Value', format: 'currency', align: 'right' },
      { key: 'averageOrderValue', label: 'Avg Order Value', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'conversionPercent', label: 'Conversion %', format: 'percent', align: 'right' },
      { key: 'lostDeals', label: 'Lost Deals', format: 'number', align: 'right', defaultVisible: false },
      { key: 'lostValue', label: 'Lost Value', format: 'currency', align: 'right', defaultVisible: false },
      { key: 'cancelledOrders', label: 'Cancelled Orders', format: 'number', align: 'right', defaultVisible: false },
      {
        key: 'growthPercent',
        label: 'MoM Growth %',
        format: 'badge',
        formatValue: (val) => {
          if (val === null || val === undefined || val === '') return '—';
          const n = Number(val);
          if (!Number.isFinite(n)) return String(val);
          return `${n >= 0 ? '▲' : '▼'} ${n}%`;
        },
        badgeVariant: (val) => {
          const n = Number(val);
          if (!Number.isFinite(n)) return 'neutral';
          return n >= 0 ? 'active' : 'rejected';
        },
      },
    ],
  },

  'dormant-clients': {
    title: 'Dormant Clients',
    subtitle: 'Clients with no orders for the selected inactivity window, sorted longest inactive first.',
    fetchFn: fetchDormantClients,
    filters: [
      {
        type: 'segmented',
        key: 'inactiveForMonths',
        label: 'Inactive For',
        defaultValue: '6',
        options: [
          { value: '3', label: '3+ Months' },
          { value: '6', label: '6+ Months' },
          { value: '12', label: '12+ Months' },
        ],
      },
      { type: 'master', key: 'regionId', source: 'regions', label: 'Region' },
      { type: 'master', key: 'accountOwnerUserId', source: 'users', label: 'Account Owner' },
      { type: 'search', key: 'Search', placeholder: 'Search client code, name...' },
    ],
    columns: [
      { key: 'clientName', label: 'Client Name', format: 'text' },
      { key: 'clientCode', label: 'Client Code', format: 'text' },
      { key: 'gstNo', label: 'GST No', format: 'text', defaultVisible: false },
      { key: 'primaryContactName', label: 'Primary Contact', format: 'text', defaultVisible: false },
      { key: 'primaryContactPhone', label: 'Phone', format: 'phone' },
      { key: 'primaryContactEmail', label: 'Email', format: 'email' },
      {
        key: 'city',
        label: 'City / State',
        format: 'text',
        defaultVisible: false,
        formatValue: (val, row) => [val, row?.state].filter(Boolean).join(', ') || '—',
      },
      { key: 'lastInquiryDate', label: 'Last Inquiry', format: 'date', defaultVisible: false },
      { key: 'lastOrderDate', label: 'Last Order', format: 'date' },
      { key: 'monthsInactive', label: 'Months Inactive', format: 'number', align: 'right' },
      { key: 'lifetimeInquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'lifetimeOrders', label: 'Orders', format: 'number', align: 'right' },
      { key: 'lifetimeRevenue', label: 'Lifetime Revenue', format: 'currency', align: 'right' },
      { key: 'winPercent', label: 'Win %', format: 'percent', align: 'right', defaultVisible: false },
      { key: 'accountOwnerName', label: 'Account Owner', format: 'text' },
    ],
  },

  'sales-activity': {
    title: 'Sales Activity & Meeting Log',
    subtitle: 'Chronological log of inquiry activities, quotation negotiations, deal negotiations, and meetings.',
    fetchFn: reportService.getSalesActivity,
    summaryFilter: {
      key: 'source',
      resolveValue: (item) => {
        const lbl = String(item?.label || '').toLowerCase();
        if (lbl.includes('inquiry')) return 'InquiryActivity';
        if (lbl.includes('quotation') && lbl.includes('negotiation')) return 'QuotationNegotiation';
        if (lbl.includes('quotation')) return 'QuotationActivity';
        if (lbl.includes('deal')) return 'DealNegotiation';
        if (lbl.includes('meeting')) return 'Meeting';
        return null;
      },
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Activity Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'master', key: 'userId', source: 'users', label: 'User' },
      { type: 'master', key: 'clientId', source: 'clients', label: 'Client' },
      {
        type: 'select',
        key: 'source',
        label: 'Source',
        options: [
          { value: '', label: 'All Sources' },
          { value: 'InquiryActivity', label: 'Inquiry Activity' },
          { value: 'QuotationActivity', label: 'Quotation Activity' },
          { value: 'Meeting', label: 'Meeting' },
          { value: 'DealNegotiation', label: 'Deal Negotiation' },
          { value: 'QuotationNegotiation', label: 'Quotation Negotiation' },
        ],
      },
    ],
    columns: [
      { key: 'activityOn', label: 'Activity Date & Time', format: 'datetime' },
      { key: 'source', label: 'Source', format: 'badge' },
      { key: 'activityType', label: 'Activity Type', format: 'text', defaultVisible: false },
      { key: 'mode', label: 'Mode', format: 'text', defaultVisible: false },
      { key: 'userName', label: 'Salesperson', format: 'text' },
      { key: 'clientName', label: 'Client Name', format: 'text' },
      { key: 'contactPersonName', label: 'Contact Person', format: 'text', defaultVisible: false },
      { key: 'documentType', label: 'Doc Type', format: 'badge' },
      { key: 'documentNo', label: 'Document No', format: 'text' },
      { key: 'subject', label: 'Subject', format: 'text' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'durationMinutes', label: 'Duration (mins)', format: 'number', align: 'right', defaultVisible: false },
      { key: 'location', label: 'Location', format: 'text', defaultVisible: false },
      {
        key: 'comments',
        label: 'Outcome / Comments',
        format: 'text',
        formatValue: (v) => stripHtml(v),
      },
    ],
  },

  'sales-cycle': {
    title: 'Sales Cycle Duration',
    subtitle: 'Stage-by-stage days from Inquiry to Deal, Quotation, and Confirmed Order.',
    fetchFn: reportService.getSalesCycle,
    chart: {
      type: 'stackedBar',
      title: 'Sales Cycle Stage Breakdown (Days)',
      xKey: 'groupName',
      valueFormat: 'number',
      series: [
        { key: 'averageInquiryToDealDays', label: 'Inq → Deal', color: '#2563eb' },
        { key: 'averageDealToQuotationDays', label: 'Deal → Quote', color: '#d97706' },
        { key: 'averageQuotationToOrderDays', label: 'Quote → Order', color: '#16a34a' },
      ],
    },
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Order Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      {
        type: 'segmented',
        key: 'groupBy',
        label: 'Group By',
        defaultValue: 'Salesperson',
        options: [
          { value: 'Salesperson', label: 'Salesperson' },
          { value: 'LeadSource', label: 'Lead Source' },
          { value: 'Region', label: 'Region' },
          { value: 'Category', label: 'Category' },
        ],
      },
    ],
    columns: [
      { key: 'groupName', label: 'Group', format: 'text' },
      { key: 'ordersWon', label: 'Orders Won', format: 'number', align: 'right' },
      { key: 'orderValue', label: 'Order Value (₹)', format: 'currency', align: 'right' },
      { key: 'averageInquiryToDealDays', label: 'Inq → Deal (Days)', format: 'number', align: 'right' },
      { key: 'averageDealToQuotationDays', label: 'Deal → Quote (Days)', format: 'number', align: 'right' },
      { key: 'averageQuotationToOrderDays', label: 'Quote → Order (Days)', format: 'number', align: 'right' },
      { key: 'averageTotalCycleDays', label: 'Avg Total Cycle', format: 'number', align: 'right' },
      { key: 'fastestCycleDays', label: 'Fastest (Days)', format: 'number', align: 'right', defaultVisible: false },
      { key: 'slowestCycleDays', label: 'Slowest (Days)', format: 'number', align: 'right', defaultVisible: false },
      { key: 'averageNegotiationRounds', label: 'Avg Negotiations', format: 'number', align: 'right' },
      { key: 'averageRevisionsPerQuote', label: 'Avg Quote Revisions', format: 'number', align: 'right', defaultVisible: false },
      { key: 'winPercent', label: 'Win %', format: 'percent', align: 'right' },
    ],
  },
};
