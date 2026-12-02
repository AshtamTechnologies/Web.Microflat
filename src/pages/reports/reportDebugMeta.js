/**
 * src/pages/reports/reportDebugMeta.js
 * Temporary QA/Testing helper showing whether each report & column comes from
 * a Direct API, Merged APIs, or Frontend Calculation.
 *
 * Set SHOW_REPORT_DEBUG_BADGES = false (or remove this file) after testing.
 */

export const SHOW_REPORT_DEBUG_BADGES = false;
export const SHOW_FRONTEND_CALC_FIELDS = false;

const FRONTEND_CALC_KEYS = new Set([
  'daysSinceInquiry',
  'urgencyLevel',
  'concessionPercent',
  'taxRatePercent',
  'processingLeadTimeDays',
  'isOverdue',
  'dispatchUrgency',
  'dispatchRiskFlag',
  'conversionPercent',
  'realizationPercent',
  'aov',
  'quoteToOrderPercent',
  'phaseProgress',
  'phaseCompletionPercent',
  'costOverrun',
  'costOverrunPercent',
  'marginVariance',
  'marginConcessionVerdict',
  'orderWon',
  'avgRevenuePerOrder',
  'outcome',
  'queueStatus',
  'slaStatus',
]);

const MERGED_COLUMN_SOURCES = {
  'quotation-discount-order-realization': {
    quotationNo: 'API: quotation-register / price-discount',
    clientName: 'API: quotation-register',
    firstQuotedValue: 'API: price-discount',
    finalQuotedValue: 'API: price-discount',
    discountPercent: 'API: price-discount',
    orderWon: 'Frontend Calc (order match)',
    bookedOrderNo: 'API: order-book',
    orderValue: 'API: order-book',
    marginConcessionVerdict: 'Frontend Calc',
    marginVariance: 'Frontend Calc',
  },
  'inquiry-deal-pipeline': {
    inquiryNo: 'API: inquiry-register',
    clientName: 'API: inquiry-register',
    inquiryDate: 'API: inquiry-register',
    inquiryStatus: 'API: inquiry-register',
    dealNo: 'API: deal-pipeline',
    expectedValue: 'API: deal-pipeline',
    negotiatedValue: 'API: deal-pipeline',
    dealStatus: 'API: deal-pipeline',
    assignedToName: 'API: deal-pipeline / inquiry-register',
    concessionPercent: 'Frontend Calc',
  },
  'customer-360-commercial-master': {
    clientCode: 'API: client-directory',
    companyName: 'API: client-directory',
    gstNo: 'API: client-directory',
    region: 'API: client-directory',
    primaryPhone: 'API: client-directory',
    inquiries: 'API: client-business',
    quotes: 'API: client-business',
    ordersWon: 'API: client-business',
    winPercent: 'API: client-business',
    totalLifetimeRevenue: 'API: client-business',
    avgRevenuePerOrder: 'Frontend Calc',
  },
  'project-progress-profitability': {
    projectCode: 'API: project-status',
    projectName: 'API: project-status',
    clientName: 'API: project-status',
    orderConfirmationNo: 'API: project-status',
    currentPhase: 'API: project-status',
    delayDays: 'API: project-status',
    budgetedCost: 'API: project-cost',
    actualCost: 'API: project-cost',
    costOverrun: 'Frontend Calc / project-cost',
    realizedMarginPercent: 'API: project-cost',
    costOverrunPercent: 'Frontend Calc',
    status: 'API: project-status',
  },
  'dispatch-manufacturing-risk': {
    orderConfirmationNo: 'API: pending-delivery',
    clientName: 'API: pending-delivery',
    committedDeliveryDate: 'API: pending-delivery',
    daysLeft: 'API: pending-delivery',
    shopFloorPhase: 'API: project-status',
    milestoneDelay: 'API: project-status',
    dispatchRiskFlag: 'Frontend Calc / pending-delivery',
    dispatchUrgency: 'Frontend Calc',
  },
  'sales-leadership-pipeline': {
    salesperson: 'API: salesperson-scorecard',
    inquiries: 'API: salesperson-scorecard',
    quotations: 'API: salesperson-scorecard',
    orders: 'API: salesperson-scorecard',
    winPercent: 'API: salesperson-scorecard',
    orderValue: 'API: salesperson-scorecard',
    activeDeals: 'Frontend Calc (deal-pipeline)',
    pipelineValue: 'Frontend Calc (deal-pipeline)',
    aov: 'Frontend Calc',
  },
  'product-portfolio-sales': {
    productCode: 'API: product-catalogue',
    productName: 'API: product-catalogue',
    category: 'API: product-catalogue',
    material: 'API: product-catalogue',
    isActive: 'API: product-catalogue',
    orderedQuantity: 'API: product-sales',
    orderValue: 'API: product-sales',
    averageRate: 'API: product-sales',
  },
  'follow-up-pipeline-outcome': {
    documentNo: 'API: pending-follow-up',
    clientName: 'API: pending-follow-up',
    followUpAgingDays: 'API: pending-follow-up',
    outcome: 'Frontend Calc (lost / quotes)',
    linkedQuoteOrderNo: 'API: quotation-register',
    lossReason: 'API: lost-business',
    urgencyLevel: 'Frontend Calc',
  },
  'sales-funnel': {
    conversionPercent: 'API: sales-funnel',
    statusBreakdown: 'Frontend Calc (byStatus)',
  },
  'sales-funnel-lead-channel': {
    reportType: 'Frontend Tag (Funnel / Channel)',
    dimension: 'API: sales-funnel / lead-source-performance',
    count: 'API: sales-funnel / lead-source-performance',
    value: 'API: sales-funnel / lead-source-performance',
    conversionPercent: 'API: sales-funnel / lead-source-performance',
  },
  'approvals-governance-audit': {
    moduleName: 'API: pending-approvals / approval-history',
    reference: 'API: pending-approvals / approval-history',
    initiatedByName: 'API: pending-approvals / approval-history',
    pendingWith: 'API: pending-approvals',
    queueStatus: 'Frontend Tag (Pending / Completed)',
    decision: 'API: approval-history',
    actionedByName: 'API: approval-history',
    actionedOn: 'API: approval-history',
    hoursTaken: 'API: approval-history',
    comments: 'API: approval-history',
    slaStatus: 'Frontend Calc',
  },
};

export const REPORT_DEBUG_META = {
  // Merged reports
  'quotation-discount-order-realization': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['price-discount', 'quotation-register', 'order-book'],
  },
  'inquiry-deal-pipeline': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['inquiry-register', 'deal-pipeline'],
  },
  'customer-360-commercial-master': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['client-directory', 'client-business'],
  },
  'project-progress-profitability': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['project-status', 'project-cost'],
  },
  'dispatch-manufacturing-risk': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['pending-delivery', 'project-status'],
  },
  'sales-leadership-pipeline': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['salesperson-scorecard', 'deal-pipeline'],
  },
  'product-portfolio-sales': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: false,
    sources: ['product-catalogue', 'product-sales'],
  },
  'follow-up-pipeline-outcome': {
    mode: 'Merged (Frontend JOIN)',
    hasFrontendCalc: true,
    sources: ['pending-follow-up', 'lost-business', 'quotation-register'],
  },
  'sales-funnel-lead-channel': {
    mode: 'Merged (Combined)',
    hasFrontendCalc: false,
    sources: ['sales-funnel', 'lead-source-performance'],
  },
  'approvals-governance-audit': {
    mode: 'Merged (Combined)',
    hasFrontendCalc: true,
    sources: ['pending-approvals', 'approval-history'],
  },

  // Standalone / Direct API reports
  'inquiry-register': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['inquiry-register'] },
  'pending-follow-up': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['pending-follow-up'] },
  'sales-funnel': { mode: 'Direct API', hasFrontendCalc: false, sources: ['sales-funnel'] },
  'lost-business': { mode: 'Direct API', hasFrontendCalc: false, sources: ['lost-business'] },
  'lead-source-performance': { mode: 'Direct API', hasFrontendCalc: false, sources: ['lead-source-performance'] },
  'deal-pipeline': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['deal-pipeline'] },
  'quotation-register': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['quotation-register'] },
  'price-discount': { mode: 'Direct API', hasFrontendCalc: false, sources: ['price-discount'] },
  'order-book': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['order-book'] },
  'pending-delivery': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['pending-delivery'] },
  'product-sales': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['product-sales'] },
  'tax-summary': { mode: 'Direct API', hasFrontendCalc: false, sources: ['tax-summary'] },
  'client-business': { mode: 'Direct API', hasFrontendCalc: false, sources: ['client-business'] },
  'salesperson-scorecard': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['salesperson-scorecard'] },
  'project-status': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['project-status'] },
  'project-cost': { mode: 'Direct API + Frontend Calc', hasFrontendCalc: true, sources: ['project-cost'] },
  'pending-approvals': { mode: 'Direct API', hasFrontendCalc: false, sources: ['pending-approvals'] },
  'approval-history': { mode: 'Direct API', hasFrontendCalc: false, sources: ['approval-history'] },
  'client-directory': { mode: 'Direct API', hasFrontendCalc: false, sources: ['client-directory'] },
  'vendor-compliance': { mode: 'Direct API', hasFrontendCalc: false, sources: ['vendor-compliance'] },
  'product-catalogue': { mode: 'Direct API', hasFrontendCalc: false, sources: ['product-catalogue'] },
};

export function isFrontendOnlyField(slug, colKey) {
  if (!colKey) return false;

  // Backend-provided conversionPercent on sales-funnel & lead-source-performance
  if (
    colKey === 'conversionPercent' &&
    (slug === 'sales-funnel' || slug === 'lead-source-performance' || slug === 'sales-funnel-lead-channel')
  ) {
    return false;
  }

  const mergedMap = MERGED_COLUMN_SOURCES[slug];
  if (mergedMap && mergedMap[colKey]) {
    return mergedMap[colKey].startsWith('Frontend');
  }

  return FRONTEND_CALC_KEYS.has(colKey);
}

export function getReportDebugMeta(slug) {
  return REPORT_DEBUG_META[slug] || null;
}

export function getColumnSourceLabel(slug, colKey) {
  if (!SHOW_REPORT_DEBUG_BADGES || !slug || !colKey || colKey === '__actions' || colKey === 'actions') {
    return null;
  }

  const mergedMap = MERGED_COLUMN_SOURCES[slug];
  if (mergedMap && mergedMap[colKey]) {
    return mergedMap[colKey];
  }

  if (FRONTEND_CALC_KEYS.has(colKey)) {
    return 'Frontend Calc';
  }

  const meta = REPORT_DEBUG_META[slug];
  if (meta?.sources?.length === 1) {
    return `API: ${meta.sources[0]}`;
  }

  return null;
}
