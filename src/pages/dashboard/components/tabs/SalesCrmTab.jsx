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
} from '../../../../constants/icons';
import { formatCompactINR, formatFullINR, toLocalISO } from '../../utils/dashboardFormatters';
import { chartColors } from '../../../../config/chartColors';
import { Badge, SearchableSelect, EmptyState } from '../../../../components/ui';
import { formatDate } from '../../../../utils/dateUtils';
import {
  reportService,
  dashboardService,
  regionService,
  productCategoriesService,
} from '../../../../services';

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

const REGION_SP_COLORS = [
  '#0076BA',
  '#16A34A',
  '#D97706',
  '#7C3AED',
  '#0EA5E9',
  '#EC4899',
  '#14B8A6',
  '#F97316',
];

function CustomRegionSalespersonTooltip({ active, payload, label, metric }) {
  if (active && payload && payload.length) {
    const row = payload[0]?.payload || {};
    const details = row.__details || {};
    const entries = Object.entries(details)
      .filter(([, d]) => (Number(d[metric]) || 0) > 0)
      .sort((a, b) => (Number(b[1][metric]) || 0) - (Number(a[1][metric]) || 0));

    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs max-w-[260px]">
        <div className="font-semibold text-heading mb-1">{label}</div>
        <div className="text-[11px] font-mono text-primary font-bold mb-1.5">
          Total: {metric === 'orderValue' ? formatFullINR(row.__total || 0) : row.__total || 0}
        </div>
        <div className="border-t border-border/60 pt-1.5 space-y-1">
          {entries.map(([name, d]) => (
            <div key={name} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-text-muted truncate">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: d.__color }}
                />
                <span className="truncate">{name}</span>
              </span>
              <span className="font-mono font-semibold text-heading shrink-0">
                {metric === 'orderValue'
                  ? formatCompactINR(d.orderValue || 0)
                  : metric === 'orders'
                    ? `${d.orders} ord`
                    : `${d.inquiries} inq`}
                {d.winPercent != null ? ` (${Number(d.winPercent).toFixed(0)}%)` : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

function CustomRegionProductTooltip({ active, payload, label, metric }) {
  if (active && payload && payload.length) {
    const row = payload[0]?.payload || {};
    const details = row.__details || {};
    const entries = Object.entries(details)
      .filter(([, d]) => (Number(d[metric]) || 0) > 0)
      .sort((a, b) => (Number(b[1][metric]) || 0) - (Number(a[1][metric]) || 0));

    return (
      <div className="bg-bg/95 backdrop-blur-md border border-border px-3.5 py-2.5 rounded-xl shadow-lg text-xs max-w-[280px]">
        <div className="font-semibold text-heading mb-1">{label}</div>
        <div className="text-[11px] font-mono text-primary font-bold mb-1.5">
          Total: {metric === 'orderValue' ? formatFullINR(row.__total || 0) : row.__total || 0}
        </div>
        <div className="border-t border-border/60 pt-1.5 space-y-1">
          {entries.map(([name, d]) => (
            <div key={name} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-text-muted truncate">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: d.__color }}
                />
                <span className="truncate">{name}</span>
              </span>
              <span className="font-mono font-semibold text-heading shrink-0">
                {metric === 'orderValue'
                  ? formatCompactINR(d.orderValue || 0)
                  : `${d.orderedQuantity} qty`}
              </span>
            </div>
          ))}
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
  salesOverview = null,
  leadSourcesData = [],
  fromDate,
  toDate,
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
  const [inquiriesMonthly, setInquiriesMonthly] = useState(null);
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
        const quarterNum = Number(String(inqQuarter).replace('Q', '')) || undefined;
        const res = await dashboardService.getInquiriesMonthly({
          year: yNum,
          quarter: quarterNum,
          pendingTop: 100,
        });
        if (active) setInquiriesMonthly(res || null);
      } catch (err) {
        console.warn('Failed to load quarterly inquiries:', err);
        if (active) setInquiriesMonthly(null);
      } finally {
        if (active) setQuarterLoading(false);
      }
    }
    loadQuarterInquiries();
    return () => {
      active = false;
    };
  }, [inqYear, inqQuarter, currentYear]);

  // Section-level state for Region-wise Salesperson Business & Region-wise Product Sales
  const [regionsList, setRegionsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
  const [spRegionId, setSpRegionId] = useState('ALL');
  const [spRegionMetric, setSpRegionMetric] = useState('orderValue'); // 'orderValue' | 'inquiries' | 'orders'
  const [regionSpRaw, setRegionSpRaw] = useState([]);
  const [regionSpLoading, setRegionSpLoading] = useState(false);

  const [prodRegionId, setProdRegionId] = useState('ALL');
  const [prodCategoryId, setProdCategoryId] = useState('ALL');
  const [prodMetric, setProdMetric] = useState('orderValue'); // 'orderValue' | 'orderedQuantity'
  const [regionProdRaw, setRegionProdRaw] = useState([]);
  const [regionProdLoading, setRegionProdLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDropdowns() {
      try {
        const [regRes, catRes] = await Promise.allSettled([
          regionService.listRegions({ pageSize: 100 }),
          productCategoriesService.listProductCategories({ pageSize: 100 }),
        ]);
        if (!active) return;
        if (regRes.status === 'fulfilled') {
          const list = Array.isArray(regRes.value?.items)
            ? regRes.value.items
            : Array.isArray(regRes.value)
              ? regRes.value
              : [];
          setRegionsList(list);
        }
        if (catRes.status === 'fulfilled') {
          const list = Array.isArray(catRes.value?.items)
            ? catRes.value.items
            : Array.isArray(catRes.value)
              ? catRes.value
              : [];
          setCategoriesList(list);
        }
      } catch (err) {
        console.warn('Failed to load region/category dropdowns:', err);
      }
    }
    loadDropdowns();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadRegionProductSales() {
      setRegionProdLoading(true);
      try {
        const params = { top: 5 };
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
        if (prodRegionId !== 'ALL') params.regionId = Number(prodRegionId);
        if (prodCategoryId !== 'ALL') params.categoryId = Number(prodCategoryId);
        const rows = await dashboardService.getRegionProductSales(params);
        const list = Array.isArray(rows) ? rows : [];
        const normalized = list.map((r) => ({
          ...r,
          regionName: r.regionName || `Region #${r.regionId}`,
          productName: r.productName || r.productCode || 'Product',
          orderValue: Number(r.orderValue) || 0,
          orderedQuantity: Number(r.orderedQuantity) || 0,
          orderCount: Number(r.orderCount) || 0,
        }));
        if (active) setRegionProdRaw(normalized);
      } catch (err) {
        console.warn('Failed to load region product sales:', err);
        if (active) setRegionProdRaw([]);
      } finally {
        if (active) setRegionProdLoading(false);
      }
    }
    loadRegionProductSales();
    return () => {
      active = false;
    };
  }, [fromDate, toDate, prodRegionId, prodCategoryId]);

  const prodCategoryOptions = [
    { value: 'ALL', label: 'All Categories' },
    ...categoriesList.map((c) => ({
      value: String(c.id ?? c.categoryId),
      label: c.categoryName || c.name || `Category #${c.id}`,
    })),
  ];

  // Group product sales rows by regionName with Top-5 products + Others stacked series
  const { regionProdChartData, regionProdSeries } = (() => {
    const activeRows = regionProdRaw.filter((r) => (Number(r[prodMetric]) || 0) > 0);
    const prodTotalMap = {};
    activeRows.forEach((r) => {
      prodTotalMap[r.productName] =
        (prodTotalMap[r.productName] || 0) + (Number(r[prodMetric]) || 0);
    });
    const sortedNames = Object.keys(prodTotalMap).sort(
      (a, b) => prodTotalMap[b] - prodTotalMap[a]
    );
    const topNames = sortedNames.slice(0, 5);
    const topSet = new Set(topNames);
    const hasOthers = sortedNames.length > 5;
    const seriesNames = hasOthers ? [...topNames, 'Others'] : topNames;

    const colorMap = Object.fromEntries(
      seriesNames.map((name, i) => [
        name,
        name === 'Others' ? '#94A3B8' : REGION_SP_COLORS[i % REGION_SP_COLORS.length],
      ])
    );

    const byRegion = {};
    activeRows.forEach((r) => {
      const val = Number(r[prodMetric]) || 0;
      const bucketName = topSet.has(r.productName) ? r.productName : 'Others';
      if (!byRegion[r.regionName]) {
        byRegion[r.regionName] = {
          regionName: r.regionName,
          __total: 0,
          __labelAnchor: 0,
          __details: {},
        };
      }
      byRegion[r.regionName][bucketName] = (byRegion[r.regionName][bucketName] || 0) + val;
      byRegion[r.regionName].__total += val;
      if (bucketName === 'Others') {
        const prev = byRegion[r.regionName].__details.Others || {
          orderValue: 0,
          orderedQuantity: 0,
          __color: colorMap.Others,
        };
        byRegion[r.regionName].__details.Others = {
          ...prev,
          orderValue: prev.orderValue + r.orderValue,
          orderedQuantity: prev.orderedQuantity + r.orderedQuantity,
        };
      } else {
        byRegion[r.regionName].__details[r.productName] = {
          ...r,
          __color: colorMap[r.productName],
        };
      }
    });

    const chartData = Object.values(byRegion).sort((a, b) => b.__total - a.__total);
    const series = seriesNames.map((name) => ({ name, color: colorMap[name] }));
    return { regionProdChartData: chartData, regionProdSeries: series };
  })();

  useEffect(() => {
    let active = true;
    async function loadRegionSalesperson() {
      setRegionSpLoading(true);
      try {
        const params = {};
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
        if (spRegionId !== 'ALL') params.regionId = Number(spRegionId);
        const rows = await dashboardService.getRegionSalespersonBusiness(params);
        const list = Array.isArray(rows) ? rows : [];
        const normalized = list.map((r) => ({
          ...r,
          regionName: r.regionName || `Region #${r.regionId}`,
          userName: r.userName || 'Salesperson',
          orderValue: Number(r.orderValue) || 0,
          orders: Number(r.orders) || 0,
          quotations: Number(r.quotations) || 0,
          inquiries: Number(r.inquiries) || 0,
        }));
        if (active) setRegionSpRaw(normalized);
      } catch (err) {
        console.warn('Failed to load region salesperson business:', err);
        if (active) setRegionSpRaw([]);
      } finally {
        if (active) setRegionSpLoading(false);
      }
    }
    loadRegionSalesperson();
    return () => {
      active = false;
    };
  }, [fromDate, toDate, spRegionId]);

  // Group rows by regionName with Top-6 salespeople + Others stacked series
  const { regionSpChartData, regionSpSeries } = (() => {
    const activeRows = regionSpRaw.filter((r) => (Number(r[spRegionMetric]) || 0) > 0);
    const spTotalMap = {};
    activeRows.forEach((r) => {
      spTotalMap[r.userName] = (spTotalMap[r.userName] || 0) + (Number(r[spRegionMetric]) || 0);
    });
    const sortedNames = Object.keys(spTotalMap).sort((a, b) => spTotalMap[b] - spTotalMap[a]);
    const topNames = sortedNames.slice(0, 6);
    const topSet = new Set(topNames);
    const hasOthers = sortedNames.length > 6;
    const seriesNames = hasOthers ? [...topNames, 'Others'] : topNames;

    const colorMap = Object.fromEntries(
      seriesNames.map((name, i) => [
        name,
        name === 'Others' ? '#94A3B8' : REGION_SP_COLORS[i % REGION_SP_COLORS.length],
      ])
    );

    const byRegion = {};
    activeRows.forEach((r) => {
      const val = Number(r[spRegionMetric]) || 0;
      const bucketName = topSet.has(r.userName) ? r.userName : 'Others';
      if (!byRegion[r.regionName]) {
        byRegion[r.regionName] = {
          regionName: r.regionName,
          __total: 0,
          __labelAnchor: 0,
          __details: {},
        };
      }
      byRegion[r.regionName][bucketName] = (byRegion[r.regionName][bucketName] || 0) + val;
      byRegion[r.regionName].__total += val;
      if (bucketName === 'Others') {
        const prev = byRegion[r.regionName].__details.Others || {
          orderValue: 0,
          inquiries: 0,
          orders: 0,
          winPercent: null,
          __color: colorMap.Others,
        };
        byRegion[r.regionName].__details.Others = {
          ...prev,
          orderValue: prev.orderValue + r.orderValue,
          inquiries: prev.inquiries + r.inquiries,
          orders: prev.orders + r.orders,
        };
      } else {
        byRegion[r.regionName].__details[r.userName] = { ...r, __color: colorMap[r.userName] };
      }
    });

    const chartData = Object.values(byRegion).sort((a, b) => b.__total - a.__total);
    const series = seriesNames.map((name) => ({ name, color: colorMap[name] }));
    return { regionSpChartData: chartData, regionSpSeries: series };
  })();

  const spRegionOptions = [
    { value: 'ALL', label: 'All Regions' },
    ...regionsList.map((r) => ({
      value: String(r.id ?? r.regionId),
      label: r.regionName || r.name || `Region #${r.id}`,
    })),
  ];

  // Section-level state for Salesperson Performance (Single-axis BarChart with Metric Toggle)
  const [spYear, setSpYear] = useState(String(currentYear));
  const [spQuarter, setSpQuarter] = useState(currentQuarter);
  const [spMetric, setSpMetric] = useState('orderValue'); // 'orderValue' | 'winPercent'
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

  // Build monthly inquiry buckets & pending follow-ups from GET /api/dashboard/inquiries-monthly
  const monthlyInqBuckets = (
    Array.isArray(inquiriesMonthly?.months) ? inquiriesMonthly.months : []
  ).map((m) => {
    const total = Number(m.totalInquiries) || 0;
    const pending = Number(m.pendingInquiries) || 0;
    return {
      key: m.monthKey,
      month: m.label || m.monthKey,
      total,
      pending,
      other: Math.max(0, total - pending),
    };
  });

  // Extract overview KPIs, Funnel, Sales Pipeline & Latest Quotations from GET /api/dashboard/sales-overview
  const kpis = salesOverview?.kpis || {};
  const totalInquiries = kpis.inquiriesReceived ?? 0;
  const totalDeals = kpis.activeDealsCount ?? 0;
  const dealsValue = Number(kpis.activeDealsValue) || 0;
  const totalQuotes = kpis.quotationsSentCount ?? 0;
  const quotesValue = Number(kpis.quotationsSentValue) || 0;

  const rawFunnel = Array.isArray(salesOverview?.funnel) ? salesOverview.funnel : [];
  const funnelData = rawFunnel.map((stage) => ({
    ...stage,
    hasAmount: stage.value != null,
    conversionPercent:
      totalInquiries > 0 ? Math.min(100, Math.round(((stage.count || 0) / totalInquiries) * 100)) : 0,
  }));

  const wonStage =
    rawFunnel.find(
      (s) => s.stage?.toLowerCase().includes('won') || s.stage?.toLowerCase().includes('order')
    ) || {};
  const sp = salesOverview?.salesPipeline || {};
  const wonBreakdown =
    (wonStage.fromInquiryCount ?? sp.ordersFromQuotationCount ?? 0) > 0 ||
    (wonStage.directCount ?? sp.directOrdersCount ?? 0) > 0
      ? {
          fromInquiryCount: Number(wonStage.fromInquiryCount ?? sp.ordersFromQuotationCount) || 0,
          fromInquiryValue: Number(wonStage.fromInquiryValue ?? sp.ordersFromQuotationValue) || 0,
          directCount: Number(wonStage.directCount ?? sp.directOrdersCount) || 0,
          directValue: Number(wonStage.directValue ?? sp.directOrdersValue) || 0,
        }
      : null;

  const pipelineDealsCount = sp.dealsCount ?? totalDeals;
  const pipelineDealsValue = Number(sp.dealsValue ?? dealsValue) || 0;
  const fromDealQuoteCount = Number(sp.quotationsFromDealCount) || 0;
  const fromDealQuoteVal = Number(sp.quotationsFromDealValue) || 0;
  const fromInquiryQuoteCount = Number(sp.quotationsFromInquiryCount) || 0;
  const fromInquiryQuoteVal = Number(sp.quotationsFromInquiryValue) || 0;
  const totalPipelineQuotes = fromDealQuoteCount + fromInquiryQuoteCount;

  const fromQuoteOrderCount = Number(sp.ordersFromQuotationCount ?? wonBreakdown?.fromInquiryCount) || 0;
  const fromQuoteOrderVal = Number(sp.ordersFromQuotationValue ?? wonBreakdown?.fromInquiryValue) || 0;
  const directOrderCount = Number(sp.directOrdersCount ?? wonBreakdown?.directCount) || 0;
  const directOrderVal = Number(sp.directOrdersValue ?? wonBreakdown?.directValue) || 0;

  const salesPipelineData = [
    {
      stage: 'Deals',
      primary: pipelineDealsCount,
      secondary: 0,
      total: pipelineDealsCount,
      value: pipelineDealsValue,
      color: '#0EA5E9',
      secondaryColor: 'transparent',
    },
    {
      stage: 'Quotations',
      primary: fromDealQuoteCount,
      secondary: fromInquiryQuoteCount,
      total: totalPipelineQuotes,
      value: fromDealQuoteVal + fromInquiryQuoteVal,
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
  const dealToQuoteRate =
    pipelineDealsCount > 0 ? Math.min(100, Math.round((fromDealQuoteCount / pipelineDealsCount) * 100)) : 0;
  const quoteToOrderRate =
    totalPipelineQuotes > 0 ? Math.min(100, Math.round((fromQuoteOrderCount / totalPipelineQuotes) * 100)) : 0;

  const latestQuotations = Array.isArray(salesOverview?.latestQuotations)
    ? salesOverview.latestQuotations.slice(0, 5)
    : [];

  const oldestFollowUps = (
    Array.isArray(inquiriesMonthly?.pendingFollowUps) ? inquiriesMonthly.pendingFollowUps : []
  ).map((f) => ({
    id: f.inquiryId,
    documentNo: f.inquiryNo || `INQ-${f.inquiryId || ''}`,
    documentType: f.status || 'Inquiry',
    clientName: f.clientName || '—',
    assignedToName: f.assignedToName || '',
    daysPending: Number(f.daysPending) || 0,
  }));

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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                        ? navigate(`/inquiries/${item.id}`, {
                            state: { from: '/dashboard', fromTitle: 'Back to Dashboard' },
                          })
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
                  {fromDealQuoteCount} of {pipelineDealsCount} {pipelineDealsCount === 1 ? 'deal' : 'deals'} quoted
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
          subtitle={`${spMetric === 'orderValue' ? 'Order value (₹)' : 'Win rate (%)'} by salesperson (${spQuarter === 'ALL' ? spYear : `${spQuarter} ${spYear}`})`}
          actionText="Full Report"
          actionLink="/reports/salesperson-scorecard"
          isLoading={spLoading}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
                {[
                  { id: 'orderValue', label: 'Order Value' },
                  { id: 'winPercent', label: 'Win %' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSpMetric(opt.id)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      spMetric === opt.id
                        ? 'bg-primary text-white'
                        : 'text-text-muted hover:text-heading'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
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

            {spData.length === 0 ? (
              <EmptyState
                title="No salesperson data"
                description="No salesperson activity recorded for the selected period."
              />
            ) : (
            <div className="w-full overflow-x-auto">
              <div
                className="h-[240px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none"
                style={{ minWidth: `${Math.max(420, spData.length * 88)}px` }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={[...spData].sort((a, b) => (b[spMetric] || 0) - (a[spMetric] || 0) || (b.orderValue || 0) - (a.orderValue || 0))}
                    margin={{ top: 18, right: 12, left: 4, bottom: 0 }}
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
                      width={spMetric === 'orderValue' ? 68 : 44}
                      domain={spMetric === 'winPercent' ? [0, 100] : ['auto', 'auto']}
                      tickFormatter={(v) => (spMetric === 'orderValue' ? formatCompactINR(v) : `${v}%`)}
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip content={<CustomSalespersonTooltip />} />
                    <Bar
                      dataKey={spMetric}
                      name={spMetric === 'orderValue' ? 'Order Value' : 'Win %'}
                      fill={spMetric === 'orderValue' ? '#0076BA' : '#16A34A'}
                      radius={[6, 6, 0, 0]}
                      barSize={28}
                    >
                      <LabelList
                        dataKey={spMetric}
                        position="top"
                        formatter={(v) =>
                          spMetric === 'orderValue'
                            ? Number(v) > 0
                              ? formatCompactINR(v)
                              : ''
                            : `${Number(v || 0).toFixed(0)}%`
                        }
                        fill={chartColors.textMuted || '#64748B'}
                        fontSize={10}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Sales Cycle Duration"
          subtitle={`Avg stage days by ${cycleGroupBy} (${cycleQuarter === 'ALL' ? cycleYear : `${cycleQuarter} ${cycleYear}`})`}
          actionText="Full Report"
          actionLink="/reports/sales-cycle"
          isLoading={cycleLoading}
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

            {cycleData.length === 0 ? (
              <EmptyState
                title="No sales cycle data"
                description="No completed cycle records found for the selected filters."
              />
            ) : (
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
            )}
          </div>
        </ChartCard>
      </div>

      {/* ── 5. Region-wise Salesperson Business & Region-wise Product Sales ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Region-wise Salesperson Business"
        subtitle={
          spRegionMetric === 'orderValue'
            ? 'Order value (₹ incl. tax) by salesperson per region'
            : spRegionMetric === 'orders'
              ? 'Confirmed orders by salesperson per region'
              : 'Inquiries handled by salesperson per region'
        }
        minHeight="min-h-0"
        isLoading={regionSpLoading}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
                {[
                  { id: 'orderValue', label: 'Order Value' },
                  { id: 'inquiries', label: 'Inquiries' },
                  { id: 'orders', label: 'Orders' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSpRegionMetric(opt.id)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      spRegionMetric === opt.id
                        ? 'bg-primary text-white'
                        : 'text-text-muted hover:text-heading'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="w-full sm:w-48">
                <SearchableSelect
                  id="sp-region-filter"
                  value={spRegionId}
                  onChange={(e) => setSpRegionId(e.target.value)}
                  options={spRegionOptions}
                  placeholder="Region"
                />
              </div>
            </div>
          </div>

          {regionSpChartData.length === 0 ? (
            <EmptyState
              title="No regional salesperson data"
              description="No salesperson activity recorded for the selected region and metric."
            />
          ) : (
          <>
          <div className="w-full overflow-x-auto">
            <div
              className="w-full h-[250px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none"
              style={{ minWidth: `${Math.max(360, regionSpChartData.length * 160)}px` }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={regionSpChartData}
                  margin={{ top: 24, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="regionName"
                    interval={0}
                    tickFormatter={(v) => {
                      const s = String(v || '').trim();
                      return s.length > 22 ? `${s.slice(0, 21)}…` : s;
                    }}
                    stroke={chartColors.textMuted || '#64748B'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    width={spRegionMetric === 'orderValue' ? 68 : 40}
                    allowDecimals={spRegionMetric === 'orderValue'}
                    tickFormatter={(v) =>
                      spRegionMetric === 'orderValue' ? formatCompactINR(v) : v
                    }
                    stroke={chartColors.textMuted || '#94A3B8'}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <RechartsTooltip
                    content={<CustomRegionSalespersonTooltip metric={spRegionMetric} />}
                  />
                  {regionSpSeries.map((s) => (
                    <Bar
                      key={s.name}
                      dataKey={s.name}
                      stackId="regSp"
                      fill={s.color}
                      barSize={44}
                      radius={[3, 3, 0, 0]}
                    />
                  ))}
                  <Bar
                    dataKey="__labelAnchor"
                    stackId="regSp"
                    fill="transparent"
                    barSize={44}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="__total"
                      position="top"
                      formatter={(v) =>
                        spRegionMetric === 'orderValue' ? formatCompactINR(v) : v
                      }
                      style={{
                        fill: chartColors.textMuted || '#475569',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-text-muted">
            {regionSpSeries.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                {s.name}
              </span>
            ))}
          </div>
          </>
          )}
        </div>
        </ChartCard>

        <ChartCard
          title="Top 5 Products by Region"
          subtitle={
            prodMetric === 'orderValue'
              ? 'Top products by region (line value before tax)'
              : 'Ordered quantity by product per region'
          }
          minHeight="min-h-0"
          isLoading={regionProdLoading}
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                <div className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]">
                  {[
                    { id: 'orderValue', label: 'Order Value' },
                    { id: 'orderedQuantity', label: 'Qty' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProdMetric(opt.id)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                        prodMetric === opt.id
                          ? 'bg-primary text-white'
                          : 'text-text-muted hover:text-heading'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="w-[calc(50%-0.2rem)] sm:w-36">
                  <SearchableSelect
                    id="prod-region-filter"
                    value={prodRegionId}
                    onChange={(e) => setProdRegionId(e.target.value)}
                    options={spRegionOptions}
                    placeholder="Region"
                  />
                </div>
                <div className="w-[calc(50%-0.2rem)] sm:w-40">
                  <SearchableSelect
                    id="prod-category-filter"
                    value={prodCategoryId}
                    onChange={(e) => setProdCategoryId(e.target.value)}
                    options={prodCategoryOptions}
                    placeholder="Category"
                  />
                </div>
              </div>
            </div>

            {regionProdChartData.length === 0 ? (
              <EmptyState
                title="No regional product sales"
                description="No confirmed inquiry-linked product sales found for the selected filters."
              />
            ) : (
            <>
            <div className="w-full overflow-x-auto">
              <div
                className="w-full h-[250px] [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none [&_svg]:outline-none"
                style={{ minWidth: `${Math.max(360, regionProdChartData.length * 160)}px` }}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={regionProdChartData}
                    margin={{ top: 24, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartColors.border || 'rgba(148, 163, 184, 0.2)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="regionName"
                      interval={0}
                      tickFormatter={(v) => {
                        const s = String(v || '').trim();
                        return s.length > 22 ? `${s.slice(0, 21)}…` : s;
                      }}
                      stroke={chartColors.textMuted || '#64748B'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      width={prodMetric === 'orderValue' ? 68 : 44}
                      allowDecimals={prodMetric === 'orderValue'}
                      tickFormatter={(v) =>
                        prodMetric === 'orderValue' ? formatCompactINR(v) : v
                      }
                      stroke={chartColors.textMuted || '#94A3B8'}
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      content={<CustomRegionProductTooltip metric={prodMetric} />}
                    />
                    {regionProdSeries.map((s) => (
                      <Bar
                        key={s.name}
                        dataKey={s.name}
                        stackId="regProd"
                        fill={s.color}
                        barSize={44}
                        radius={[3, 3, 0, 0]}
                      />
                    ))}
                    <Bar
                      dataKey="__labelAnchor"
                      stackId="regProd"
                      fill="transparent"
                      barSize={44}
                      isAnimationActive={false}
                    >
                      <LabelList
                        dataKey="__total"
                        position="top"
                        formatter={(v) =>
                          prodMetric === 'orderValue' ? formatCompactINR(v) : v
                        }
                        style={{
                          fill: chartColors.textMuted || '#475569',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-text-muted">
              {regionProdSeries.map((s) => (
                <span key={s.name} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="max-w-[140px] truncate" title={s.name}>
                    {s.name}
                  </span>
                </span>
              ))}
            </div>
            </>
            )}
          </div>
        </ChartCard>
      </div>

      {/* ── 6. Lead Channel Performance ─────────────────────────────────────── */}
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
