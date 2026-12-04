/**
 * SalesCrmTab.jsx — Sales, Inquiries & CRM Analytical Module.
 *
 * Dynamically connects to:
 *   - reportService.getSalesFunnel
 *   - reportService.getLeadSourcePerformance
 *   - reportService.getQuotationRegister
 *   - reportService.getPendingFollowUp
 *   - inquiryService.listInquiries (for Year + Quarter Inquiries chart)
 *   - orderConfirmationService.listOrderConfirmations (for Won Orders Inquiry vs Direct split)
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import SalesFunnelChart from '../widgets/SalesFunnelChart';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  LabelList,
  Cell,
} from 'recharts';
import {
  IconInquiry,
  IconDeal,
  IconQuotation,
  IconSalesOrder,
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR, toLocalISO } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';
import { Badge, SearchableSelect } from '../../../../components/ui';
import { formatDate } from '../../../../utils/dateUtils';
import { inquiryService, reportService } from '../../../../services';

function CustomLeadSourceTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{data.sourceName}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Inquiries:</span>
            <strong className="text-heading">{data.inquiries ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Won / Lost:</span>
            <strong className="text-heading">
              <span className="text-success">{data.won ?? 0}</span>
              {' / '}
              <span className="text-danger">{data.lost ?? 0}</span>
            </strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Orders:</span>
            <strong className="text-success font-medium">{data.orders ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Win Rate:</span>
            <strong className="text-heading">{data.conversionPercent ?? 0}%</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Order Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.orderValue || 0)}</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function CustomMonthlyInquiryTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{label}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Total Inquiries:</span>
            <strong className="text-primary font-bold">{data.total}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Pending Inquiries:</span>
            <strong className="text-amber-600 font-bold">{data.pending}</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function CustomPipelineTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{data.stage}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Total Count:</span>
            <strong className="text-heading font-bold">{data.total}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Total Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(data.value || 0)}</strong>
          </div>
          {data.stage === 'Quotations' && (
            <div className="border-t border-border/60 pt-1 mt-1 space-y-0.5">
              <div className="flex justify-between gap-4">
                <span className="text-[#0076BA]">Deal → Quotation:</span>
                <strong className="text-[#0076BA]">
                  {data.primary} ({formatCompactINR(data.fromDealValue || 0)})
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-sky-600">Inquiry → Quotation:</span>
                <strong className="text-sky-600">
                  {data.secondary} ({formatCompactINR(data.fromInquiryValue || 0)})
                </strong>
              </div>
            </div>
          )}
          {data.stage === 'Orders' && (
            <div className="border-t border-border/60 pt-1 mt-1 space-y-0.5">
              <div className="flex justify-between gap-4">
                <span className="text-emerald-600">Quotation → Order:</span>
                <strong className="text-emerald-600">
                  {data.primary} ({formatCompactINR(data.fromInquiryValue || 0)})
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-emerald-500">Direct Order:</span>
                <strong className="text-emerald-500">
                  {data.secondary} ({formatCompactINR(data.directValue || 0)})
                </strong>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

const SHOW_LEAD_CHANNEL_PERFORMANCE = false;

const QUARTER_OPTIONS = [
  { value: 'Q1', label: 'Q1 (Jan – Mar)' },
  { value: 'Q2', label: 'Q2 (Apr – Jun)' },
  { value: 'Q3', label: 'Q3 (Jul – Sep)' },
  { value: 'Q4', label: 'Q4 (Oct – Dec)' },
];

const PERIOD_QUARTER_OPTIONS = [
  { value: 'ALL', label: 'Full Year' },
  ...QUARTER_OPTIONS,
];

const CYCLE_GROUP_OPTIONS = [
  { value: 'Salesperson', label: 'Salesperson' },
  { value: 'LeadSource', label: 'Lead Source' },
  { value: 'Region', label: 'Region' },
  { value: 'Category', label: 'Category' },
];

function getSectionDateRange(year, quarter) {
  if (quarter === 'ALL') {
    return {
      fromDate: toLocalISO(new Date(year, 0, 1)),
      toDate: toLocalISO(new Date(year, 11, 31)),
    };
  }
  return getQuarterMonthRange(year, quarter);
}

function CustomSalespersonTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{d.userName || 'Salesperson'}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span>Order Value:</span>
            <strong className="text-primary font-bold">{formatFullINR(d.orderValue || 0)}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Win %:</span>
            <strong className="text-emerald-600 font-bold">{Number(d.winPercent ?? 0).toFixed(0)}%</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Orders / Quotes:</span>
            <strong className="text-heading">{d.orders ?? 0} / {d.quotations ?? 0}</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span>Inquiries / Active Deals:</span>
            <strong className="text-heading">{d.inquiries ?? 0} / {d.activeDeals ?? 0}</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

function CustomSalesCycleTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    const inqToDeal = Number(d.averageInquiryToDealDays || 0);
    const dealToQuote = Number(d.averageDealToQuotationDays || 0);
    const quoteToOrder = Number(d.averageQuotationToOrderDays || 0);
    const totalDays = inqToDeal + dealToQuote + quoteToOrder;
    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs">
        <div className="font-semibold text-heading mb-1">{d.groupName || 'Group'}</div>
        <div className="text-text-muted font-mono space-y-0.5">
          <div className="flex justify-between gap-4">
            <span className="text-blue-600">Inq → Deal:</span>
            <strong className="text-heading">{inqToDeal.toFixed(1)} d</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-amber-600">Deal → Quote:</span>
            <strong className="text-heading">{dealToQuote.toFixed(1)} d</strong>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-emerald-600">Quote → Order:</span>
            <strong className="text-heading">{quoteToOrder.toFixed(1)} d</strong>
          </div>
          <div className="border-t border-border/60 pt-1 mt-1 flex justify-between gap-4">
            <span>Total Avg Cycle:</span>
            <strong className="text-primary font-bold">{totalDays.toFixed(1)} d</strong>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

const CLOSED_INQUIRY_STATUSES = new Set(['won', 'lost', 'closed', 'cancelled']);

function getQuarterMonthRange(year, quarter) {
  const qMap = { Q1: 0, Q2: 3, Q3: 6, Q4: 9 };
  const startMonth = qMap[quarter] ?? 0;
  return {
    startMonth,
    fromDate: toLocalISO(new Date(year, startMonth, 1)),
    toDate: toLocalISO(new Date(year, startMonth + 3, 0)),
  };
}

export default function SalesCrmTab({
  funnelData = [],
  leadSourcesData = [],
  quotationsData = [],
  latestQuotationsList = [],
  latestConfirmedOrdersList = [],
  pendingFollowUpItems = [],
  fromDate,
  toDate,
  inquirySummary = {},
  inquiriesList = [],
  inquiriesTotalCount = 0,
  dealsList = [],
  dealsTotalCount = 0,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();
  const [sourceMetric, setSourceMetric] = useState('value'); // 'value' | 'count'

  // Section-level Year + Quarter state for Monthly Inquiries (Total vs Pending)
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentQuarter = `Q${Math.floor(now.getMonth() / 3) + 1}`;
  const [inqYear, setInqYear] = useState(String(currentYear));
  const [inqQuarter, setInqQuarter] = useState(currentQuarter);
  const [quarterInquiries, setQuarterInquiries] = useState([]);
  const [quarterLoading, setQuarterLoading] = useState(false);

  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => ({
    value: String(y),
    label: String(y),
  }));

  useEffect(() => {
    let active = true;
    async function loadQuarterInquiries() {
      setQuarterLoading(true);
      try {
        const yNum = Number(inqYear) || currentYear;
        const { fromDate: qFrom, toDate: qTo } = getQuarterMonthRange(yNum, inqQuarter);
        const firstRes = await inquiryService.listInquiries({
          fromDate: qFrom,
          toDate: qTo,
          pageNumber: 1,
          pageSize: 100,
        });
        let items = Array.isArray(firstRes?.items) ? firstRes.items : Array.isArray(firstRes) ? firstRes : [];
        const totalPages = Number(firstRes?.totalPages || 1);
        if (totalPages > 1) {
          const last = Math.min(totalPages, 10);
          const rest = await Promise.allSettled(
            Array.from({ length: last - 1 }, (_, i) =>
              inquiryService.listInquiries({
                fromDate: qFrom,
                toDate: qTo,
                pageNumber: i + 2,
                pageSize: 100,
              })
            )
          );
          rest.forEach((r) => {
            if (r.status === 'fulfilled') {
              const more = Array.isArray(r.value?.items) ? r.value.items : [];
              items = items.concat(more);
            }
          });
        }
        if (active) setQuarterInquiries(items);
      } catch (err) {
        console.warn('Failed to load quarterly inquiries:', err);
        if (active) setQuarterInquiries([]);
      } finally {
        if (active) setQuarterLoading(false);
      }
    }
    loadQuarterInquiries();
    return () => {
      active = false;
    };
  }, [inqYear, inqQuarter, currentYear]);

  // Section-level state for Salesperson Performance (Combo Bar + Win % Line)
  const [spYear, setSpYear] = useState(String(currentYear));
  const [spQuarter, setSpQuarter] = useState(currentQuarter);
  const [spData, setSpData] = useState([]);
  const [spLoading, setSpLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSalespersonScorecard() {
      setSpLoading(true);
      try {
        const y = Number(spYear) || currentYear;
        const { fromDate: fDate, toDate: tDate } = getSectionDateRange(y, spQuarter);
        const firstRes = await reportService.getSalespersonScorecard({
          FromDate: fDate,
          ToDate: tDate,
          PageNumber: 1,
          PageSize: 50,
        });
        let items = Array.isArray(firstRes?.items) ? firstRes.items : Array.isArray(firstRes) ? firstRes : [];
        const totalPages = Number(firstRes?.totalPages || 1);
        if (totalPages > 1) {
          const last = Math.min(totalPages, 10);
          const rest = await Promise.allSettled(
            Array.from({ length: last - 1 }, (_, i) =>
              reportService.getSalespersonScorecard({
                FromDate: fDate,
                ToDate: tDate,
                PageNumber: i + 2,
                PageSize: 50,
              })
            )
          );
          rest.forEach((r) => {
            if (r.status === 'fulfilled') {
              const more = Array.isArray(r.value?.items) ? r.value.items : [];
              items = items.concat(more);
            }
          });
        }
        const normalized = items
          .map((row) => ({
            ...row,
            orderValue: Number(row.orderValue) || 0,
            winPercent: Number(row.winPercent) || 0,
          }))
          .sort((a, b) => b.orderValue - a.orderValue);
        if (active) setSpData(normalized);
      } catch (err) {
        console.warn('Failed to load salesperson scorecard:', err);
        if (active) setSpData([]);
      } finally {
        if (active) setSpLoading(false);
      }
    }
    loadSalespersonScorecard();
    return () => {
      active = false;
    };
  }, [spYear, spQuarter, currentYear]);

  // Section-level state for Sales Cycle Duration (Smooth AreaChart)
  const [cycleYear, setCycleYear] = useState(String(currentYear));
  const [cycleQuarter, setCycleQuarter] = useState(currentQuarter);
  const [cycleGroupBy, setCycleGroupBy] = useState('Salesperson');
  const [cycleData, setCycleData] = useState([]);
  const [cycleLoading, setCycleLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSalesCycle() {
      setCycleLoading(true);
      try {
        const y = Number(cycleYear) || currentYear;
        const { fromDate: fDate, toDate: tDate } = getSectionDateRange(y, cycleQuarter);
        const res = await reportService.getSalesCycle({
          FromDate: fDate,
          ToDate: tDate,
          groupBy: cycleGroupBy,
        });
        const items = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
        const normalized = items.map((row) => ({
          ...row,
          groupName: row.groupName || 'Unknown',
          averageInquiryToDealDays: Number(row.averageInquiryToDealDays) || 0,
          averageDealToQuotationDays: Number(row.averageDealToQuotationDays) || 0,
          averageQuotationToOrderDays: Number(row.averageQuotationToOrderDays) || 0,
        }));
        if (active) setCycleData(normalized);
      } catch (err) {
        console.warn('Failed to load sales cycle duration:', err);
        if (active) setCycleData([]);
      } finally {
        if (active) setCycleLoading(false);
      }
    }
    loadSalesCycle();
    return () => {
      active = false;
    };
  }, [cycleYear, cycleQuarter, cycleGroupBy, currentYear]);

  // Build 3-month chart data for selected Year & Quarter
  const yNum = Number(inqYear) || currentYear;
  const { startMonth } = getQuarterMonthRange(yNum, inqQuarter);
  const monthlyInqBuckets = [0, 1, 2].map((offset) => {
    const mIdx = startMonth + offset;
    const d = new Date(yNum, mIdx, 1);
    return {
      key: `${yNum}-${String(mIdx + 1).padStart(2, '0')}`,
      month: d.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
      total: 0,
      pending: 0,
      other: 0,
    };
  });
  const bucketByKey = Object.fromEntries(monthlyInqBuckets.map((b) => [b.key, b]));
  quarterInquiries.forEach((inq) => {
    const raw = inq.CreatedOn || inq.createdOn || inq.inquiryDate;
    if (!raw) return;
    const d = new Date(raw);
    if (isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!bucketByKey[key]) return;
    bucketByKey[key].total += 1;
    const statusLower = String(inq.Status || inq.status || '').trim().toLowerCase();
    if (!CLOSED_INQUIRY_STATUSES.has(statusLower)) {
      bucketByKey[key].pending += 1;
    }
  });
  monthlyInqBuckets.forEach((b) => {
    b.other = Math.max(0, b.total - b.pending);
  });

  // Extract totals dynamically from funnelData, quotes, deals & live inquirySummary
  const inquiryStage = funnelData.find((s) => s.stage?.toLowerCase().includes('inquir')) || {};
  const dealStage = funnelData.find((s) => s.stage?.toLowerCase().includes('deal')) || {};
  const quoteStage = funnelData.find((s) => s.stage?.toLowerCase().includes('quot')) || {};
  const wonStage = funnelData.find((s) => s.stage?.toLowerCase().includes('won') || s.stage?.toLowerCase().includes('order')) || {};

  const totalInquiries =
    inquiriesTotalCount ||
    inquirySummary.total ||
    inquiriesList.length ||
    inquiryStage.count ||
    0;
  const totalDeals =
    dealsTotalCount ||
    dealsList.length ||
    dealStage.count ||
    0;
  const totalQuotes =
    quotationsData.length ||
    quoteStage.count ||
    0;
  const dealsValue =
    Number(dealStage.value) ||
    dealsList.reduce((acc, d) => acc + (Number(d.negotiatedValue ?? d.expectedValue ?? d.dealValue) || 0), 0);
  const quotesValue =
    Number(quoteStage.value) ||
    quotationsData.reduce((acc, q) => acc + (Number(q.totalAmount) || 0), 0);
  // Compute Won Orders split: From Inquiry (orderSource === false) vs Direct Orders (orderSource === true)
  const confirmedOnlyOrders = latestConfirmedOrdersList.filter(
    (o) => String(o.orderStatus || o.status || '').toLowerCase() === 'confirmed'
  );
  const wonCount = wonStage.count || confirmedOnlyOrders.length || 0;
  const winRate =
    wonStage.conversionPercent ??
    (totalInquiries > 0 ? Math.round((wonCount / totalInquiries) * 100) : 0);
  const fromInquiryOrders = confirmedOnlyOrders.filter((o) => o.orderSource === false || o.isDirectOrder === false);
  const directOrders = confirmedOnlyOrders.filter((o) => o.orderSource === true || o.isDirectOrder === true);
  const wonBreakdown =
    confirmedOnlyOrders.length > 0
      ? {
          fromInquiryCount: fromInquiryOrders.length,
          fromInquiryValue: fromInquiryOrders.reduce((acc, o) => acc + (Number(o.totalAmount ?? o.grandTotal) || 0), 0),
          directCount: directOrders.length,
          directValue: directOrders.reduce((acc, o) => acc + (Number(o.totalAmount ?? o.grandTotal) || 0), 0),
        }
      : null;

  const dealInquiryKeys = new Set(
    dealsList.flatMap((d) => [d.inquiryNo, d.inquiryId].filter(Boolean).map(String))
  );
  const pipelineQuoteList = quotationsData.length > 0 ? quotationsData : latestQuotationsList;
  const fromDealQuotes = pipelineQuoteList.filter(
    (q) =>
      Boolean(q.dealId || q.dealNo) ||
      dealInquiryKeys.has(String(q.inquiryNo || '')) ||
      dealInquiryKeys.has(String(q.inquiryId || ''))
  );
  const fromInquiryDirectQuotes = pipelineQuoteList.filter(
    (q) =>
      !q.dealId &&
      !q.dealNo &&
      !dealInquiryKeys.has(String(q.inquiryNo || '')) &&
      !dealInquiryKeys.has(String(q.inquiryId || ''))
  );
  const fromDealQuoteCount = fromDealQuotes.length;
  const fromDealQuoteVal = fromDealQuotes.reduce((acc, q) => acc + (Number(q.totalAmount) || 0), 0);
  const fromInquiryQuoteCount = fromInquiryDirectQuotes.length;
  const fromInquiryQuoteVal = fromInquiryDirectQuotes.reduce((acc, q) => acc + (Number(q.totalAmount) || 0), 0);
  const totalPipelineQuotes = fromDealQuoteCount + fromInquiryQuoteCount || totalQuotes;

  const fromQuoteOrderCount = wonBreakdown ? wonBreakdown.fromInquiryCount : wonCount;
  const fromQuoteOrderVal = wonBreakdown ? wonBreakdown.fromInquiryValue : Number(wonStage.value) || 0;
  const directOrderCount = wonBreakdown ? wonBreakdown.directCount : 0;
  const directOrderVal = wonBreakdown ? wonBreakdown.directValue : 0;

  const salesPipelineData = [
    {
      stage: 'Deals',
      primary: totalDeals,
      secondary: 0,
      total: totalDeals,
      value: dealsValue,
      color: '#0EA5E9',
      secondaryColor: 'transparent',
    },
    {
      stage: 'Quotations',
      primary: fromDealQuoteCount,
      secondary: fromInquiryQuoteCount,
      total: totalPipelineQuotes,
      value: fromDealQuoteVal + fromInquiryQuoteVal || quotesValue,
      fromDealValue: fromDealQuoteVal,
      fromInquiryValue: fromInquiryQuoteVal,
      color: '#0076BA',
      secondaryColor: '#7DD3FC',
    },
    {
      stage: 'Orders',
      primary: fromQuoteOrderCount,
      secondary: directOrderCount,
      total: fromQuoteOrderCount + directOrderCount,
      value: fromQuoteOrderVal + directOrderVal,
      fromInquiryValue: fromQuoteOrderVal,
      directValue: directOrderVal,
      color: '#16A34A',
      secondaryColor: '#86EFAC',
    },
  ];
  const dealToQuoteRate = totalDeals > 0 ? Math.min(100, Math.round((fromDealQuoteCount / totalDeals) * 100)) : 0;
  const quoteToOrderRate =
    totalPipelineQuotes > 0 ? Math.min(100, Math.round((fromQuoteOrderCount / totalPipelineQuotes) * 100)) : 0;

  const quotationSource = latestQuotationsList.length > 0 ? latestQuotationsList : quotationsData;
  const latestQuotations = [...quotationSource]
    .sort((a, b) => {
      const da = (a.latestRevisionDate || a.quotationDate) ? new Date(a.latestRevisionDate || a.quotationDate).getTime() : 0;
      const db = (b.latestRevisionDate || b.quotationDate) ? new Date(b.latestRevisionDate || b.quotationDate).getTime() : 0;
      return db - da;
    })
    .slice(0, 5);

  const nowMs = Date.now();
  const oldestFollowUps = quarterInquiries
    .filter((inq) => {
      const statusLower = String(inq.Status || inq.status || '').trim().toLowerCase();
      return !CLOSED_INQUIRY_STATUSES.has(statusLower);
    })
    .map((inq) => {
      const rawDate = inq.CreatedOn || inq.createdOn || inq.inquiryDate;
      const createdMs = rawDate ? new Date(rawDate).getTime() : NaN;
      const daysPending = !isNaN(createdMs)
        ? Math.max(0, Math.floor((nowMs - createdMs) / 86400000))
        : 0;
      return {
        id: inq.id || inq.InquiryId,
        documentNo: inq.inquiryNo || inq.InquiryNo || `INQ-${inq.id || ''}`,
        documentType: inq.status || inq.Status || 'Inquiry',
        clientName: inq.CustomerName || inq.customerName || inq.ClientName || inq.clientName || '—',
        assignedToName: inq.assignedToName || inq.AssignedToName || '',
        daysPending,
      };
    })
    .sort((a, b) => b.daysPending - a.daysPending);

  const dateQuery = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('fromDate', fromDate);
    if (toDate) qp.set('toDate', toDate);
    const qs = qp.toString();
    return qs ? `?${qs}` : '';
  })();

  const confirmedOrdersLink = (() => {
    const qp = new URLSearchParams();
    if (fromDate) qp.set('fromDate', fromDate);
    if (toDate) qp.set('toDate', toDate);
    qp.set('status', 'Confirmed');
    return `/sales-orders?${qp.toString()}`;
  })();

  return (
    <div className="space-y-6">
      {/* ── 1. Top Sales KPIs Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Inquiries Received"
          value={totalInquiries}
          subtext="In the selected period"
          icon={IconInquiry}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate(`/inquiries${dateQuery}`)}
        />

        <MetricCard
          label="Active Deals"
          value={totalDeals}
          subtext={`Worth ${formatCompactINR(dealsValue)}`}
          icon={IconDeal}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate(`/deals${dateQuery}`)}
        />

        <MetricCard
          label="Quotations Sent"
          value={totalQuotes}
          subtext={`Worth ${formatCompactINR(quotesValue)}`}
          icon={IconQuotation}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => navigate(`/quotations${dateQuery}`)}
        />

        <MetricCard
          label="Inquiries Turned into Orders"
          value={`${winRate}%`}
          subtext={`${wonCount} orders from ${totalInquiries} inquiries`}
          icon={IconSalesOrder}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate(confirmedOrdersLink)}
        />
      </div>

      {/* ── 2. Inquiries by Month (Year + Quarter) & Oldest Pending Follow-ups ─ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <ChartCard
            title="Inquiries by Month"
            subtitle={`Total vs. pending inquiries (${inqQuarter} ${inqYear})`}
            actionText="View Inquiries"
            actionLink="/inquiries"
            minHeight="min-h-0"
            isLoading={quarterLoading}
          >
            <div className="space-y-3">
              {/* Year & Quarter Controls + Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[11px] text-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                    Total Inquiries
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
                    Pending Inquiries
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-28">
                    <SearchableSelect
                      id="inq-year-filter"
                      value={inqYear}
                      onChange={(e) => setInqYear(e.target.value)}
                      options={yearOptions}
                      placeholder="Year"
                    />
                  </div>
                  <div className="w-40">
                    <SearchableSelect
                      id="inq-quarter-filter"
                      value={inqQuarter}
                      onChange={(e) => setInqQuarter(e.target.value)}
                      options={QUARTER_OPTIONS}
                      placeholder="Quarter"
                    />
                  </div>
                </div>
              </div>

              <div className="w-full h-[220px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyInqBuckets}
                    margin={{ top: 20, right: 16, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip content={<CustomMonthlyInquiryTooltip />} />
                    <Bar
                      dataKey="pending"
                      stackId="inq"
                      name="Pending Inquiries"
                      fill="#D97706"
                      radius={[0, 0, 6, 6]}
                      barSize={32}
                    >
                      <LabelList
                        dataKey="pending"
                        position="center"
                        formatter={(v) => (Number(v) > 0 ? v : '')}
                        style={{ fill: '#FFFFFF', fontSize: 10, fontWeight: 700 }}
                      />
                    </Bar>
                    <Bar
                      dataKey="other"
                      stackId="inq"
                      name="Other Inquiries"
                      fill="#0076BA"
                      radius={[6, 6, 0, 0]}
                      barSize={32}
                    >
                      <LabelList
                        dataKey="total"
                        position="top"
                        formatter={(v) => (Number(v) > 0 ? v : '')}
                        style={{ fill: chartColors.textMuted || '#64748B', fontSize: 11, fontWeight: 600 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-1">
          <ChartCard
            title="Oldest Pending Follow-ups"
            subtitle={`Pending inquiries (${inqQuarter} ${inqYear})`}
            actionText="Full Report"
            actionLink="/reports/pending-follow-up"
            minHeight="min-h-0"
            isLoading={quarterLoading}
            isEmpty={!quarterLoading && oldestFollowUps.length === 0}
            emptyTitle="No pending follow-ups"
            emptyDescription="All inquiries in this quarter are up to date."
          >
            <div className="divide-y divide-border/60 -my-2 max-h-[270px] overflow-y-auto pr-1">
              {oldestFollowUps.map((item, idx) => {
                const days = Number(item.daysPending) || 0;
                return (
                  <div
                    key={item.id || `${item.documentNo}-${idx}`}
                    onClick={() =>
                      item.id
                        ? navigate(`/inquiries/${item.id}`, { state: { from: '/dashboard' } })
                        : navigate('/inquiries')
                    }
                    className="py-2.5 px-1 flex items-center justify-between gap-2.5 hover:bg-surface/50 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold font-mono text-heading truncate">
                          {item.documentNo}
                        </span>
                        {item.documentType && (
                          <Badge variant="role" size="xs">
                            {item.documentType}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-text-muted mt-0.5 truncate">
                        {item.clientName || '—'}
                        {item.assignedToName ? ` • ${item.assignedToName}` : ''}
                      </p>
                    </div>
                    <Badge
                      variant={days > 15 ? 'danger' : days > 7 ? 'warning' : 'info'}
                      size="xs"
                    >
                      {days}d
                    </Badge>
                  </div>
                );
              })}
            </div>
          </ChartCard>
        </div>
      </div>

      {/* ── 3. From Inquiry to Order & Sales Pipeline (Deals → Quote → Order) ─ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="From Inquiry to Order"
          subtitle="How many inquiries became deals, quotations and orders"
          actionText="View Inquiries"
          actionLink="/inquiries"
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && funnelData.length === 0}
          emptyTitle="Nothing to show yet"
          emptyDescription="No inquiries or deals found for the selected time filter."
        >
          <SalesFunnelChart
            data={funnelData}
            wonBreakdown={wonBreakdown}
            onStageClick={(stage) => {
              const qp = new URLSearchParams();
              if (fromDate) qp.set('fromDate', fromDate);
              if (toDate) qp.set('toDate', toDate);
              const qs = qp.toString();
              const suffix = qs ? `?${qs}` : '';
              if (stage.stage.includes('Inquir')) navigate(`/inquiries${suffix}`);
              else if (stage.stage.includes('Deal')) navigate(`/deals${suffix}`);
              else if (stage.stage.includes('Quot')) navigate(`/quotations${suffix}`);
              else if (stage.stage.includes('Won') || stage.stage.includes('Order')) navigate(`/sales-orders${suffix}`);
            }}
          />
        </ChartCard>

        <ChartCard
          title="Sales Pipeline"
          subtitle="Deals → Quotations → Orders (Quotation vs. Direct)"
          actionText="All Orders"
          actionLink={confirmedOrdersLink}
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && salesPipelineData.every((d) => d.total === 0)}
          emptyTitle="No pipeline activity"
          emptyDescription="No deals, quotations, or orders found in this period."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0EA5E9]" />
                Deals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                Deal → Quote
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#7DD3FC]" />
                Inquiry → Quote
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]" />
                Quote → Order
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#86EFAC]" />
                Direct Order
              </span>
            </div>

            <div className="w-full h-[210px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={salesPipelineData}
                  layout="vertical"
                  margin={{ top: 8, right: 44, left: 10, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    stroke={chartColors.textMuted || '#94A3B8'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    width={78}
                    stroke={chartColors.textMuted || '#64748B'}
                    fontSize={12}
                    fontWeight={600}
                    tickLine={false}
                    axisLine={false}
                  />
                  <RechartsTooltip content={<CustomPipelineTooltip />} />
                  <Bar dataKey="primary" stackId="pipe" barSize={28} radius={[6, 0, 0, 6]}>
                    {salesPipelineData.map((entry) => (
                      <Cell key={entry.stage} fill={entry.color} />
                    ))}
                    <LabelList
                      dataKey="primary"
                      position="center"
                      formatter={(v) => (Number(v) > 0 ? v : '')}
                      style={{ fill: '#FFFFFF', fontSize: 11, fontWeight: 700 }}
                    />
                  </Bar>
                  <Bar
                    dataKey="secondary"
                    stackId="pipe"
                    barSize={28}
                    radius={[0, 6, 6, 0]}
                  >
                    {salesPipelineData.map((entry) => (
                      <Cell key={`${entry.stage}-sec`} fill={entry.secondaryColor} />
                    ))}
                    <LabelList
                      dataKey="secondary"
                      position="center"
                      formatter={(v) => (Number(v) > 0 ? v : '')}
                      style={{ fill: '#0F172A', fontSize: 11, fontWeight: 700 }}
                    />
                    <LabelList
                      dataKey="total"
                      position="right"
                      formatter={(v) => (Number(v) > 0 ? v : '')}
                      style={{ fill: chartColors.textMuted || '#475569', fontSize: 11, fontWeight: 700 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/60">
              <div className="rounded-lg bg-surface/60 px-2.5 py-2 text-center">
                <div className="text-[11px] text-text-muted">Deal → Quotation</div>
                <div className="text-sm font-bold font-mono text-heading mt-0.5">{dealToQuoteRate}%</div>
                <div className="text-[10px] text-text-muted mt-0.5">
                  {fromDealQuoteCount} of {totalDeals} {totalDeals === 1 ? 'deal' : 'deals'} quoted
                  {fromInquiryQuoteCount > 0 ? ` • +${fromInquiryQuoteCount} direct` : ''}
                </div>
              </div>
              <div className="rounded-lg bg-surface/60 px-2.5 py-2 text-center">
                <div className="text-[11px] text-text-muted">Quotation → Order</div>
                <div className="text-sm font-bold font-mono text-emerald-600 mt-0.5">{quoteToOrderRate}%</div>
                <div className="text-[10px] text-text-muted mt-0.5">
                  {fromQuoteOrderCount} of {totalPipelineQuotes} {totalPipelineQuotes === 1 ? 'quote' : 'quotes'} won
                </div>
              </div>
              <div className="rounded-lg bg-surface/60 px-2.5 py-2 text-center">
                <div className="text-[11px] text-text-muted">Direct Orders</div>
                <div className="text-sm font-bold font-mono text-emerald-600 mt-0.5">
                  {directOrderCount} {directOrderCount === 1 ? 'Order' : 'Orders'}
                </div>
                <div className="text-[10px] text-text-muted mt-0.5">
                  {formatCompactINR(directOrderVal)} • Without quote
                </div>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* ── 4. Salesperson Performance & Sales Cycle Duration ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Salesperson Performance"
          subtitle={`Order value (₹) & Win % (${spQuarter === 'ALL' ? spYear : `${spQuarter} ${spYear}`})`}
          actionText="Full Report"
          actionLink="/reports/salesperson-scorecard"
          isLoading={spLoading}
          isEmpty={!spLoading && spData.length === 0}
          emptyTitle="No salesperson data"
          emptyDescription="No salesperson activity recorded for the selected period."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-[11px] text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                  Order Value (₹)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                  Win %
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="w-24">
                  <SearchableSelect
                    id="sp-year-filter"
                    value={spYear}
                    onChange={(e) => setSpYear(e.target.value)}
                    options={yearOptions}
                    placeholder="Year"
                  />
                </div>
                <div className="w-36">
                  <SearchableSelect
                    id="sp-quarter-filter"
                    value={spQuarter}
                    onChange={(e) => setSpQuarter(e.target.value)}
                    options={PERIOD_QUARTER_OPTIONS}
                    placeholder="Period"
                  />
                </div>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <div
                className="h-[240px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none"
                style={{ minWidth: `${Math.max(420, spData.length * 88)}px` }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={spData}
                    margin={{ top: 12, right: 8, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="userName"
                      interval={0}
                      tickFormatter={(v) => {
                        const first = String(v || '').trim().split(/\s+/)[0];
                        return first.length > 10 ? `${first.slice(0, 9)}…` : first;
                      }}
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      width={68}
                      tickFormatter={(v) => formatCompactINR(v)}
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      width={40}
                      domain={[0, 100]}
                      tickFormatter={(v) => `${v}%`}
                      stroke="#16A34A"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                  <RechartsTooltip content={<CustomSalespersonTooltip />} />
                  <Bar
                    yAxisId="left"
                    dataKey="orderValue"
                    name="Order Value"
                    fill="#0076BA"
                    radius={[6, 6, 0, 0]}
                    barSize={28}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="winPercent"
                    name="Win %"
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#16A34A', strokeWidth: 2, stroke: '#FFFFFF' }}
                    activeDot={{ r: 6 }}
                  />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Sales Cycle Duration"
          subtitle={`Avg stage days by ${cycleGroupBy} (${cycleQuarter === 'ALL' ? cycleYear : `${cycleQuarter} ${cycleYear}`})`}
          actionText="Full Report"
          actionLink="/reports/sales-cycle"
          isLoading={cycleLoading}
          isEmpty={!cycleLoading && cycleData.length === 0}
          emptyTitle="No sales cycle data"
          emptyDescription="No completed cycle records found for the selected filters."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" />
                  Inq → Deal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" />
                  Deal → Quote
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]" />
                  Quote → Order
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                <div className="w-[calc(50%-0.2rem)] sm:w-32">
                  <SearchableSelect
                    id="cycle-groupby-filter"
                    value={cycleGroupBy}
                    onChange={(e) => setCycleGroupBy(e.target.value)}
                    options={CYCLE_GROUP_OPTIONS}
                    placeholder="Group By"
                  />
                </div>
                <div className="w-[calc(50%-0.2rem)] sm:w-22">
                  <SearchableSelect
                    id="cycle-year-filter"
                    value={cycleYear}
                    onChange={(e) => setCycleYear(e.target.value)}
                    options={yearOptions}
                    placeholder="Year"
                  />
                </div>
                <div className="w-full sm:w-34">
                  <SearchableSelect
                    id="cycle-quarter-filter"
                    value={cycleQuarter}
                    onChange={(e) => setCycleQuarter(e.target.value)}
                    options={PERIOD_QUARTER_OPTIONS}
                    placeholder="Period"
                  />
                </div>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <div
                className="h-[240px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none"
                style={{ minWidth: `${Math.max(380, cycleData.length * 110)}px` }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={cycleData}
                    margin={{ top: 12, right: 16, left: -10, bottom: 0 }}
                  >
                  <defs>
                    <linearGradient id="cycleInqDeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="cycleDealQuote" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D97706" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#D97706" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="cycleQuoteOrder" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="groupName"
                    interval={0}
                    tickFormatter={(v) => {
                      const s = String(v || '').trim();
                      return s.length > 14 ? `${s.slice(0, 13)}…` : s;
                    }}
                    padding={{ left: 20, right: 20 }}
                    stroke={chartColors.textMuted || '#94A3B8'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${v}d`}
                    stroke={chartColors.textMuted || '#94A3B8'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <RechartsTooltip content={<CustomSalesCycleTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="averageInquiryToDealDays"
                    name="Inq → Deal"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#cycleInqDeal)"
                    dot={{ r: 3, fill: '#2563EB' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="averageDealToQuotationDays"
                    name="Deal → Quote"
                    stroke="#D97706"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#cycleDealQuote)"
                    dot={{ r: 3, fill: '#D97706' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="averageQuotationToOrderDays"
                    name="Quote → Order"
                    stroke="#16A34A"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#cycleQuoteOrder)"
                    dot={{ r: 3, fill: '#16A34A' }}
                  />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* ── 5. Lead Channel Performance ─────────────────────────────────────── */}
      {SHOW_LEAD_CHANNEL_PERFORMANCE && (
      <ChartCard
        title="Lead Channel Performance"
          subtitle="Inquiries, wins and order value by source"
          actionText="Full Report"
          actionLink={(() => {
            const qp = new URLSearchParams();
            if (fromDate) qp.set('FromDate', fromDate);
            if (toDate) qp.set('ToDate', toDate);
            const qs = qp.toString();
            return qs ? `/reports/lead-source-performance?${qs}` : '/reports/lead-source-performance';
          })()}
          isLoading={isLoading}
          error={error}
          isEmpty={!isLoading && leadSourcesData.length === 0}
          emptyTitle="No data yet"
          emptyDescription="No inquiry source activity in the selected period."
        >
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-3 text-[11px] text-text-muted">
              {sourceMetric === 'value' ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                  Order Value (₹)
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#0076BA]" />
                    Inquiries
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]" />
                    Won
                  </span>
                </>
              )}
            </div>
            <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSourceMetric('value')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  sourceMetric === 'value'
                    ? 'bg-primary text-white'
                    : 'text-text-muted hover:text-heading'
                }`}
              >
                Order Value
              </button>
              <button
                type="button"
                onClick={() => setSourceMetric('count')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  sourceMetric === 'count'
                    ? 'bg-primary text-white'
                    : 'text-text-muted hover:text-heading'
                }`}
              >
                Inquiries &amp; Won
              </button>
            </div>
          </div>
          <div className="w-full h-[230px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leadSourcesData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="sourceName"
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tickFormatter={(v) => (sourceMetric === 'value' ? formatCompactINR(v) : v)}
                  allowDecimals={sourceMetric === 'value'}
                  stroke={chartColors.textMuted || '#94A3B8'}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <RechartsTooltip content={<CustomLeadSourceTooltip />} />
                {sourceMetric === 'value' ? (
                  <Bar
                    dataKey="orderValue"
                    fill="#0076BA"
                    radius={[6, 6, 0, 0]}
                    barSize={28}
                  />
                ) : (
                  <>
                    <Bar
                      dataKey="inquiries"
                      name="Inquiries"
                      fill="#0076BA"
                      radius={[6, 6, 0, 0]}
                      barSize={20}
                    />
                    <Bar
                      dataKey="won"
                      name="Won"
                      fill="#16A34A"
                      radius={[6, 6, 0, 0]}
                      barSize={20}
                    />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {/* ── 5. High-Value Quotations Stream ─────────────────────────────────── */}
      <ChartCard
        title="Latest 5 Quotations"
        subtitle="Quotations sent to clients"
        actionText="View All Quotations"
        actionLink="/quotations"
        minHeight="min-h-0"
        isLoading={isLoading}
        isEmpty={!isLoading && latestQuotations.length === 0}
        emptyTitle="No quotations"
        emptyDescription="No quotations were sent in the selected period."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/70 text-text-muted font-medium">
                <th className="py-2.5 px-3">Quotation No</th>
                <th className="py-2.5 px-3">Latest Revision</th>
                <th className="py-2.5 px-3">Client</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {latestQuotations.map((q) => {
                const targetId = q.id ?? q.quotationId;
                const revNo = q.latestRevisionNo ?? q.revisionNo ?? q.currentRevision ?? 0;
                const revDate = q.latestRevisionDate || q.quotationDate;
                return (
                  <tr
                    key={q.quotationNo || targetId}
                    onClick={() =>
                      navigate(targetId ? `/quotations/${targetId}` : '/quotations', {
                        state: { from: '/dashboard' },
                      })
                    }
                    className="hover:bg-surface/50 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-semibold text-heading font-mono">
                      {q.quotationNo}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-heading">
                      Rev {revNo}
                    </td>
                    <td className="py-2.5 px-3 text-heading">{q.clientName || '—'}</td>
                    <td className="py-2.5 px-3 text-text-muted">{revDate ? formatDate(revDate) : '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium text-heading">
                      {formatFullINR(q.totalAmount ?? q.grandTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge variant={q.status === 'Won' ? 'success' : 'default'} size="xs">
                        {q.status || 'Active'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
