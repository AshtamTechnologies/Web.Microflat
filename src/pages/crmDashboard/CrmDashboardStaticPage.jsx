import { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
  ShoppingCart,
  Inbox,
  BarChart3,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  AlertTriangle,
  ArrowRight,
  UserCheck,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  FunnelChart,
  Funnel,
  LabelList,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

import {
  PageHeader,
  Card,
  Button,
  Badge,
  StatusBadge,
  ScrollableTabs,
  Select,
  TableContainer,
  Th,
  Td,
} from '../../components/ui';
import { chartColors } from '../../config/chartColors';
import {
  DATE_RANGE_OPTIONS,
  SCOPE_OPTIONS,
  SALES_KPIS,
  INQUIRY_TO_ORDER_FUNNEL,
  DEAL_STAGE_PIPELINE,
  LEAD_SOURCE_PERFORMANCE,
  LOST_BUSINESS_REASONS,
  SALESPERSON_SCORECARD,
  RECENT_SALES_RECORDS,
  CLIENT_KPIS,
  TOP_CLIENTS_BY_VALUE,
  CLIENT_REGIONAL_SPLIT,
  CLIENT_BUSINESS_SUMMARY,
  ORDERS_KPIS,
  MONTHLY_ORDER_BOOK,
  PRODUCT_CATEGORY_SALES,
  PO_PENDING_SO_LIST,
  RECENT_ORDER_CONFIRMATIONS,
  QUEUE_KPIS,
  MY_QUEUE_ITEMS,
  TODAYS_MEETINGS,
  DELEGATED_TO_ME_LIST,
} from './crmDashboardStaticData';

const TONE_ACCENTS = {
  primary: 'border-l-primary',
  success: 'border-l-success',
  warning: 'border-l-warning',
  danger: 'border-l-danger',
  info: 'border-l-info',
};

const DELTA_BADGE_VARIANT = {
  up: 'success',
  down: 'warning',
  neutral: 'neutral',
};

function KpiStrip({ items }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((kpi) => {
        const TrendIcon =
          kpi.trend === 'up' ? TrendingUp : kpi.trend === 'down' ? TrendingDown : Minus;

        return (
          <Card
            key={kpi.id}
            padding="sm"
            shadow
            className={`border-l-4 ${TONE_ACCENTS[kpi.tone] || 'border-l-primary'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-text-muted">{kpi.label}</span>
              <Badge variant={DELTA_BADGE_VARIANT[kpi.trend] || 'neutral'} size="sm">
                <TrendIcon className="w-3 h-3 mr-1" />
                {kpi.delta}
              </Badge>
            </div>
            <div className="mt-2 text-2xl font-bold text-heading font-mono tabular-nums tracking-tight">
              {kpi.value}
            </div>
            <p className="mt-1 text-xs text-text-muted truncate">{kpi.subtext}</p>
          </Card>
        );
      })}
    </div>
  );
}

function ChartTooltip({ active, payload, label, valueSuffix = '' }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-border bg-bg px-3 py-2 shadow-dropdown text-xs">
      {(label || payload[0]?.payload?.stage) && (
        <p className="font-semibold text-heading mb-1">
          {label || payload[0]?.payload?.stage}
        </p>
      )}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 text-text">
          <span className="text-text-muted">{entry.name}:</span>
          <span className="font-mono font-semibold tabular-nums text-heading">
            {entry.value}
            {valueSuffix}
          </span>
        </div>
      ))}
    </div>
  );
}

function FunnelTooltip({ active, payload, metric }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-lg border border-border bg-bg px-3 py-2.5 shadow-dropdown text-xs space-y-1">
      <p className="font-bold text-heading">{row.stage}</p>
      <div className="flex items-center justify-between gap-4">
        <span className="text-text-muted">Records:</span>
        <span className="font-mono font-semibold tabular-nums text-heading">{row.count}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-text-muted">Pipeline Value:</span>
        <span className="font-mono font-semibold tabular-nums text-heading">{row.valueLabel}</span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-border">
        <span className="text-text-muted">Stage Conversion:</span>
        <span className="font-mono font-semibold text-primary">
          {metric === 'value' ? row.valueLabel : row.conversionFromPrev}
        </span>
      </div>
    </div>
  );
}

function SalesTabContent() {
  const [funnelMetric, setFunnelMetric] = useState('count'); // 'count' | 'value'

  const funnelSeries = useMemo(
    () =>
      INQUIRY_TO_ORDER_FUNNEL.map((item) => ({
        ...item,
        metricValue: funnelMetric === 'count' ? item.count : Math.round(item.value / 100000),
        displayLabel:
          funnelMetric === 'count' ? `${item.stage} (${item.count})` : `${item.stage} (${item.valueLabel})`,
        fill: chartColors[item.colorKey] || chartColors.primary,
      })),
    [funnelMetric]
  );

  return (
    <div className="space-y-6">
      <KpiStrip items={SALES_KPIS} />

      {/* Row 2: Inquiry-to-Order Funnel (7 cols) + Deal Pipeline by Stage (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          className="lg:col-span-7"
          title="Inquiry → Order Conversion Funnel"
          subtitle="5-stage commercial progression from initial inquiry to confirmed sales order"
          shadow
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <span>Overall Win Rate:</span>
              <Badge variant="success" size="sm">
                20.3% (26 / 128)
              </Badge>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-bg p-0.5">
              <button
                type="button"
                onClick={() => setFunnelMetric('count')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  funnelMetric === 'count'
                    ? 'bg-primary text-on-primary'
                    : 'text-text-muted hover:text-heading'
                }`}
              >
                By Count
              </button>
              <button
                type="button"
                onClick={() => setFunnelMetric('value')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  funnelMetric === 'value'
                    ? 'bg-primary text-on-primary'
                    : 'text-text-muted hover:text-heading'
                }`}
              >
                By Value (₹ L)
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Tooltip content={<FunnelTooltip metric={funnelMetric} />} />
                <Funnel
                  dataKey="metricValue"
                  data={funnelSeries}
                  isAnimationActive={false}
                >
                  {funnelSeries.map((entry) => (
                    <Cell key={entry.stage} fill={entry.fill} />
                  ))}
                  <LabelList
                    position="center"
                    dataKey="displayLabel"
                    fill="#FFFFFF"
                    style={{ fontSize: 12, fontWeight: 600 }}
                  />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </div>

          {/* Stage-to-Stage Conversion Strip */}
          <div className="mt-4 pt-3 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-2">
            {INQUIRY_TO_ORDER_FUNNEL.slice(1).map((step, idx) => (
              <div
                key={step.stage}
                className="rounded-lg bg-bg border border-border px-2.5 py-2 flex flex-col gap-0.5"
              >
                <span className="text-2xs text-text-muted flex items-center gap-1 truncate">
                  {INQUIRY_TO_ORDER_FUNNEL[idx].stage}
                  <ArrowRight className="w-3 h-3 shrink-0" />
                  {step.stage}
                </span>
                <span className="text-xs font-bold font-mono tabular-nums text-heading">
                  {step.conversionFromPrev}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card
          className="lg:col-span-5"
          title="Deal Pipeline by Stage"
          subtitle="Active deal distribution (₹3.42 Cr total)"
          shadow
        >
          <div className="space-y-4">
            {DEAL_STAGE_PIPELINE.map((item) => (
              <div key={item.stage} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-heading">{item.stage}</span>
                  <span className="font-mono tabular-nums text-text-muted">
                    {item.count} deals • <strong className="text-heading">{item.valueLabel}</strong>
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-bg border border-border overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${item.share}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-border">
            <h4 className="text-xs font-bold text-heading mb-3">Lost Business Breakdown</h4>
            <div className="space-y-2.5">
              {LOST_BUSINESS_REASONS.map((loss) => (
                <div key={loss.reason} className="flex items-center justify-between text-xs">
                  <span className="text-text truncate pr-2">{loss.reason}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono tabular-nums text-text-muted">{loss.count}</span>
                    <Badge variant="neutral" size="sm">
                      {loss.share}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Row 3: Lead Source Performance + Salesperson Scorecard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          className="lg:col-span-6"
          title="Lead Source Performance"
          subtitle="Inquiries vs. converted orders by channel"
          shadow
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={LEAD_SOURCE_PERFORMANCE}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.border} vertical={false} />
                <XAxis
                  dataKey="source"
                  tick={{ fill: chartColors.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartColors.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="inquiries"
                  name="Inquiries"
                  fill={chartColors.brand300}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="won"
                  name="Orders Won"
                  fill={chartColors.primary}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          className="lg:col-span-6"
          title="Salesperson Scorecard"
          subtitle="Closed revenue & conversion efficiency by rep"
          shadow
          padding="none"
        >
          <TableContainer className="border-0 rounded-none" tableClassName="table-auto">
            <thead>
              <tr className="border-b border-border bg-table-header-bg">
                <Th>Salesperson</Th>
                <Th className="text-right">Inquiries</Th>
                <Th className="text-right">Won</Th>
                <Th className="text-right">Win %</Th>
                <Th className="text-right">Booked Value</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {SALESPERSON_SCORECARD.map((rep) => (
                <tr key={rep.id} className="hover:bg-table-row-hover transition-colors">
                  <Td className="font-medium text-heading">{rep.name}</Td>
                  <Td className="text-right font-mono tabular-nums">{rep.inquiries}</Td>
                  <Td className="text-right font-mono tabular-nums">{rep.dealsWon}</Td>
                  <Td className="text-right">
                    <Badge variant="info" size="sm">
                      {rep.winRate}
                    </Badge>
                  </Td>
                  <Td className="text-right font-mono font-semibold tabular-nums text-heading">
                    {rep.revenue}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableContainer>
        </Card>
      </div>

      {/* Row 4: Recent Inquiries & Active Deals */}
      <Card
        title="Priority Inquiries & Active Deals"
        subtitle="High-value commercial records requiring immediate follow-up"
        padding="none"
        shadow
      >
        <TableContainer className="border-0 rounded-none" tableClassName="table-auto">
          <thead>
            <tr className="border-b border-border bg-table-header-bg">
              <Th>Code</Th>
              <Th>Type</Th>
              <Th>Client</Th>
              <Th>Product Requirement</Th>
              <Th>Owner</Th>
              <Th className="text-right">Est. Value</Th>
              <Th>Next Follow-up</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {RECENT_SALES_RECORDS.map((row) => (
              <tr key={row.code} className="hover:bg-table-row-hover transition-colors">
                <Td className="font-mono text-xs font-semibold text-primary">{row.code}</Td>
                <Td>
                  <Badge variant={row.type === 'Deal' ? 'role' : 'neutral'} size="sm">
                    {row.type}
                  </Badge>
                </Td>
                <Td className="font-medium text-heading">{row.client}</Td>
                <Td className="text-text-muted max-w-xs truncate">{row.product}</Td>
                <Td>{row.owner}</Td>
                <Td className="text-right font-mono font-semibold tabular-nums text-heading">
                  {row.value}
                </Td>
                <Td className="text-xs">
                  <span
                    className={
                      row.followUp.startsWith('Overdue')
                        ? 'text-danger font-semibold'
                        : 'text-text-muted'
                    }
                  >
                    {row.followUp}
                  </span>
                </Td>
                <Td>
                  <StatusBadge status={row.status} size="sm" />
                </Td>
              </tr>
            ))}
          </tbody>
        </TableContainer>
      </Card>
    </div>
  );
}

function ClientTabContent() {
  return (
    <div className="space-y-6">
      <KpiStrip items={CLIENT_KPIS} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          className="lg:col-span-7"
          title="Top Clients by Order Value"
          subtitle="Highest revenue-generating customer accounts (₹ Lakhs)"
          shadow
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={TOP_CLIENTS_BY_VALUE.map((c) => ({
                  ...c,
                  valueLakhs: Number((c.value / 100000).toFixed(1)),
                }))}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 24, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.border} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: chartColors.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={145}
                  tick={{ fill: chartColors.text, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip valueSuffix=" L" />} />
                <Bar
                  dataKey="valueLakhs"
                  name="Order Value"
                  fill={chartColors.primary}
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          className="lg:col-span-5"
          title="Regional Client Footprint"
          subtitle="Registered accounts & revenue share by region"
          shadow
        >
          <div className="space-y-4">
            {CLIENT_REGIONAL_SPLIT.map((reg) => (
              <div key={reg.region} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-heading">{reg.region}</span>
                  <span className="font-mono tabular-nums text-text-muted">
                    {reg.clients} clients • <strong className="text-heading">{reg.orderValue}</strong>
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-bg border border-border overflow-hidden">
                  <div
                    className="h-full rounded-full bg-info"
                    style={{ width: `${reg.share}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card
        title="Client Business Summary"
        subtitle="Account-level inquiry, quotation, and confirmed order activity"
        padding="none"
        shadow
      >
        <TableContainer className="border-0 rounded-none" tableClassName="table-auto">
          <thead>
            <tr className="border-b border-border bg-table-header-bg">
              <Th>Client Code</Th>
              <Th>Client Name</Th>
              <Th>Region</Th>
              <Th className="text-right">Inquiries</Th>
              <Th className="text-right">Active Quotes</Th>
              <Th className="text-right">Confirmed Orders</Th>
              <Th className="text-right">Order Value</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {CLIENT_BUSINESS_SUMMARY.map((client) => (
              <tr key={client.code} className="hover:bg-table-row-hover transition-colors">
                <Td className="font-mono text-xs font-semibold text-primary">{client.code}</Td>
                <Td className="font-medium text-heading">{client.name}</Td>
                <Td className="text-text-muted">{client.region}</Td>
                <Td className="text-right font-mono tabular-nums">{client.inquiries}</Td>
                <Td className="text-right font-mono tabular-nums">{client.activeQuotes}</Td>
                <Td className="text-right font-mono tabular-nums">{client.confirmedOrders}</Td>
                <Td className="text-right font-mono font-semibold tabular-nums text-heading">
                  {client.totalValue}
                </Td>
                <Td>
                  <StatusBadge status={client.status} size="sm" />
                </Td>
              </tr>
            ))}
          </tbody>
        </TableContainer>
      </Card>
    </div>
  );
}

function OrdersTabContent() {
  return (
    <div className="space-y-6">
      <KpiStrip items={ORDERS_KPIS} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          className="lg:col-span-7"
          title="Monthly Order Book vs. Target"
          subtitle="Confirmed sales order value trend (₹ Lakhs)"
          shadow
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={MONTHLY_ORDER_BOOK}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.border} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: chartColors.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartColors.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip valueSuffix=" L" />} />
                <Area
                  type="monotone"
                  dataKey="target"
                  name="Target"
                  stroke={chartColors.gray400}
                  fill={chartColors.gray200}
                  fillOpacity={0.25}
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="confirmed"
                  name="Confirmed Orders"
                  stroke={chartColors.primary}
                  fill={chartColors.brand200}
                  fillOpacity={0.35}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          className="lg:col-span-5"
          title="Product Category Sales"
          subtitle="Revenue contribution by product family (₹ Lakhs)"
          shadow
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={PRODUCT_CATEGORY_SALES}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.border} vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fill: chartColors.textMuted, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartColors.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip valueSuffix=" L" />} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill={chartColors.success}
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottleneck Alert Table: Customer PO Received, Pending Sales Order */}
      <Card
        title="Customer POs Pending Sales Order Conversion"
        subtitle="Quotations with received Customer PO awaiting Order Confirmation entry"
        padding="none"
        shadow
        className="border-warning/40"
      >
        <TableContainer className="border-0 rounded-none" tableClassName="table-auto">
          <thead>
            <tr className="border-b border-border bg-table-header-bg">
              <Th>Quotation #</Th>
              <Th>Client</Th>
              <Th>Customer PO #</Th>
              <Th>PO Date</Th>
              <Th>Owner</Th>
              <Th>Aging</Th>
              <Th className="text-right">Order Value</Th>
              <Th className="text-right">Action</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {PO_PENDING_SO_LIST.map((po) => (
              <tr key={po.quotationNo} className="hover:bg-table-row-hover transition-colors">
                <Td className="font-mono text-xs font-semibold text-primary">{po.quotationNo}</Td>
                <Td className="font-medium text-heading">{po.client}</Td>
                <Td className="font-mono text-xs">{po.poNumber}</Td>
                <Td className="text-text-muted text-xs">{po.poDate}</Td>
                <Td>{po.owner}</Td>
                <Td>
                  <Badge variant="warning" size="sm">
                    {po.aging}
                  </Badge>
                </Td>
                <Td className="text-right font-mono font-semibold tabular-nums text-heading">
                  {po.value}
                </Td>
                <Td className="text-right">
                  <Button variant="secondary" size="sm">
                    Create Order
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableContainer>
      </Card>

      <Card
        title="Recent Order Confirmations & Delivery Schedule"
        subtitle="Confirmed sales orders and upcoming dispatch commitments"
        padding="none"
        shadow
      >
        <TableContainer className="border-0 rounded-none" tableClassName="table-auto">
          <thead>
            <tr className="border-b border-border bg-table-header-bg">
              <Th>Order #</Th>
              <Th>Client</Th>
              <Th>PO Reference</Th>
              <Th>Delivery Due</Th>
              <Th className="text-right">Order Value</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {RECENT_ORDER_CONFIRMATIONS.map((order) => (
              <tr key={order.orderNo} className="hover:bg-table-row-hover transition-colors">
                <Td className="font-mono text-xs font-semibold text-primary">{order.orderNo}</Td>
                <Td className="font-medium text-heading">{order.client}</Td>
                <Td className="font-mono text-xs text-text-muted">{order.poRef}</Td>
                <Td className="text-xs text-text-muted">{order.deliveryDue}</Td>
                <Td className="text-right font-mono font-semibold tabular-nums text-heading">
                  {order.value}
                </Td>
                <Td>
                  <StatusBadge status={order.status} size="sm" />
                </Td>
              </tr>
            ))}
          </tbody>
        </TableContainer>
      </Card>
    </div>
  );
}

function MyWorkQueueTabContent() {
  const [queueFilter, setQueueFilter] = useState('ALL');
  const [queueItems, setQueueItems] = useState(MY_QUEUE_ITEMS);

  const filteredQueue = useMemo(() => {
    if (queueFilter === 'ALL') return queueItems;
    return queueItems.filter((item) => item.dueCategory === queueFilter);
  }, [queueFilter, queueItems]);

  const toggleItemDone = (id) => {
    setQueueItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  return (
    <div className="space-y-6">
      <KpiStrip items={QUEUE_KPIS} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Personal Action Queue */}
        <Card
          className="lg:col-span-7"
          title="My Action Queue"
          subtitle="Assigned follow-ups, quote conversions, and order tasks"
          shadow
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'OVERDUE', label: 'Overdue' },
                { id: 'TODAY', label: 'Due Today' },
                { id: 'UPCOMING', label: 'Upcoming' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setQueueFilter(pill.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    queueFilter === pill.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-bg text-text-muted border border-border hover:text-heading'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-text-muted flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              {filteredQueue.length} items
            </span>
          </div>

          <div className="space-y-2.5">
            {filteredQueue.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleItemDone(item.id)}
                className={`rounded-lg border border-border bg-bg p-3 flex items-start gap-3 cursor-pointer transition-colors hover:border-primary/40 ${
                  item.done ? 'opacity-60' : ''
                }`}
              >
                <button
                  type="button"
                  aria-label="Toggle task completion"
                  className="mt-0.5 text-primary shrink-0 cursor-pointer"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-success" />
                  ) : (
                    <Circle className="w-4 h-4 text-text-muted" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {item.refCode}
                    </span>
                    <Badge variant="neutral" size="sm">
                      {item.module}
                    </Badge>
                    <Badge
                      variant={
                        item.priority === 'High'
                          ? 'danger'
                          : item.priority === 'Medium'
                          ? 'warning'
                          : 'info'
                      }
                      size="sm"
                    >
                      {item.priority}
                    </Badge>
                  </div>
                  <p
                    className={`mt-1 text-sm font-medium ${
                      item.done ? 'line-through text-text-muted' : 'text-heading'
                    }`}
                  >
                    {item.title}
                  </p>
                </div>

                <span
                  className={`text-xs whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    item.dueCategory === 'OVERDUE'
                      ? 'text-danger font-semibold'
                      : 'text-text-muted'
                  }`}
                >
                  {item.dueCategory === 'OVERDUE' && <AlertTriangle className="w-3.5 h-3.5" />}
                  {item.dueLabel}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Right: Today's Meetings + Delegated to Me */}
        <div className="lg:col-span-5 space-y-6">
          <Card
            title="Today’s Meetings"
            subtitle="Scheduled client & internal syncs"
            shadow
          >
            <div className="space-y-3">
              {TODAYS_MEETINGS.map((meeting) => (
                <div
                  key={meeting.id}
                  className="rounded-lg border border-border bg-bg p-3 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-primary font-mono font-medium">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{meeting.time}</span>
                    </div>
                    <p className="text-sm font-semibold text-heading truncate">{meeting.title}</p>
                    <p className="text-xs text-text-muted truncate">
                      {meeting.client} • {meeting.mode}
                    </p>
                  </div>
                  <StatusBadge status={meeting.status} size="sm" />
                </div>
              ))}
            </div>
          </Card>

          <Card
            title="Delegated to Me"
            subtitle="Active responsibilities assigned during colleague leave"
            shadow
          >
            <div className="space-y-3">
              {DELEGATED_TO_ME_LIST.map((del) => (
                <div
                  key={del.id}
                  className="rounded-lg border border-border bg-bg p-3 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-heading">
                      <UserCheck className="w-3.5 h-3.5 text-success shrink-0" />
                      <span>From: {del.fromUser}</span>
                    </div>
                    <p className="text-xs text-text">{del.scope}</p>
                    <div className="flex items-center gap-2 text-2xs text-text-muted">
                      <Calendar className="w-3 h-3" />
                      <span>{del.period}</span>
                      <span>•</span>
                      <span className="font-mono font-semibold text-heading">
                        {del.openItems} open
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={del.status} size="sm" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function CrmDashboardStaticPage() {
  const [activeTab, setActiveTab] = useState('sales');
  const [dateRange, setDateRange] = useState('THIS_MONTH');
  const [scope, setScope] = useState('ALL');

  const tabs = [
    { id: 'sales', label: 'Sales', icon: BarChart3, badge: 128 },
    { id: 'client', label: 'Client', icon: Users, badge: 214 },
    { id: 'orders', label: 'Orders', icon: ShoppingCart, badge: 5 },
    { id: 'queue', label: 'My Work Queue', icon: Inbox, badge: 9 },
  ];

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      <PageHeader
        title="CRM & Commercial Dashboard"
        subtitle="Zoho / Odoo-inspired workspace for Sales, Clients, Orders & My Work Queue"
        icon={BarChart3}
        showProcessFlow={false}
        badge={
          <Badge variant="info" size="sm">
            Static UI Preview
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-48">
              <Select
                size="sm"
                aria-label="Date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                options={DATE_RANGE_OPTIONS}
              />
            </div>
            <div className="w-44">
              <Select
                size="sm"
                aria-label="Data scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                options={SCOPE_OPTIONS}
              />
            </div>
            <Button variant="primary" size="sm" leftIcon={Plus}>
              New Inquiry
            </Button>
          </div>
        }
      />

      <ScrollableTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="underline"
      />

      {activeTab === 'sales' && <SalesTabContent />}
      {activeTab === 'client' && <ClientTabContent />}
      {activeTab === 'orders' && <OrdersTabContent />}
      {activeTab === 'queue' && <MyWorkQueueTabContent />}
    </div>
  );
}
