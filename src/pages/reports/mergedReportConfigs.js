import { reportService } from '../../services';

const PAGE_SIZE = 100;
const MAX_PAGES = 10000;

function findValue(source, keys) {
  if (!source) return undefined;
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null && source[key] !== '') {
      return source[key];
    }
  }
  return undefined;
}

function findNumber(source, keys) {
  const value = findValue(source, keys);
  if (value === undefined) return undefined;
  const number = Number(String(value).replace(/[₹,%\s,]/g, ''));
  return Number.isFinite(number) ? number : undefined;
}

function normalizeKey(value) {
  return value === undefined || value === null
    ? ''
    : String(value).trim().toLowerCase();
}

function pickKey(row, keys) {
  return normalizeKey(findValue(row, keys));
}

function readPage(response) {
  if (Array.isArray(response)) {
    return { rows: response, totalCount: null, totalPages: null, pageSize: null };
  }

  let payload = response;
  if (payload?.items && !Array.isArray(payload.items) && typeof payload.items === 'object') {
    payload = payload.items;
  }

  const rows = Array.isArray(payload?.items)
    ? payload.items
    : Array.isArray(payload?.Items)
      ? payload.Items
      : Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload?.Data)
          ? payload.Data
          : null;

  if (!rows) {
    throw new Error('The reports API returned an unsupported response shape.');
  }

  const totalCount = Number(payload.totalCount ?? payload.TotalCount ?? response?.totalCount ?? response?.TotalCount);
  const totalPages = Number(payload.totalPages ?? payload.TotalPages ?? response?.totalPages ?? response?.TotalPages);
  const pageSize = Number(payload.pageSize ?? payload.PageSize ?? response?.pageSize ?? response?.PageSize);

  return {
    rows,
    totalCount: Number.isFinite(totalCount) ? totalCount : null,
    totalPages: Number.isFinite(totalPages) ? totalPages : null,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? pageSize : null,
  };
}

async function fetchAllRows(fetchFn, filters = {}) {
  const cleanFilters = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const response = await fetchFn({ ...cleanFilters, PageNumber: 1, PageSize: PAGE_SIZE });
  const firstPage = readPage(response);

  if (Array.isArray(response)) return response;

  const pageSize = firstPage.pageSize || PAGE_SIZE;
  const pageCount = firstPage.totalPages ||
    (firstPage.totalCount !== null ? Math.ceil(firstPage.totalCount / pageSize) : null);

  if (pageCount !== null) {
    if (pageCount > MAX_PAGES) throw new Error('The reports API returned an invalid page count.');
    if (pageCount <= 1) return firstPage.rows;

    const remaining = await Promise.all(
      Array.from({ length: pageCount - 1 }, (_, index) =>
        fetchFn({ ...cleanFilters, PageNumber: index + 2, PageSize: PAGE_SIZE })
      )
    );
    return firstPage.rows.concat(...remaining.map((page) => readPage(page).rows));
  }

  const rows = [...firstPage.rows];
  let pageNumber = 2;
  let lastPageSize = firstPage.rows.length;
  while (lastPageSize >= pageSize) {
    if (pageNumber > MAX_PAGES) throw new Error('The reports API did not provide a finite page count.');
    const nextPage = readPage(
      await fetchFn({ ...cleanFilters, PageNumber: pageNumber, PageSize: PAGE_SIZE })
    );
    rows.push(...nextPage.rows);
    lastPageSize = nextPage.rows.length;
    pageNumber += 1;
  }
  return rows;
}

async function fetchSources(sources, filters) {
  const sourceParams = filters?._sourceParams;
  const entries = await Promise.all(
    Object.entries(sources).map(async ([name, fetchFn]) =>
      [name, await fetchAllRows(
        fetchFn,
        sourceParams ? (sourceParams[name] || {}) : (
          filters && typeof filters === 'object'
            ? Object.fromEntries(Object.entries(filters).filter(([key]) => key !== '_sourceParams'))
            : {}
        )
      )]
    )
  );
  return Object.fromEntries(entries);
}

const GLOBAL_SEARCH_KEYS = [
  'clientName', 'companyName', 'projectCode', 'projectName',
  'orderConfirmationNo', 'quotationNo', 'inquiryNo', 'dealNo',
  'documentNo', 'reference', 'productCode', 'productName',
  'salesperson', 'assignedToName', 'currentPhase', 'shopFloorPhase',
  'lossReason', 'comments',
];

const SEARCH_SKIP_KEYS = new Set([
  'id', 'moduleId', 'referenceId', 'assignedToUserId', 'clientId', 'vendorId', 'productId',
  'projectId', 'dealId', 'inquiryId', 'quotationId', 'orderId', 'userId', 'companyId',
  'initiatedBy', 'pendingWithUserId', 'pendingWithRoleId', 'approverUserId', 'approverRoleId',
  'actionedBy', 'actionedOnBehalfOf', '_sourceParams',
]);

function applyGlobalSearch(rows, search) {
  const query = String(search || '').trim().toLowerCase();
  if (!query) return rows;
  return rows.filter((row) =>
    GLOBAL_SEARCH_KEYS.some((key) =>
      String(row?.[key] ?? '').toLowerCase().includes(query)
    ) ||
    Object.entries(row || {}).some(([key, value]) =>
      !SEARCH_SKIP_KEYS.has(key) && String(value ?? '').toLowerCase().includes(query)
    )
  );
}

function applyReportFilters(rows, filters, filterRows) {
  let filtered = applyGlobalSearch(rows, filters?.Search);

  const textMatches = (row, key, filterKey) => {
    const expected = filters?.[filterKey];
    return !expected || String(row?.[key] ?? '').toLowerCase() === String(expected).toLowerCase();
  };

  filtered = filtered.filter((row) =>
    textMatches(row, 'outcome', 'Outcome') &&
    textMatches(row, 'urgencyLevel', 'Urgency') &&
    textMatches(row, 'orderWon', 'OrderWon') &&
    textMatches(row, 'marginConcessionVerdict', 'ConcessionVerdict') &&
    textMatches(row, 'dispatchUrgency', 'DispatchUrgency') &&
    textMatches(row, 'queueStatus', 'QueueStatus') &&
    textMatches(row, 'slaStatus', 'SlaStatus') &&
    textMatches(row, 'reportType', 'ReportType') &&
    textMatches(row, 'isActive', 'CatalogStatus')
  );

  if (filters?.OverdueOnly) {
    filtered = filtered.filter((row) =>
      Object.prototype.hasOwnProperty.call(row, 'delayDays')
        ? (row.delayDays || 0) > 0
        : (row.daysLeft ?? 0) < 0 || row.dispatchUrgency === 'Overdue'
    );
  }
  if (filters?.OverBudgetOnly) {
    filtered = filtered.filter((row) => (row.costOverrun || 0) > 0);
  }
  if (filters?.MissingGst) {
    filtered = filtered.filter((row) => !row.gstNo);
  }
  if (filters?.WithOrdersOnly) {
    filtered = filtered.filter((row) => (row.ordersWon || 0) > 0);
  }
  if (filters?.DealLinked) {
    filtered = filtered.filter((row) =>
      filters.DealLinked === 'Has Deal' ? Boolean(row.dealNo) : !row.dealNo
    );
  }
  if (filters?.HasSalesOnly) {
    filtered = filtered.filter((row) => (row.orderedQuantity || 0) > 0);
  }
  if (typeof filterRows === 'function') {
    filtered = filterRows(filtered, filters);
  }
  return filtered;
}

function buildGroupedCounts(rows, field, orderedLabels, colorMap = {}) {
  const counts = new Map();
  orderedLabels.forEach((label) => counts.set(label, 0));
  rows.forEach((row) => {
    const key = row[field];
    if (!key) return;
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return Array.from(counts.entries())
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name,
      value,
      ...(colorMap[name] ? { color: colorMap[name] } : {}),
    }));
}

function makeReport(
  title,
  subtitle,
  area,
  columns,
  loadRows,
  roles = ['ADMIN', 'MANAGER'],
  filters = [],
  options = {}
) {
  const fetchMergedRows = async (filterValues = {}) => {
    const commonKeys = options.serverFilterKeys || ['FromDate', 'ToDate', 'FinancialYearId', 'Month'];
    const sourceFilterKeys = options.sourceFilterKeys || {};
    const sourceParams = {};

    Object.entries(sourceFilterKeys).forEach(([sourceName, keys]) => {
      sourceParams[sourceName] = Object.fromEntries(
        keys.filter((key) => filterValues[key] !== '' && filterValues[key] !== null && filterValues[key] !== undefined)
          .map((key) => [key, filterValues[key]])
      );
    });

    const serverEnvelope = Object.keys(sourceFilterKeys).length
      ? { _sourceParams: sourceParams }
      : {
        _sourceParams: {},
        ...Object.fromEntries(
          commonKeys.filter((key) =>
            filterValues[key] !== '' && filterValues[key] !== null && filterValues[key] !== undefined
          ).map((key) => [key, filterValues[key]])
        ),
      };

    if (!Object.keys(sourceFilterKeys).length) {
      serverEnvelope._sourceParams = null;
    }

    const rows = await loadRows(serverEnvelope, filterValues);
    return applyReportFilters(rows, filterValues, options.filterRows);
  };

  return {
    title,
    subtitle,
    area,
    columns,
    exportColumns: columns.map(({ key, label, format }) => ({ key, label, format })),
    clientSidePagination: true,
    filters,
    fetchFn: fetchMergedRows,
    roles,
    ...(options.chart ? { chart: options.chart } : {}),
  };
}

const keyByFields = (row, fields) => pickKey(row, fields);
const makeIndex = (rows, fields) => {
  const index = new Map();
  rows.forEach((row) => {
    const key = keyByFields(row, fields);
    if (key && !index.has(key)) index.set(key, row);
  });
  return index;
};

const followUpColumns = [
  { key: 'documentNo', label: 'Document No' },
  { key: 'clientName', label: 'Client' },
  { key: 'followUpAgingDays', label: 'Follow-up Aging (Days)', format: 'number' },
  { key: 'outcome', label: 'Outcome', format: 'badge' },
  { key: 'linkedQuoteOrderNo', label: 'Linked Quote/Order No' },
  { key: 'lossReason', label: 'Loss Reason' },
  { key: 'urgencyLevel', label: 'Urgency', format: 'badge' },
];

const quotationColumns = [
  { key: 'quotationNo', label: 'Quote No' },
  { key: 'clientName', label: 'Client' },
  { key: 'firstQuotedValue', label: 'First Quoted (₹)', format: 'currency' },
  { key: 'finalQuotedValue', label: 'Final Quoted (₹)', format: 'currency' },
  { key: 'discountPercent', label: 'Discount %', format: 'percent' },
  { key: 'orderWon', label: 'Order Won?', format: 'badge' },
  { key: 'bookedOrderNo', label: 'Booked Order No' },
  { key: 'orderValue', label: 'Order Value (₹)', format: 'currency' },
  { key: 'marginConcessionVerdict', label: 'Margin Concession Verdict', format: 'badge' },
  { key: 'marginVariance', label: 'Discount Amount (₹)', format: 'currency', align: 'right' },
];

const projectColumns = [
  { key: 'projectCode', label: 'Project Code' },
  { key: 'projectName', label: 'Name' },
  { key: 'clientName', label: 'Client' },
  { key: 'orderConfirmationNo', label: 'Order No' },
  { key: 'currentPhase', label: 'Current Phase' },
  { key: 'delayDays', label: 'Delay (Days)', format: 'number' },
  { key: 'budgetedCost', label: 'Budgeted Cost (₹)', format: 'currency' },
  { key: 'actualCost', label: 'Actual Cost (₹)', format: 'currency' },
  { key: 'costOverrun', label: 'Cost Overrun (₹)', format: 'currency' },
  { key: 'realizedMarginPercent', label: 'Realized Margin %', format: 'percent' },
  { key: 'costOverrunPercent', label: 'Cost Overrun %', format: 'percent', align: 'right' },
  { key: 'status', label: 'Status', format: 'badge' },
];

const dispatchColumns = [
  { key: 'orderConfirmationNo', label: 'Order No' },
  { key: 'clientName', label: 'Client' },
  { key: 'committedDeliveryDate', label: 'Committed Delivery Date', format: 'date' },
  { key: 'daysLeft', label: 'Days Left', format: 'number' },
  { key: 'shopFloorPhase', label: 'Shop-Floor Phase' },
  { key: 'milestoneDelay', label: 'Milestone Delay', format: 'number' },
  { key: 'dispatchRiskFlag', label: 'Dispatch Risk Flag', format: 'badge' },
  { key: 'dispatchUrgency', label: 'Urgency Bucket', format: 'badge' },
];

const customerColumns = [
  { key: 'clientCode', label: 'Client Code' },
  { key: 'companyName', label: 'Company Name' },
  { key: 'gstNo', label: 'GST' },
  { key: 'region', label: 'Region' },
  { key: 'primaryPhone', label: 'Primary Phone' },
  { key: 'inquiries', label: 'Inquiries', format: 'number' },
  { key: 'quotes', label: 'Quotes', format: 'number' },
  { key: 'ordersWon', label: 'Orders Won', format: 'number' },
  { key: 'winPercent', label: 'Win %', format: 'percent' },
  { key: 'totalLifetimeRevenue', label: 'Total Lifetime Revenue (₹)', format: 'currency' },
  { key: 'avgRevenuePerOrder', label: 'Avg Revenue / Order (₹)', format: 'currency', align: 'right' },
];

const approvalColumns = [
  { key: 'moduleName', label: 'Module' },
  { key: 'reference', label: 'Document No' },
  { key: 'initiatedByName', label: 'Requested By' },
  { key: 'pendingWith', label: 'Pending With' },
  { key: 'queueStatus', label: 'Queue Status', format: 'badge' },
  { key: 'decision', label: 'Decision', format: 'badge' },
  { key: 'actionedByName', label: 'Approver' },
  { key: 'actionedOn', label: 'Decision Date', format: 'date' },
  { key: 'hoursTaken', label: 'Turnaround (Hours)', format: 'number', align: 'right' },
  { key: 'comments', label: 'Decision Comments' },
  { key: 'slaStatus', label: 'SLA Status', format: 'badge' },
];

export const MERGED_REPORT_CONFIGS = {
  'follow-up-pipeline-outcome': makeReport(
    'Follow-Ups & Lost Deals',
    'Connect follow-up aging and loss outcomes to quotations using document and inquiry references.',
    'Sales & CRM',
    followUpColumns,
    async (filters) => {
      const { followUps, losses, quotes } = await fetchSources({
        followUps: reportService.getPendingFollowUp,
        losses: reportService.getLostBusiness,
        quotes: reportService.getQuotationRegister,
      }, filters);
      const lostByDocument = makeIndex(losses, ['documentNo', 'inquiryNo']);
      const quoteByInquiry = makeIndex(quotes, ['inquiryNo', 'documentNo']);
      const records = new Map();

      [...followUps, ...losses, ...quotes].forEach((row, index) => {
        const key = keyByFields(row, ['documentNo', 'inquiryNo', 'quotationNo']) || `record-${index}`;
        if (!records.has(key)) records.set(key, {});
        Object.assign(records.get(key), row);
      });

      return Array.from(records.values()).map((row, index) => {
        const matchKey = keyByFields(row, ['documentNo', 'inquiryNo', 'quotationNo']);
        const loss = lostByDocument.get(matchKey);
        const quote = quoteByInquiry.get(matchKey);
        const quoteStatus = String(findValue(quote, ['status']) || '').toLowerCase();
        const outcome = loss ? 'Lost' : /won|confirmed|ordered/.test(quoteStatus) ? 'Won' : 'Active';
        const followUpAgingDays = findNumber(row, ['daysPending', 'daysAging', 'agingDays']);
        const urgencyLevel =
          followUpAgingDays > 30
            ? 'Critical'
            : followUpAgingDays > 15
              ? 'Moderate'
              : 'Normal';
        return {
          ...row,
          ...(quote ? {
            linkedQuotationNo: quote.quotationNo,
            quotationDate: quote.quotationDate,
            quotationAmount: quote.totalAmount,
            quotationStatus: quote.status,
            validUntil: quote.validUntil,
          } : {}),
          ...(loss ? {
            lossDate: loss.lostOn,
            lossReasonText: loss.reason,
            lostValue: loss.value,
          } : {}),
          id: `follow-up-${index}`,
          documentNo: findValue(row, ['documentNo', 'inquiryNo', 'quotationNo']),
          clientName: findValue(row, ['clientName', 'companyName']),
          followUpAgingDays,
          outcome,
          linkedQuoteOrderNo: findValue(quote, ['quotationNo']) || findValue(row, ['quotationNo']),
          lossReason: findValue(loss, ['reason', 'lossReason']),
          urgencyLevel,
        };
      });
    },
    ['ADMIN', 'MANAGER', 'USER'],
    [
      { type: 'search', key: 'Search', placeholder: 'Search doc no, client, loss reason...' },
      { type: 'select', key: 'Outcome', label: 'Outcome', options: [{ value: '', label: 'All' }, { value: 'Won', label: 'Won' }, { value: 'Lost', label: 'Lost' }, { value: 'Active', label: 'Active' }] },
      { type: 'select', key: 'Urgency', label: 'Urgency', options: [{ value: '', label: 'All' }, { value: 'Critical', label: 'Critical' }, { value: 'Moderate', label: 'Moderate' }, { value: 'Normal', label: 'Normal' }] },
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
    ],
    {
      sourceFilterKeys: {
        losses: ['FromDate', 'ToDate'],
        quotes: ['FromDate', 'ToDate'],
      },
      filterRows: (rows, values) => rows.filter((row) => {
        if (!values.FromDate && !values.ToDate) return true;
        const dateValue = row.documentDate || row.lastActionOn || row.quotationDate || row.lossDate;
        if (!dateValue) return true;
        const date = new Date(dateValue);
        if (values.FromDate && date < new Date(values.FromDate)) return false;
        if (values.ToDate && date > new Date(`${values.ToDate}T23:59:59`)) return false;
        return true;
      }),
    }
  ),

  'quotation-discount-order-realization': makeReport(
    'Quotes, Discounts & Orders',
    'Trace quotation revisions, discounts, and booked order realization in one commercial view.',
    'Quotations & Orders',
    quotationColumns,
    async (filters) => {
      const { discounts, quotes, orders } = await fetchSources({
        discounts: reportService.getPriceDiscount,
        quotes: reportService.getQuotationRegister,
        orders: reportService.getOrderBook,
      }, filters);
      const discountByQuote = makeIndex(discounts, ['quotationNo']);
      const orderByQuote = makeIndex(orders, ['quotationNo']);
      const records = new Map();
      [...quotes, ...discounts, ...orders].forEach((row, index) => {
        const key = keyByFields(row, ['quotationNo']) || `record-${index}`;
        if (!records.has(key)) records.set(key, {});
        Object.assign(records.get(key), row);
      });

      return Array.from(records.entries()).map(([key, row], index) => {
        const discount = discountByQuote.get(key) || row;
        const order = orderByQuote.get(key) || null;
        const firstQuotedValue = findNumber(discount, ['firstQuotedValue', 'originalQuotedValue']);
        const finalQuotedValue = findNumber(discount, ['finalQuotedValue']) ??
          findNumber(row, ['totalAmount', 'finalQuotedValue']);
        const discountPercent = findNumber(discount, ['discountPercent']) ??
          (firstQuotedValue > 0 && finalQuotedValue !== undefined
            ? ((firstQuotedValue - finalQuotedValue) / firstQuotedValue) * 100
            : undefined);
        const marginVariance =
          firstQuotedValue !== undefined && finalQuotedValue !== undefined
            ? firstQuotedValue - finalQuotedValue
            : undefined;
        const marginConcessionVerdict =
          findValue(discount, ['marginConcessionVerdict', 'marginVerdict', 'concessionVerdict']) ||
          (discountPercent > 20
            ? 'Heavy Discount'
            : discountPercent > 0
              ? 'Moderate Discount'
              : 'Clean Realization');
        return {
          ...row,
          ...(discount ? {
            firstQuotedValue: discount.firstQuotedValue,
            finalQuotedValue: discount.finalQuotedValue,
            discountAmount: discount.discount,
            discountPercent: discount.discountPercent,
            latestRevisionNo: discount.latestRevisionNo,
            clientCounterValue: discount.clientCounterValue,
          } : {}),
          ...(order ? {
            bookedOrderNo: order.orderConfirmationNo,
            orderConfirmationDate: order.orderConfirmationDate,
            clientPoNo: order.clientPoNo,
            clientPoDate: order.clientPoDate,
            paymentTerm: order.paymentTerm,
            orderValue: order.totalAmount,
            expectedDeliveryDate: order.expectedDeliveryDate,
          } : {}),
          id: `quote-${index}`,
          quotationNo: findValue(row, ['quotationNo']) || key,
          clientName: findValue(row, ['clientName', 'companyName']),
          firstQuotedValue,
          finalQuotedValue,
          discountPercent,
          orderWon: order ? 'Yes' : 'No',
          bookedOrderNo: findValue(order, ['orderConfirmationNo']),
          orderValue: findNumber(order, ['totalAmount', 'orderValue']),
          marginConcessionVerdict,
          marginVariance,
        };
      });
    },
    ['ADMIN', 'MANAGER', 'USER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Quotation Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search quote, client, order no...' },
      { type: 'select', key: 'OrderWon', label: 'Order Won?', options: [{ value: '', label: 'All' }, { value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }] },
      { type: 'select', key: 'ConcessionVerdict', label: 'Verdict', options: [{ value: '', label: 'All' }, { value: 'Heavy Discount', label: 'Heavy Discount' }, { value: 'Moderate Discount', label: 'Moderate Discount' }, { value: 'Clean Realization', label: 'Clean Realization' }] },
    ],
    {
      chart: {
        type: 'donut',
        title: 'Margin Concession Verdict Breakdown',
        valueFormat: 'number',
        buildData: (rows) => buildGroupedCounts(
          rows,
          'marginConcessionVerdict',
          ['Clean Realization', 'Moderate Discount', 'Heavy Discount'],
          {
            'Clean Realization': '#16a34a',
            'Moderate Discount': '#d97706',
            'Heavy Discount': '#dc2626',
          }
        ),
      },
    }
  ),

  'project-progress-profitability': makeReport(
    'Project Status & Costing',
    'Combine project milestones and delivery progress with budget, actual cost, and margin.',
    'Projects',
    projectColumns,
    async (filters) => {
      const { projects, costs } = await fetchSources({
        projects: reportService.getProjectStatus,
        costs: reportService.getProjectCost,
      }, filters);
      return projects.map((project, index) => {
        const projectCode = pickKey(project, ['projectCode']);
        const orderNo = pickKey(project, ['orderConfirmationNo']);
        const cost = costs.find((row) =>
          projectCode && orderNo &&
          pickKey(row, ['projectCode']) === projectCode &&
          pickKey(row, ['orderConfirmationNo']) === orderNo
        ) || costs.find((row) =>
          projectCode && pickKey(row, ['projectCode']) === projectCode
        ) || {};
        const budgetedCost = findNumber(cost, ['budgetedCost', 'estimatedCost', 'budgetCost']);
        const actualCost = findNumber(cost, ['actualCost', 'incurredCost']);
        const costOverrun = actualCost !== undefined && budgetedCost !== undefined
          ? actualCost - budgetedCost
          : findNumber(cost, ['variance', 'costOverrun']);
        return {
          ...cost,
          ...project,
          id: `project-${index}`,
          projectCode: findValue(project, ['projectCode']),
          projectName: findValue(project, ['projectName', 'name']),
          clientName: findValue(project, ['clientName', 'companyName']),
          orderConfirmationNo: findValue(project, ['orderConfirmationNo']),
          currentPhase: findValue(project, ['currentPhase', 'phaseName']),
          delayDays: findNumber(project, ['delayDays', 'daysDelayed']),
          budgetedCost,
          actualCost,
          costOverrun,
          realizedMarginPercent: findNumber(cost, ['realizedMarginPercent', 'marginPercent', 'profitMarginPercent']),
          costOverrunPercent:
            budgetedCost > 0 && costOverrun !== undefined
              ? (costOverrun / budgetedCost) * 100
              : undefined,
          status: findValue(project, ['status']),
        };
      });
    },
    ['ADMIN', 'MANAGER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'search', key: 'Search', placeholder: 'Search project code, client, phase...' },
      { type: 'boolean', key: 'OverdueOnly', label: 'Delayed Projects Only' },
      { type: 'boolean', key: 'OverBudgetOnly', label: 'Over Budget Only' },
    ],
    {
      sourceFilterKeys: {
        costs: ['FromDate', 'ToDate'],
      },
      chart: {
        type: 'groupedBar',
        title: 'Budgeted vs Actual Cost (Top 10 Projects)',
        valueFormat: 'currency',
        series: [
          { key: 'budgetedCost', label: 'Budgeted Cost (₹)', color: '#2563eb' },
          { key: 'actualCost', label: 'Actual Cost (₹)', color: '#d97706' },
        ],
        buildData: (rows) => [...rows]
          .filter((r) => (r.budgetedCost || 0) > 0 || (r.actualCost || 0) > 0)
          .sort((a, b) =>
            Math.max(b.budgetedCost || 0, b.actualCost || 0) -
            Math.max(a.budgetedCost || 0, a.actualCost || 0)
          )
          .slice(0, 10)
          .map((r) => ({
            name: r.projectCode || r.projectName || 'Project',
            budgetedCost: r.budgetedCost || 0,
            actualCost: r.actualCost || 0,
          })),
      },
    }
  ),

  'dispatch-manufacturing-risk': makeReport(
    'Pending Dispatch & Delays',
    'Track promised delivery dates against shop-floor progress and milestone delays.',
    'Quotations & Orders',
    dispatchColumns,
    async (filters) => {
      const { deliveries, projects } = await fetchSources({
        deliveries: reportService.getPendingDelivery,
        projects: reportService.getProjectStatus,
      }, filters);
      const projectByOrder = makeIndex(projects, ['orderConfirmationNo']);
      return deliveries.map((delivery, index) => {
        const project = projectByOrder.get(pickKey(delivery, ['orderConfirmationNo'])) || {};
        const daysLeft = findNumber(delivery, ['daysLeft']);
        const milestoneDelay = findNumber(project, ['delayDays', 'daysDelayed']);
        const risk = findValue(delivery, ['dispatchRiskFlag', 'dispatchRisk', 'riskFlag']) ||
          (daysLeft < 0 ? 'Overdue' : milestoneDelay > 0 ? 'Manufacturing Delay' : 'On Track');
        const dispatchUrgency =
          daysLeft < 0
            ? 'Overdue'
            : daysLeft <= 3
              ? 'Due <=3d'
              : daysLeft <= 7
                ? 'Due This Week'
                : 'On Track';
        return {
          ...project,
          ...delivery,
          id: `dispatch-${index}`,
          orderConfirmationNo: findValue(delivery, ['orderConfirmationNo']),
          clientName: findValue(delivery, ['clientName', 'companyName']),
          committedDeliveryDate: findValue(delivery, ['expectedDeliveryDate', 'committedDeliveryDate']),
          daysLeft,
          shopFloorPhase: findValue(project, ['currentPhase', 'phaseName']) ||
            findValue(delivery, ['projectStatus', 'status']),
          milestoneDelay,
          dispatchRiskFlag: risk,
          dispatchUrgency,
        };
      });
    },
    ['ADMIN', 'MANAGER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Delivery Date Range' },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client, phase...' },
      { type: 'select', key: 'DispatchUrgency', label: 'Urgency Bucket', options: [{ value: '', label: 'All' }, { value: 'Overdue', label: 'Overdue' }, { value: 'Due <=3d', label: 'Due <=3d' }, { value: 'Due This Week', label: 'Due This Week' }, { value: 'On Track', label: 'On Track' }] },
      { type: 'boolean', key: 'OverdueOnly', label: 'Overdue Only' },
    ],
    {
      sourceFilterKeys: {
        deliveries: ['FromDate', 'ToDate'],
      },
      chart: {
        type: 'donut',
        title: 'Dispatch Urgency Breakdown',
        valueFormat: 'number',
        buildData: (rows) => buildGroupedCounts(
          rows,
          'dispatchUrgency',
          ['Overdue', 'Due <=3d', 'Due This Week', 'On Track'],
          {
            'Overdue': '#dc2626',
            'Due <=3d': '#d97706',
            'Due This Week': '#2563eb',
            'On Track': '#16a34a',
          }
        ),
      },
    }
  ),

  'customer-360-commercial-master': makeReport(
    'Client Summary & Revenue',
    'Unify client compliance and contact details with inquiry, quotation, order, and revenue metrics.',
    'Master Directories',
    customerColumns,
    async (filters) => {
      const { clients, business } = await fetchSources({
        clients: reportService.getClientDirectory,
        business: reportService.getClientBusiness,
      }, filters);
      const businessByClient = makeIndex(business, ['clientId', 'clientCode', 'clientName']);
      return clients.map((client, index) => {
        const stats = businessByClient.get(keyByFields(client, ['clientId', 'clientCode', 'clientName'])) ||
          business.find((row) => pickKey(row, ['clientCode']) === pickKey(client, ['clientCode'])) ||
          business.find((row) => pickKey(row, ['clientName']) === pickKey(client, ['clientName'])) || {};
        const ordersWon = findNumber(stats, ['orders', 'ordersWon']);
        const totalLifetimeRevenue = findNumber(stats, ['orderValue', 'totalLifetimeRevenue', 'totalRevenue']);
        return {
          ...client,
          ...stats,
          id: `client-${index}`,
          clientCode: findValue(client, ['clientCode']),
          companyName: findValue(client, ['companyName', 'clientName']),
          gstNo: findValue(client, ['gstNo', 'gstNumber']),
          region: findValue(client, ['region', 'state']),
          primaryPhone: findValue(client, ['primaryContactPhone', 'mobileNo', 'phone']),
          inquiries: findNumber(stats, ['inquiries']),
          quotes: findNumber(stats, ['quotations', 'quotes']),
          ordersWon,
          winPercent: findNumber(stats, ['winPercent']),
          totalLifetimeRevenue,
          avgRevenuePerOrder:
            ordersWon > 0 && totalLifetimeRevenue !== undefined
              ? totalLifetimeRevenue / ordersWon
              : 0,
        };
      });
    },
    ['ADMIN', 'MANAGER', 'USER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Business Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client code, company, GST...' },
      { type: 'boolean', key: 'MissingGst', label: 'Missing GST' },
      { type: 'boolean', key: 'WithOrdersOnly', label: 'With Orders Won Only' },
    ],
    {
      sourceFilterKeys: {
        business: ['FromDate', 'ToDate', 'FinancialYearId', 'Month'],
      },
      chart: {
        type: 'horizontalBar',
        title: 'Top 10 Customers by Lifetime Revenue (₹)',
        valueFormat: 'currency',
        buildData: (rows) => [...rows]
          .filter((r) => (r.totalLifetimeRevenue || 0) > 0)
          .sort((a, b) => (b.totalLifetimeRevenue || 0) - (a.totalLifetimeRevenue || 0))
          .slice(0, 10)
          .map((r) => ({
            name: r.companyName || r.clientCode || 'Client',
            value: r.totalLifetimeRevenue || 0,
          })),
      },
    }
  ),

  'approvals-governance-audit': makeReport(
    'Approval Queue & History',
    'Review pending approval actions alongside decisions, approvers, comments, and turnaround.',
    'Approvals & Governance',
    approvalColumns,
    async (filters) => {
      const { pending, history } = await fetchSources({
        pending: reportService.getPendingApprovals,
        history: reportService.getApprovalHistory,
      }, filters);
      const historyByReference = new Map();
      history.forEach((row) => {
        const key = `${pickKey(row, ['moduleName'])}|${pickKey(row, ['reference', 'documentNo'])}`;
        if (!historyByReference.has(key)) historyByReference.set(key, []);
        historyByReference.get(key).push(row);
      });
      const pendingKeys = new Set();
      const rows = pending.map((item, index) => {
        const key = `${pickKey(item, ['moduleName'])}|${pickKey(item, ['reference', 'documentNo'])}`;
        pendingKeys.add(key);
        const decision = (historyByReference.get(key) || [])[0] || {};
        const hoursTaken = findNumber(decision, ['hoursTaken', 'turnaroundHours']);
        const slaStatus = hoursTaken > 24 ? 'Breached (>24h)' : 'Within SLA';
        return {
          ...item,
          ...decision,
          id: `approval-pending-${index}`,
          moduleName: findValue(item, ['moduleName']),
          reference: findValue(item, ['reference', 'documentNo']),
          initiatedByName: findValue(item, ['initiatedByName', 'requestedBy']),
          pendingWith: findValue(item, ['pendingWith']),
          queueStatus: 'Pending',
          decision: findValue(decision, ['status', 'decision']),
          actionedByName: findValue(decision, ['actionedByName']),
          actionedOn: findValue(decision, ['actionedOn']),
          hoursTaken,
          slaStatus,
          comments: findValue(decision, ['comments', 'remarks']),
        };
      });
      history.forEach((item, index) => {
        const key = `${pickKey(item, ['moduleName'])}|${pickKey(item, ['reference', 'documentNo'])}`;
        if (pendingKeys.has(key)) return;
        const hoursTaken = findNumber(item, ['hoursTaken', 'turnaroundHours']);
        const slaStatus = hoursTaken > 24 ? 'Breached (>24h)' : 'Within SLA';
        rows.push({
          ...item,
          id: `approval-history-${index}`,
          moduleName: findValue(item, ['moduleName']),
          reference: findValue(item, ['reference', 'documentNo']),
          initiatedByName: findValue(item, ['initiatedByName']),
          pendingWith: '',
          queueStatus: 'Completed',
          decision: findValue(item, ['status', 'decision']),
          actionedByName: findValue(item, ['actionedByName']),
          actionedOn: findValue(item, ['actionedOn']),
          hoursTaken,
          slaStatus,
          comments: findValue(item, ['comments', 'remarks']),
        });
      });
      return rows;
    },
    ['ADMIN', 'MANAGER', 'USER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Action Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search module, doc no, approver...' },
      { type: 'select', key: 'QueueStatus', label: 'Queue Status', options: [{ value: '', label: 'All' }, { value: 'Pending', label: 'Pending' }, { value: 'Completed', label: 'Completed' }] },
      { type: 'select', key: 'SlaStatus', label: 'SLA Status', options: [{ value: '', label: 'All' }, { value: 'Breached (>24h)', label: 'Breached (>24h)' }, { value: 'Within SLA', label: 'Within SLA' }] },
    ],
    {
      sourceFilterKeys: {
        history: ['FromDate', 'ToDate', 'FinancialYearId', 'Month'],
      },
    }
  ),

  'inquiry-deal-pipeline': makeReport(
    'Inquiries & Active Deals',
    'Connect incoming inquiries with active deal values, negotiation status, and ownership.',
    'Sales & CRM',
    [
      { key: 'inquiryNo', label: 'Inquiry No' },
      { key: 'clientName', label: 'Client' },
      { key: 'inquiryDate', label: 'Inquiry Date', format: 'date' },
      { key: 'inquiryStatus', label: 'Inquiry Status', format: 'badge' },
      { key: 'dealNo', label: 'Deal No' },
      { key: 'expectedValue', label: 'Expected Value (₹)', format: 'currency' },
      { key: 'negotiatedValue', label: 'Negotiated Value (₹)', format: 'currency' },
      { key: 'dealStatus', label: 'Deal Status', format: 'badge' },
      { key: 'assignedToName', label: 'Assigned To' },
      { key: 'concessionPercent', label: 'Price Concession %', format: 'percent', align: 'right' },
    ],
    async (filters) => {
      const { inquiries, deals } = await fetchSources({
        inquiries: reportService.getInquiryRegister,
        deals: reportService.getDealPipeline,
      }, filters);
      const dealByInquiry = makeIndex(deals, ['inquiryNo']);
      const matched = new Set();
      const rows = inquiries.map((inquiry, index) => {
        const key = pickKey(inquiry, ['inquiryNo']);
        const deal = dealByInquiry.get(key) || {};
        if (key && deal.inquiryNo) matched.add(key);
        const expectedValue = findNumber(deal, ['expectedValue']);
        const negotiatedValue = findNumber(deal, ['negotiatedValue']);
        const concessionPercent =
          expectedValue > 0 && negotiatedValue !== undefined
            ? ((expectedValue - negotiatedValue) / expectedValue) * 100
            : undefined;
        return {
          ...deal,
          ...inquiry,
          id: `inquiry-${index}`,
          inquiryNo: findValue(inquiry, ['inquiryNo']),
          clientName: findValue(inquiry, ['companyName', 'clientName']),
          inquiryDate: findValue(inquiry, ['inquiryDate']),
          inquiryStatus: findValue(inquiry, ['status']),
          dealNo: findValue(deal, ['dealNo']),
          expectedValue,
          negotiatedValue,
          concessionPercent,
          dealStatus: findValue(deal, ['status']),
          assignedToName: findValue(deal, ['assignedToName']) || findValue(inquiry, ['assignedToName']),
        };
      });
      deals.forEach((deal, index) => {
        if (matched.has(pickKey(deal, ['inquiryNo']))) return;
        const expectedValue = findNumber(deal, ['expectedValue']);
        const negotiatedValue = findNumber(deal, ['negotiatedValue']);
        const concessionPercent =
          expectedValue > 0 && negotiatedValue !== undefined
            ? ((expectedValue - negotiatedValue) / expectedValue) * 100
            : undefined;
        rows.push({
          ...deal,
          id: `deal-${index}`,
          inquiryNo: findValue(deal, ['inquiryNo']),
          clientName: findValue(deal, ['clientName']),
          dealNo: findValue(deal, ['dealNo']),
          expectedValue: findNumber(deal, ['expectedValue']),
          negotiatedValue: findNumber(deal, ['negotiatedValue']),
          concessionPercent,
          dealStatus: findValue(deal, ['status']),
          assignedToName: findValue(deal, ['assignedToName']),
        });
      });
      return rows;
    },
    ['ADMIN', 'MANAGER', 'USER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search inquiry, deal no, client...' },
      { type: 'select', key: 'DealLinked', label: 'Deal Stage', options: [{ value: '', label: 'All' }, { value: 'Has Deal', label: 'Has Deal' }, { value: 'No Deal Yet', label: 'No Deal Yet' }] },
    ]
  ),

  'sales-funnel-lead-channel': makeReport(
    'Sales Funnel & Lead Sources',
    'Compare conversion volume and value across funnel stages and lead acquisition channels.',
    'Sales & CRM',
    [
      { key: 'reportType', label: 'View', format: 'badge' },
      { key: 'dimension', label: 'Stage / Lead Channel' },
      { key: 'count', label: 'Count', format: 'number' },
      { key: 'value', label: 'Value (₹)', format: 'currency' },
      { key: 'conversionPercent', label: 'Conversion %', format: 'percent' },
    ],
    async (filters) => {
      const { funnel, channels } = await fetchSources({
        funnel: reportService.getSalesFunnel,
        channels: reportService.getLeadSourcePerformance,
      }, filters);
      return [
        ...funnel.map((row, index) => ({
          ...row,
          id: `funnel-${index}`,
          reportType: 'Funnel',
          dimension: findValue(row, ['stage']),
          count: findNumber(row, ['count']),
          value: findNumber(row, ['value']),
          conversionPercent: findNumber(row, ['conversionPercent']),
        })),
        ...channels.map((row, index) => ({
          ...row,
          id: `channel-${index}`,
          reportType: 'Lead Channel',
          dimension: findValue(row, ['sourceName', 'source']),
          count: findNumber(row, ['inquiries', 'count']),
          value: findNumber(row, ['orderValue', 'value']),
          conversionPercent: findNumber(row, ['conversionPercent']),
        })),
      ];
    },
    ['ADMIN', 'MANAGER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'select', key: 'ReportType', label: 'View', options: [{ value: '', label: 'All' }, { value: 'Funnel', label: 'Funnel' }, { value: 'Lead Channel', label: 'Lead Channel' }] },
      { type: 'search', key: 'Search', placeholder: 'Search stage or lead channel...' },
    ],
    {
      chart: {
        type: 'funnelAndChannel',
        title: 'Sales Funnel & Lead Channel Breakdown',
        valueFormat: 'currency',
        buildData: (rows) => ({
          funnel: rows
            .filter((r) => r.reportType === 'Funnel')
            .map((r) => ({
              name: r.dimension || 'Stage',
              value: r.value || 0,
              count: r.count || 0,
              conversionPercent: r.conversionPercent,
            })),
          channels: rows
            .filter((r) => r.reportType === 'Lead Channel')
            .map((r) => ({
              name: r.dimension || 'Channel',
              value: r.value || 0,
              count: r.count || 0,
              conversionPercent: r.conversionPercent,
            })),
        }),
      },
    }
  ),

  'product-portfolio-sales': makeReport(
    'Products & Sales Summary',
    'Join live product specifications and catalog status to ordered quantities and sales.',
    'Quotations & Orders',
    [
      { key: 'productCode', label: 'Product Code' },
      { key: 'productName', label: 'Product Name' },
      { key: 'category', label: 'Category' },
      { key: 'material', label: 'Material' },
      { key: 'isActive', label: 'Catalog Status', format: 'badge' },
      { key: 'orderedQuantity', label: 'Qty Ordered', format: 'number' },
      { key: 'orderValue', label: 'Sales Value (₹)', format: 'currency' },
      { key: 'averageRate', label: 'Average Rate (₹)', format: 'currency' },
    ],
    async (filters) => {
      const { catalogue, sales } = await fetchSources({
        catalogue: reportService.getProductCatalogue,
        sales: reportService.getProductSales,
      }, filters);
      const salesByCode = makeIndex(sales, ['productCode']);
      const seen = new Set();
      const rows = catalogue.map((product, index) => {
        const key = pickKey(product, ['productCode']);
        const sale = salesByCode.get(key) || {};
        if (key) seen.add(key);
        return {
          ...sale,
          ...product,
          id: `product-${index}`,
          productCode: findValue(product, ['productCode']),
          productName: findValue(product, ['productName']),
          category: findValue(product, ['category']),
          material: findValue(product, ['material']),
          isActive: findValue(product, ['isActive']) === undefined
            ? undefined
            : findValue(product, ['isActive']) ? 'Active' : 'Inactive',
          orderedQuantity: findNumber(sale, ['orderedQuantity']),
          orderValue: findNumber(sale, ['orderValue']),
          averageRate: findNumber(sale, ['averageRate']),
        };
      });
      sales.forEach((sale, index) => {
        if (seen.has(pickKey(sale, ['productCode']))) return;
        rows.push({
          ...sale,
          id: `sales-product-${index}`,
          productCode: findValue(sale, ['productCode']),
          productName: findValue(sale, ['productName']),
          category: findValue(sale, ['category']),
          orderedQuantity: findNumber(sale, ['orderedQuantity']),
          orderValue: findNumber(sale, ['orderValue']),
          averageRate: findNumber(sale, ['averageRate']),
        });
      });
      return rows;
    },
    ['ADMIN', 'MANAGER', 'USER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Sales Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search product code, name, category...' },
      { type: 'select', key: 'CatalogStatus', label: 'Catalog Status', options: [{ value: '', label: 'All' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] },
      { type: 'boolean', key: 'HasSalesOnly', label: 'With Orders Only' },
    ],
    {
      sourceFilterKeys: {
        sales: ['FromDate', 'ToDate', 'FinancialYearId', 'Month'],
      },
    }
  ),

  'sales-leadership-pipeline': makeReport(
    'Salesperson Performance',
    'Consolidate salesperson outcomes with the value and count of their active pipeline deals.',
    'People & Scorecards',
    [
      { key: 'salesperson', label: 'Salesperson' },
      { key: 'inquiries', label: 'Inquiries', format: 'number' },
      { key: 'quotations', label: 'Quotations', format: 'number' },
      { key: 'orders', label: 'Orders Closed', format: 'number' },
      { key: 'winPercent', label: 'Win %', format: 'percent' },
      { key: 'orderValue', label: 'Revenue (₹)', format: 'currency' },
      { key: 'activeDeals', label: 'Active Deals', format: 'number' },
      { key: 'pipelineValue', label: 'Pipeline Value (₹)', format: 'currency' },
      { key: 'aov', label: 'Avg Deal Size (₹)', format: 'currency', align: 'right' },
    ],
    async (filters) => {
      const { scorecard, deals } = await fetchSources({
        scorecard: reportService.getSalespersonScorecard,
        deals: reportService.getDealPipeline,
      }, filters);
      const dealTotals = new Map();
      deals.forEach((deal) => {
        const key = pickKey(deal, ['assignedToName', 'salespersonName', 'userName']);
        if (!key) return;
        const totals = dealTotals.get(key) || { count: 0, value: 0 };
        totals.count += 1;
        totals.value += findNumber(deal, ['negotiatedValue', 'expectedValue']) || 0;
        dealTotals.set(key, totals);
      });
      return scorecard.map((person, index) => {
        const key = pickKey(person, ['userName', 'salespersonName']);
        const totals = dealTotals.get(key) || { count: 0, value: 0 };
        const orders = findNumber(person, ['orders']) || 0;
        const orderValue = findNumber(person, ['orderValue']) || 0;
        const aov = orders > 0 ? orderValue / orders : 0;
        return {
          ...person,
          ...totals,
          id: `salesperson-${index}`,
          salesperson: findValue(person, ['userName', 'salespersonName']),
          inquiries: findNumber(person, ['inquiries']),
          quotations: findNumber(person, ['quotations']),
          orders,
          winPercent: findNumber(person, ['winPercent']),
          orderValue,
          activeDeals: totals.count,
          pipelineValue: totals.value,
          aov,
        };
      });
    },
    ['ADMIN', 'MANAGER'],
    [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search salesperson...' },
    ],
    {
      chart: {
        type: 'groupedBar',
        title: 'Closed Revenue vs Active Pipeline by Salesperson (₹)',
        valueFormat: 'currency',
        series: [
          { key: 'orderValue', label: 'Closed Revenue (₹)', color: '#16a34a' },
          { key: 'pipelineValue', label: 'Active Pipeline (₹)', color: '#2563eb' },
        ],
        buildData: (rows) => [...rows]
          .filter((r) => (r.orderValue || 0) > 0 || (r.pipelineValue || 0) > 0)
          .sort((a, b) =>
            ((b.orderValue || 0) + (b.pipelineValue || 0)) -
            ((a.orderValue || 0) + (a.pipelineValue || 0))
          )
          .slice(0, 12)
          .map((r) => ({
            name: r.salesperson || 'Salesperson',
            orderValue: r.orderValue || 0,
            pipelineValue: r.pipelineValue || 0,
          })),
      },
    }
  ),
};

export const MERGED_REPORT_CARDS = Object.entries(MERGED_REPORT_CONFIGS).map(([id, config]) => ({
  id,
  title: config.title,
  description: config.subtitle,
  area: config.area,
  roles: config.roles,
}));
