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
  const entries = await Promise.all(
    Object.entries(sources).map(async ([name, fetchFn]) => [name, await fetchAllRows(fetchFn, filters)])
  );
  return Object.fromEntries(entries);
}

function makeReport(title, subtitle, area, columns, loadRows, roles = ['ADMIN', 'MANAGER']) {
  return {
    title,
    subtitle,
    area,
    columns,
    exportColumns: columns.map(({ key, label, format }) => ({ key, label, format })),
    clientSidePagination: true,
    fetchFn: loadRows,
    roles,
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
    'Follow-Up & Pipeline Outcome',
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
    ['ADMIN', 'MANAGER', 'USER']
  ),

  'quotation-discount-order-realization': makeReport(
    'Quotation, Discount & Order Realization',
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
        const verdict = findValue(discount, ['marginConcessionVerdict', 'marginVerdict', 'concessionVerdict']);
        const marginVariance =
          firstQuotedValue !== undefined && finalQuotedValue !== undefined
            ? firstQuotedValue - finalQuotedValue
            : undefined;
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
          marginConcessionVerdict: verdict,
          marginVariance,
        };
      });
    },
    ['ADMIN', 'MANAGER', 'USER']
  ),

  'project-progress-profitability': makeReport(
    'Project Progress & Profitability',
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
        };
      });
    }
  ),

  'dispatch-manufacturing-risk': makeReport(
    'Dispatch Schedule & Manufacturing Risk',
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
    ['ADMIN', 'MANAGER']
  ),

  'customer-360-commercial-master': makeReport(
    'Customer 360° Commercial Master',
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
    ['ADMIN', 'MANAGER', 'USER']
  ),

  'approvals-governance-audit': makeReport(
    'Approvals & Governance Audit',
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
    ['ADMIN', 'MANAGER', 'USER']
  ),

  'inquiry-deal-pipeline': makeReport(
    'Inquiry & Deal Pipeline',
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
    ['ADMIN', 'MANAGER', 'USER']
  ),

  'sales-funnel-lead-channel': makeReport(
    'Sales Funnel & Lead Channel',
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
    }
  ),

  'product-portfolio-sales': makeReport(
    'Product Portfolio & Sales',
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
    ['ADMIN', 'MANAGER', 'USER']
  ),

  'sales-leadership-pipeline': makeReport(
    'Sales Leadership & Pipeline',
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
