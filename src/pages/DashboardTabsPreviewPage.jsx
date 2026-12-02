/**
 * DashboardTabsPreviewPage.jsx — STATIC multi-tab design mockup of the proposed Dashboard.
 *
 * Purpose: get team approval on the tabbed layout. 100% hardcoded sample data —
 * no API calls, no services, no shared dashboard components.
 * The live dashboard (DashboardPage.jsx) is untouched and still on /dashboard.
 * Route: /dashboard-preview-tabs
 *
 * Each tab lists (in a small footer) the existing API that will feed it in the dynamic version.
 */

import { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';
import {
  Plus, RefreshCw, ChevronDown, ArrowUpRight, ArrowDownRight, ChevronRight, Calendar,
  AlertTriangle, Clock, TrendingUp, ShoppingCart, Users, ListChecks, Video,
} from 'lucide-react';
import SalesFunnelChart from './dashboard/components/widgets/SalesFunnelChart';

/* ───────────────────────── Palette & shared sample data ───────────────────────── */

const BRAND = '#0076BA';
const GREEN = '#16A34A';
const RED = '#DC2626';
const AMBER = '#D97706';
const PURPLE = '#7C3AED';
const SLATE = '#94A3B8';

const PERIODS = ['This Month', 'Last Month', 'This Quarter', 'FY 2026-27', 'Custom Range'];
const NEW_ITEMS = ['New Inquiry', 'New Quotation', 'New Purchase Requisition', 'Add Vendor', 'Schedule Meeting'];

const TABS = [
  { id: 'sales', label: 'Sales & CRM', icon: TrendingUp },
  { id: 'orders', label: 'Orders & Delivery', icon: ShoppingCart },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'work', label: 'My Work', icon: ListChecks },
];

const REVENUE = [
  { m: 'Apr', v: 148 }, { m: 'May', v: 172 }, { m: 'Jun', v: 156 }, { m: 'Jul', v: 201 },
  { m: 'Aug', v: 188 }, { m: 'Sep', v: 236 }, { m: 'Oct', v: 219 }, { m: 'Nov', v: 264 },
];

const FUNNEL = [
  { stage: 'Inquiries', count: 184, value: null, hasAmount: false, conversionPercent: 100 },
  { stage: 'Deals', count: 62, value: 48200000, hasAmount: true, conversionPercent: 34 },
  { stage: 'Quotations', count: 97, value: 36400000, hasAmount: true, conversionPercent: 53 },
  { stage: 'Won Orders', count: 41, value: 23600000, hasAmount: true, conversionPercent: 22 },
];

const CLIENTS = [
  { name: 'Reliance Industries', value: 58.4 },
  { name: 'Larsen & Toubro', value: 46.1 },
  { name: 'Tata Projects', value: 38.7 },
  { name: 'Adani Enterprises', value: 31.2 },
  { name: 'Thermax Ltd', value: 24.9 },
  { name: 'Godrej & Boyce', value: 17.3 },
];

const SOURCES = [
  { name: 'Website', value: 38, color: BRAND },
  { name: 'Referral', value: 27, color: GREEN },
  { name: 'Trade Show', value: 18, color: AMBER },
  { name: 'Cold Outreach', value: 11, color: PURPLE },
  { name: 'Other', value: 6, color: SLATE },
];

const TASKS = [
  { title: 'Follow up — L&T quotation QT-2026-0412', due: '3 days overdue', tone: 'danger' },
  { title: 'Approve PR-0188 (Valves, Thermax)', due: '1 day overdue', tone: 'danger' },
  { title: 'Client meeting — Tata Projects', due: 'Today, 4:00 PM', tone: 'warning' },
  { title: 'Send revised quote — Adani Ent.', due: 'Today', tone: 'warning' },
  { title: 'Review deal DL-0071 negotiation', due: 'Tomorrow', tone: 'info' },
];

const QUOTES = [
  { no: 'QT-2026-0431', client: 'Reliance Industries', date: '01 Dec 2026', amt: '₹ 18,40,000', status: 'Sent' },
  { no: 'QT-2026-0430', client: 'Larsen & Toubro', date: '30 Nov 2026', amt: '₹ 9,75,500', status: 'Negotiation' },
  { no: 'QT-2026-0427', client: 'Tata Projects', date: '28 Nov 2026', amt: '₹ 24,10,000', status: 'Won' },
  { no: 'QT-2026-0424', client: 'Thermax Ltd', date: '26 Nov 2026', amt: '₹ 6,32,000', status: 'Sent' },
  { no: 'QT-2026-0419', client: 'Godrej & Boyce', date: '24 Nov 2026', amt: '₹ 3,88,750', status: 'Lost' },
];

const ORDERS = [
  { no: 'SO-2026-0158', client: 'Tata Projects', po: 'TP/PO/8841', date: '01 Dec 2026', amt: '₹ 24,10,000' },
  { no: 'SO-2026-0157', client: 'Adani Enterprises', po: 'AE-2290', date: '29 Nov 2026', amt: '₹ 12,60,000' },
  { no: 'SO-2026-0155', client: 'Reliance Industries', po: 'RIL-77310', date: '27 Nov 2026', amt: '₹ 31,25,000' },
  { no: 'SO-2026-0152', client: 'Thermax Ltd', po: 'THX/1145', date: '25 Nov 2026', amt: '₹ 7,90,000' },
  { no: 'SO-2026-0149', client: 'Larsen & Toubro', po: 'LT-5502', date: '22 Nov 2026', amt: '₹ 15,48,000' },
];

const STATUS_STYLE = {
  Sent: 'bg-sky-50 text-sky-700 border-sky-200',
  Negotiation: 'bg-amber-50 text-amber-700 border-amber-200',
  Won: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Lost: 'bg-red-50 text-red-700 border-red-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'On Track': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'At Risk': 'bg-amber-50 text-amber-700 border-amber-200',
  Delayed: 'bg-red-50 text-red-700 border-red-200',
  Completed: 'bg-sky-50 text-sky-700 border-sky-200',
  Valid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Expiring Soon': 'bg-amber-50 text-amber-700 border-amber-200',
  Expired: 'bg-red-50 text-red-700 border-red-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
};

/* ───────────────────────── Building blocks ───────────────────────── */

function Card({ title, subtitle, action, children, className = '', bodyClass = 'p-4' }) {
  return (
    <section className={`bg-bg border border-border rounded-lg ${className}`}>
      <header className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-3 border-b border-border/70">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-heading leading-tight">{title}</h2>
          {subtitle && <p className="text-[11px] text-text-muted mt-0.5">{subtitle}</p>}
        </div>
        {action && (
          <button type="button" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5 shrink-0 cursor-pointer">
            {action} <ChevronRight size={13} />
          </button>
        )}
      </header>
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

/** KPI card. */
function Kpi({ label, value, sub }) {
  return (
    <div className="bg-bg border border-border rounded-lg p-4 flex flex-col gap-1.5">
      <span className="text-xs font-medium text-text-muted">{label}</span>
      <span className="text-2xl font-semibold text-heading tracking-tight leading-none">{value}</span>
      {sub && <span className="text-[11px] text-text-muted truncate">{sub}</span>}
    </div>
  );
}

function KpiGrid({ children, cols = 'xl:grid-cols-6' }) {
  return <div className={`grid grid-cols-2 md:grid-cols-3 ${cols} gap-3`}>{children}</div>;
}

function Chip({ tone, children }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${STATUS_STYLE[tone] || STATUS_STYLE.info}`}>
      {children}
    </span>
  );
}

function RankBars({ items, unit = '₹', suffix = '', color = BRAND }) {
  const max = Math.max(...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((c) => (
        <li key={c.name}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-heading truncate pr-2">{c.name}</span>
            <span className="font-medium text-heading">{unit} {c.value}{suffix}</span>
          </div>
          <div className="h-1.5 rounded-full bg-surface">
            <div className="h-full rounded-full" style={{ width: `${(c.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Funnel({ items = FUNNEL }) {
  return (
    <div className="space-y-3.5">
      {items.map((f, i) => (
        <div key={f.stage}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-medium text-heading">{f.stage}</span>
            <span className="text-text-muted"><strong className="text-heading">{f.count}</strong> · {f.pct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-surface overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${f.pct}%`, background: BRAND, opacity: 1 - i * 0.18 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Donut({ data, centerValue, centerLabel }) {
  return (
    <div className="flex items-center gap-4">
      <div className="w-36 h-36 shrink-0 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={44} outerRadius={64} paddingAngle={2} stroke="none">
              {data.map((s) => <Cell key={s.name} fill={s.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-lg font-semibold text-heading leading-none">{centerValue}</span>
          <span className="text-[10px] text-text-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-2 flex-1 min-w-0">
        {data.map((s) => (
          <li key={s.name} className="flex items-center justify-between text-xs gap-2">
            <span className="inline-flex items-center gap-2 text-heading truncate">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: s.color }} />
              {s.name}
            </span>
            <span className="text-text-muted">{s.value}{s.suffix ?? '%'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrendArea({ data, unit = '₹', suffix = ' L', height = 'h-60', color = BRAND, id = 'a' }) {
  return (
    <div className={height}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="m" tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
          <YAxis tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
          <Tooltip formatter={(v) => [`${unit} ${v}${suffix}`, '']} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2.2} fill={`url(#fill-${id})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function ColumnChart({ data, xKey = 'name', bars, height = 'h-56' }) {
  return (
    <div className={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
          <YAxis tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
          {bars.map((b) => (
            <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[4, 4, 0, 0]} barSize={bars.length > 1 ? 14 : 26} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Legend({ items }) {
  return (
    <div className="flex items-center gap-4 text-[11px] text-text-muted mb-1">
      {items.map((i) => (
        <span key={i.name} className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: i.color }} />{i.name}
        </span>
      ))}
    </div>
  );
}

function Table({ cols, rows, align = [] }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-text-muted bg-surface/60">
          {cols.map((c, i) => (
            <th key={c} className={`font-medium py-2 px-4 ${align[i] === 'r' ? 'text-right' : ''}`}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border/60">
        {rows.map((r, ri) => (
          <tr key={ri} className="hover:bg-surface/60 cursor-pointer">
            {r.map((cell, ci) => (
              <td key={ci} className={`py-2.5 px-4 text-heading ${align[ci] === 'r' ? 'text-right whitespace-nowrap' : ''}`}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const link = (t) => <span className="font-semibold text-primary">{t}</span>;
const muted = (t) => <span className="text-text-muted">{t}</span>;
const strong = (t) => <span className="font-medium">{t}</span>;

function TaskList({ tasks }) {
  return (
    <ul className="divide-y divide-border/60">
      {tasks.map((t) => (
        <li key={t.title} className="flex items-start gap-3 px-4 py-2.5 hover:bg-surface/60 cursor-pointer">
          <span className="mt-0.5 text-text-muted">
            {t.tone === 'danger' ? <AlertTriangle size={14} className="text-red-600" /> : <Clock size={14} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-heading truncate">{t.title}</div>
            <div className="mt-1"><Chip tone={t.tone}>{t.due}</Chip></div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function DataSource({ apis }) {
  return (
    <p className="text-[11px] text-text-muted pt-1">
      <span className="font-medium">Data source (dynamic build):</span> {apis}
    </p>
  );
}

/* ───────────────────────── Tabs ───────────────────────── */

function OverviewTab() {
  return (
    <div className="space-y-4">
      <KpiGrid>
        <Kpi label="Inquiries" value="184" delta={12.4} spark={[22, 28, 25, 31, 29, 36, 41]} sub="In the selected period" />
        <Kpi label="Active Deals" value="62" delta={6.8} spark={[30, 32, 31, 35, 38, 37, 41]} sub="₹ 4.82 Cr pipeline" />
        <Kpi label="Quotations Sent" value="97" delta={-3.1} spark={[18, 22, 20, 19, 23, 21, 18]} sub="₹ 3.10 Cr quoted" />
        <Kpi label="Orders Confirmed" value="41" delta={18.2} spark={[5, 7, 6, 9, 8, 11, 12]} sub="In the selected period" />
        <Kpi label="Order Value" value="₹ 2.36 Cr" delta={9.5} spark={[12, 15, 14, 19, 18, 22, 25]} sub="Confirmed orders" />
        <Kpi label="Win Rate" value="22.3%" delta={2.1} spark={[18, 19, 20, 19, 21, 22, 22]} sub="Inquiry → Order" />
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Confirmed Order Value" subtitle="Month by month, ₹ lakh" action="All sales orders">
          <TrendArea data={REVENUE} id="ov" />
        </Card>
        <Card title="Inquiry to Order" subtitle="Where inquiries drop off" action="View inquiries">
          <SalesFunnelChart data={FUNNEL} />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Top Clients" subtitle="By confirmed order value (₹ lakh)" action="Full report">
          <RankBars items={CLIENTS} />
        </Card>
        <Card title="Lead Sources" subtitle="Share of inquiries" action="Full report">
          <Donut data={SOURCES} centerValue="184" centerLabel="inquiries" />
        </Card>
        <Card title="My Work Queue" subtitle="2 overdue · 2 due today · 1 upcoming" action="Open queue" bodyClass="p-0">
          <TaskList tasks={TASKS} />
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card title="Latest Quotations" action="View all" bodyClass="p-0 overflow-x-auto">
          <Table
            cols={['Quotation', 'Client', 'Amount', 'Status']}
            align={['', '', 'r', '']}
            rows={QUOTES.map((q) => [
              <div key="a">{link(q.no)}<div className="text-[11px] text-text-muted">{q.date}</div></div>,
              q.client, strong(q.amt), <Chip key="s" tone={q.status}>{q.status}</Chip>,
            ])}
          />
        </Card>
        <Card title="Latest Confirmed Orders" action="View all" bodyClass="p-0 overflow-x-auto">
          <Table
            cols={['Order', 'Client', 'Client PO', 'Amount']}
            align={['', '', '', 'r']}
            rows={ORDERS.map((o) => [
              <div key="a">{link(o.no)}<div className="text-[11px] text-text-muted">{o.date}</div></div>,
              o.client, muted(o.po), strong(o.amt),
            ])}
          />
        </Card>
      </div>
      <DataSource apis="getSalesFunnel, getOrderBook, getClientBusiness, getLeadSourcePerformance, listQueue, listQuotations, listOrderConfirmations" />
    </div>
  );
}

function SalesTab() {
  const [selectedBucket, setSelectedBucket] = useState('ALL');

  const agingBuckets = [
    { id: '0-7', label: '0–7 Days', count: 68, color: BRAND },
    { id: '8-15', label: '8–15 Days', count: 52, color: '#0284C7' },
    { id: '16-30', label: '16–30 Days', count: 41, color: AMBER },
    { id: '30+', label: '30+ Days', count: 23, color: RED },
  ];

  const agingInquiries = [
    { no: 'IN-2026-0284', client: 'Godrej & Boyce', owner: 'Rahul S.', stage: 'Proposal', days: 38, bucket: '30+', tone: 'danger' },
    { no: 'IN-2026-0291', client: 'Thermax Ltd', owner: 'Priya M.', stage: 'Tech Review', days: 32, bucket: '30+', tone: 'danger' },
    { no: 'IN-2026-0305', client: 'Adani Enterprises', owner: 'Rahul S.', stage: 'Quoted', days: 24, bucket: '16-30', tone: 'warning' },
    { no: 'IN-2026-0312', client: 'Larsen & Toubro', owner: 'Amit K.', stage: 'Negotiation', days: 18, bucket: '16-30', tone: 'warning' },
    { no: 'IN-2026-0321', client: 'Tata Projects', owner: 'Priya M.', stage: 'Qualified', days: 11, bucket: '8-15', tone: 'info' },
    { no: 'IN-2026-0334', client: 'Reliance Industries', owner: 'Amit K.', stage: 'New', days: 4, bucket: '0-7', tone: 'info' },
  ];

  const visibleInquiries =
    selectedBucket === 'ALL'
      ? agingInquiries
      : agingInquiries.filter((item) => item.bucket === selectedBucket);

  const selectedLabel =
    selectedBucket === 'ALL'
      ? 'All open inquiries (oldest first)'
      : `Filtered: ${agingBuckets.find((b) => b.id === selectedBucket)?.label || ''} bucket`;

  return (
    <div className="space-y-4">
      <KpiGrid>
        <Kpi label="Inquiries" value="184" delta={12.4} spark={[22, 28, 25, 31, 29, 36, 41]} sub="In the selected period" />
        <Kpi label="Active Deals" value="62" delta={6.8} spark={[30, 32, 31, 35, 38, 37, 41]} sub="₹ 4.82 Cr pipeline" />
        <Kpi label="Quotations Sent" value="97" delta={-3.1} spark={[18, 22, 20, 19, 23, 21, 18]} sub="₹ 3.10 Cr quoted" />
        <Kpi label="Win Rate" value="22.3%" delta={2.1} spark={[18, 19, 20, 19, 21, 22, 22]} sub="Inquiry → Order" />
        <Kpi label="30+ Days Aging" value="23" delta={-8.4} goodWhenDown spark={[30, 28, 27, 26, 25, 24, 23]} sub="Open inquiries > 30d" />
        <Kpi label="Follow-ups Due" value="9" delta={-12} goodWhenDown spark={[14, 13, 12, 12, 11, 10, 9]} sub="2 overdue" />
      </KpiGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2" title="Inquiry to Order" subtitle="Where inquiries drop off" action="View inquiries">
          <SalesFunnelChart data={FUNNEL} />
        </Card>
        <Card title="Lead Sources" subtitle="Share of inquiries" action="Full report">
          <Donut data={SOURCES} centerValue="184" centerLabel="inquiries" />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card
          title="Inquiry Aging"
          subtitle="Click a bar to filter inquiries by age bucket"
          action={selectedBucket !== 'ALL' ? 'Show all' : 'View inquiries'}
        >
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            <button
              type="button"
              onClick={() => setSelectedBucket('ALL')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
                selectedBucket === 'ALL'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-bg text-text-muted border-border hover:text-heading'
              }`}
            >
              All (184)
            </button>
            {agingBuckets.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBucket(selectedBucket === b.id ? 'ALL' : b.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${
                  selectedBucket === b.id
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-bg text-text-muted border-border hover:text-heading'
                }`}
              >
                {b.label} ({b.count})
              </button>
            ))}
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingBuckets} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
                <Tooltip
                  formatter={(v) => [`${v} inquiries`, 'Open']}
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  cursor={{ fill: 'rgba(148,163,184,0.12)' }}
                />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  barSize={38}
                  cursor="pointer"
                  onClick={(entry) => {
                    if (entry?.id) {
                      setSelectedBucket((prev) => (prev === entry.id ? 'ALL' : entry.id));
                    }
                  }}
                >
                  {agingBuckets.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.color}
                      fillOpacity={selectedBucket === 'ALL' || selectedBucket === entry.id ? 1 : 0.3}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Inquiries by Aging" subtitle={selectedLabel} action="View all" bodyClass="p-0 overflow-x-auto">
          <Table
            cols={['Inquiry', 'Client', 'Owner', 'Stage', 'Age']}
            rows={visibleInquiries.map((r) => [
              link(r.no),
              r.client,
              muted(r.owner),
              r.stage,
              <Chip key={r.no} tone={r.tone}>{r.days} days</Chip>,
            ])}
          />
        </Card>
      </div>

      <Card title="Latest Quotations" action="View all" bodyClass="p-0 overflow-x-auto">
        <Table
          cols={['Quotation', 'Client', 'Date', 'Amount', 'Status']}
          align={['', '', '', 'r', '']}
          rows={QUOTES.map((q) => [link(q.no), q.client, muted(q.date), strong(q.amt), <Chip key="s" tone={q.status}>{q.status}</Chip>])}
        />
      </Card>
      <DataSource apis="getInquirySummary, listInquiries (aging), getSalesFunnel, getLeadSourcePerformance, getQuotationRegister" />
    </div>
  );
}

function OrdersTab() {
  const products = [
    { name: 'Surface Plates', value: 86.4 }, { name: 'Granite Straight Edges', value: 52.9 },
    { name: 'Angle Plates', value: 38.2 }, { name: 'Calibration Services', value: 31.5 }, { name: 'V-Blocks', value: 18.7 },
  ];
  return (
    <div className="space-y-4">
      <KpiGrid cols="xl:grid-cols-5">
        <Kpi label="Orders Confirmed" value="41" delta={18.2} spark={[5, 7, 6, 9, 8, 11, 12]} sub="In the selected period" />
        <Kpi label="Order Value" value="₹ 2.36 Cr" delta={9.5} spark={[12, 15, 14, 19, 18, 22, 25]} sub="Confirmed orders" />
        <Kpi label="Avg Order Value" value="₹ 5.76 L" delta={-2.4} spark={[6, 6, 5, 7, 6, 6, 5]} sub="Per confirmed order" />
        <Kpi label="Pending Delivery" value="14" delta={7.7} goodWhenDown spark={[9, 10, 11, 10, 12, 13, 14]} sub="₹ 62.4 L value" />
        <Kpi label="Delayed Orders" value="3" delta={-25} goodWhenDown spark={[6, 5, 5, 4, 4, 3, 3]} sub="Past delivery date" />
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Confirmed Order Value" subtitle="Month by month, ₹ lakh" action="All sales orders">
          <TrendArea data={REVENUE} id="or" />
        </Card>
        <Card title="Top Products Sold" subtitle="By order value (₹ lakh)" action="Full report">
          <RankBars items={products} />
        </Card>
      </div>

      <Card title="Latest Confirmed Orders" action="View all" bodyClass="p-0 overflow-x-auto">
        <Table cols={['Order', 'Client', 'Client PO', 'Date', 'Amount']} align={['', '', '', '', 'r']}
          rows={ORDERS.map((o) => [link(o.no), o.client, muted(o.po), muted(o.date), strong(o.amt)])} />
      </Card>
      <DataSource apis="getOrderBook, getProductSales, listOrderConfirmations" />
    </div>
  );
}

function ClientsTab() {
  const rows = [
    ['Reliance Industries', 31, 24, 9, '₹ 58.4 L', '29%'],
    ['Larsen & Toubro', 26, 21, 8, '₹ 46.1 L', '31%'],
    ['Tata Projects', 22, 17, 7, '₹ 38.7 L', '32%'],
    ['Adani Enterprises', 19, 14, 5, '₹ 31.2 L', '26%'],
    ['Thermax Ltd', 15, 11, 4, '₹ 24.9 L', '27%'],
    ['Godrej & Boyce', 12, 8, 3, '₹ 17.3 L', '25%'],
  ];
  const newClients = [{ m: 'Jun', v: 3 }, { m: 'Jul', v: 5 }, { m: 'Aug', v: 4 }, { m: 'Sep', v: 7 }, { m: 'Oct', v: 6 }, { m: 'Nov', v: 9 }];
  return (
    <div className="space-y-4">
      <KpiGrid cols="xl:grid-cols-4">
        <Kpi label="Active Clients" value="48" delta={6.7} spark={[38, 40, 41, 43, 44, 46, 48]} sub="With activity this period" />
        <Kpi label="Client Order Value" value="₹ 2.36 Cr" delta={9.5} spark={[12, 15, 14, 19, 18, 22, 25]} sub="Across all clients" />
        <Kpi label="Orders per Client" value="0.9" delta={3.2} spark={[7, 8, 8, 9, 8, 9, 9]} sub="Average" />
        <Kpi label="Overall Win Rate" value="22.3%" delta={2.1} spark={[18, 19, 20, 19, 21, 22, 22]} sub="Inquiry → Order" />
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Top Clients by Order Value" subtitle="Confirmed order value (₹ lakh)" action="Full report">
          <RankBars items={CLIENTS} />
        </Card>
        <Card title="New Clients Added" subtitle="Per month" action="View clients">
          <ColumnChart data={newClients} xKey="m" bars={[{ key: 'v', name: 'New clients', color: BRAND }]} height="h-48" />
        </Card>
      </div>

      <Card title="Client-wise Business" subtitle="Inquiries, quotations, orders and win rate" action="Full report" bodyClass="p-0 overflow-x-auto">
        <Table cols={['Client', 'Inquiries', 'Quotations', 'Orders', 'Order Value', 'Win %']} align={['', 'r', 'r', 'r', 'r', 'r']}
          rows={rows.map((r) => [strong(r[0]), r[1], r[2], r[3], strong(r[4]), muted(r[5])])} />
      </Card>
      <DataSource apis="getClientBusiness, getClientSummary, getClientDirectory" />
    </div>
  );
}

function ProjectsTab() {
  const status = [
    { name: 'On Track', value: 11, color: GREEN, suffix: '' },
    { name: 'At Risk', value: 4, color: AMBER, suffix: '' },
    { name: 'Delayed', value: 3, color: RED, suffix: '' },
    { name: 'Completed', value: 9, color: BRAND, suffix: '' },
  ];
  const cost = [
    { name: 'PRJ-014', budget: 48, actual: 41 }, { name: 'PRJ-017', budget: 36, actual: 39 },
    { name: 'PRJ-019', budget: 62, actual: 44 }, { name: 'PRJ-021', budget: 28, actual: 31 }, { name: 'PRJ-023', budget: 54, actual: 33 },
  ];
  const list = [
    ['PRJ-014', 'Granite Bed Installation — Tata Projects', '72%', 'On Track', '15 Jan 2027'],
    ['PRJ-017', 'Calibration Lab Setup — L&T', '58%', 'At Risk', '31 Dec 2026'],
    ['PRJ-019', 'Surface Plate Supply — Reliance', '84%', 'On Track', '20 Dec 2026'],
    ['PRJ-021', 'Machine Bed Refurbishment — Thermax', '41%', 'Delayed', '05 Dec 2026'],
    ['PRJ-023', 'Metrology Room Fit-out — Adani', '22%', 'On Track', '28 Feb 2027'],
  ];
  return (
    <div className="space-y-4">
      <KpiGrid cols="xl:grid-cols-4">
        <Kpi label="Active Projects" value="18" delta={5.9} spark={[12, 13, 14, 14, 16, 17, 18]} sub="3 starting this month" />
        <Kpi label="Delayed" value="3" delta={-25} goodWhenDown spark={[6, 5, 5, 4, 4, 3, 3]} sub="Past planned end date" />
        <Kpi label="Total Budget" value="₹ 2.28 Cr" sub="Across active projects" spark={[150, 160, 170, 190, 200, 215, 228]} />
        <Kpi label="Cost to Date" value="₹ 1.88 Cr" delta={4.1} goodWhenDown spark={[100, 115, 130, 150, 160, 175, 188]} sub="82% of budget" />
      </KpiGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Projects by Status" subtitle="Current snapshot" action="View projects">
          <Donut data={status} centerValue="27" centerLabel="projects" />
        </Card>
        <Card className="lg:col-span-2" title="Budget vs Actual Cost" subtitle="Top 5 active projects (₹ lakh)" action="Full report">
          <Legend items={[{ name: 'Budget', color: SLATE }, { name: 'Actual', color: BRAND }]} />
          <ColumnChart data={cost} bars={[{ key: 'budget', name: 'Budget', color: SLATE }, { key: 'actual', name: 'Actual', color: BRAND }]} height="h-52" />
        </Card>
      </div>

      <Card title="Project Status" action="View all" bodyClass="p-0 overflow-x-auto">
        <Table cols={['Project', 'Name', 'Progress', 'Status', 'Planned End']}
          rows={list.map((p) => [
            link(p[0]), p[1],
            <div key="p" className="flex items-center gap-2 min-w-28">
              <div className="h-1.5 w-20 rounded-full bg-surface"><div className="h-full rounded-full" style={{ width: p[2], background: BRAND }} /></div>
              <span className="text-text-muted">{p[2]}</span>
            </div>,
            <Chip key="s" tone={p[3]}>{p[3]}</Chip>, muted(p[4]),
          ])} />
      </Card>
      <DataSource apis="getProjectStatus, getProjectCost" />
    </div>
  );
}

function ApprovalsTab() {
  const byModule = [
    { name: 'Quotations', value: 9, color: BRAND, suffix: '' }, { name: 'Vendors', value: 5, color: PURPLE, suffix: '' },
    { name: 'Purchase Req.', value: 4, color: AMBER, suffix: '' }, { name: 'Sales Orders', value: 3, color: GREEN, suffix: '' },
  ];
  const awaiting = [
    ['QT-2026-0431', 'Quotation', 'Reliance Industries', 'Rahul S.', <Chip key="a" tone="danger">3 days</Chip>],
    ['VND-0092', 'Vendor', 'Precision Tools Pvt Ltd', 'Priya M.', <Chip key="b" tone="warning">2 days</Chip>],
    ['PR-0188', 'Purchase Req.', 'Thermax Ltd', 'Amit K.', <Chip key="c" tone="warning">1 day</Chip>],
    ['SO-2026-0158', 'Sales Order', 'Tata Projects', 'Rahul S.', <Chip key="d" tone="info">Today</Chip>],
  ];
  const history = [
    ['QT-2026-0427', 'Quotation', 'Neha D.', 'Approved', '2 h'],
    ['VND-0090', 'Vendor', 'Neha D.', 'Approved', '6 h'],
    ['QT-2026-0422', 'Quotation', 'Vikram P.', 'Rejected', '19 h'],
    ['PR-0185', 'Purchase Req.', 'Neha D.', 'Approved', '30 h'],
  ];
  const trend = [{ m: 'Jun', v: 31 }, { m: 'Jul', v: 28 }, { m: 'Aug', v: 26 }, { m: 'Sep', v: 22 }, { m: 'Oct', v: 19 }, { m: 'Nov', v: 16 }];
  return (
    <div className="space-y-4">
      <KpiGrid cols="xl:grid-cols-4">
        <Kpi label="Pending Approvals" value="21" delta={-9.1} goodWhenDown spark={[30, 28, 27, 26, 24, 22, 21]} sub="Across all modules" />
        <Kpi label="Awaiting Me" value="6" sub="2 waiting over 2 days" spark={[3, 4, 5, 5, 6, 7, 6]} />
        <Kpi label="Avg Approval Time" value="16 hrs" delta={-14.3} goodWhenDown spark={[31, 28, 26, 22, 19, 17, 16]} sub="Down from 19 hrs" />
        <Kpi label="Approved This Period" value="87" delta={11.5} spark={[50, 58, 62, 70, 74, 80, 87]} sub="94% approval rate" />
      </KpiGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Pending by Module" subtitle="Where requests are waiting" action="View all">
          <Donut data={byModule} centerValue="21" centerLabel="pending" />
        </Card>
        <Card className="lg:col-span-2" title="Average Approval Time" subtitle="Hours, month by month" action="Full report">
          <TrendArea data={trend} unit="" suffix=" hrs" height="h-48" color={PURPLE} id="ap" />
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card title="Awaiting My Approval" subtitle="Oldest first" action="Open approvals" bodyClass="p-0 overflow-x-auto">
          <Table cols={['Request', 'Type', 'Party', 'Requested By', 'Waiting']} rows={awaiting.map((r) => [link(r[0]), r[1], r[2], muted(r[3]), r[4]])} />
        </Card>
        <Card title="Recent Decisions" action="View history" bodyClass="p-0 overflow-x-auto">
          <Table cols={['Request', 'Type', 'Decided By', 'Result', 'Took']} rows={history.map((r) => [link(r[0]), r[1], muted(r[2]), <Chip key="s" tone={r[3]}>{r[3]}</Chip>, muted(r[4])])} />
        </Card>
      </div>
      <DataSource apis="getApprovalSummary, getAwaitingMeApprovals, getPendingApprovals, getApprovalHistory" />
    </div>
  );
}

function VendorsTab() {
  const status = [
    { name: 'Active', value: 112, color: GREEN, suffix: '' }, { name: 'Pending Approval', value: 9, color: AMBER, suffix: '' },
    { name: 'Inactive', value: 14, color: SLATE, suffix: '' },
  ];
  const categories = [
    { name: 'Raw Material', value: 38 }, { name: 'Tooling', value: 27 }, { name: 'Services', value: 24 },
    { name: 'Logistics', value: 19 }, { name: 'Consumables', value: 17 },
  ];
  const compliance = [
    ['Precision Tools Pvt Ltd', 'MSME Certificate', muted('12 Dec 2026'), <Chip key="a" tone="Expiring Soon">Expiring Soon</Chip>],
    ['Shree Granite Works', 'GST Registration', muted('—'), <Chip key="b" tone="Valid">Valid</Chip>],
    ['Metro Logistics', 'ISO 9001', muted('18 Nov 2026'), <Chip key="c" tone="Expired">Expired</Chip>],
    ['Apex Calibration', 'NABL Accreditation', muted('02 Mar 2027'), <Chip key="d" tone="Valid">Valid</Chip>],
  ];
  return (
    <div className="space-y-4">
      <KpiGrid cols="xl:grid-cols-4">
        <Kpi label="Total Vendors" value="135" delta={4.6} spark={[118, 121, 124, 127, 130, 133, 135]} sub="Registered" />
        <Kpi label="Active Vendors" value="112" delta={3.7} spark={[98, 100, 103, 105, 108, 110, 112]} sub="83% of total" />
        <Kpi label="Pending Approval" value="9" delta={-18.2} goodWhenDown spark={[14, 13, 12, 12, 11, 10, 9]} sub="Awaiting review" />
        <Kpi label="Compliance Alerts" value="5" delta={25} goodWhenDown spark={[2, 2, 3, 3, 4, 4, 5]} sub="Expired or expiring" />
      </KpiGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Vendors by Status" subtitle="Current snapshot" action="View vendors">
          <Donut data={status} centerValue="135" centerLabel="vendors" />
        </Card>
        <Card title="Vendors by Category" subtitle="Count" action="View vendors">
          <RankBars items={categories} unit="" suffix="" />
        </Card>
        <Card title="Purchase Requisitions" subtitle="Coming soon" action="">
          <div className="h-full min-h-40 flex flex-col items-center justify-center text-center gap-1">
            <span className="text-sm font-medium text-heading">Procurement tracking</span>
            <span className="text-xs text-text-muted max-w-56">Open PRs, spend by vendor and PO status will appear here once the procurement API is available.</span>
            <span className="mt-2"><Chip tone="info">Planned</Chip></span>
          </div>
        </Card>
      </div>

      <Card title="Vendor Compliance" subtitle="Documents needing attention" action="Full report" bodyClass="p-0 overflow-x-auto">
        <Table cols={['Vendor', 'Document', 'Valid Until', 'Status']} rows={compliance.map((r) => [strong(r[0]), r[1], r[2], r[3]])} />
      </Card>
      <DataSource apis="getVendorSummary, getVendorCompliance (Purchase Requisition API not available yet)" />
    </div>
  );
}

function WorkTab() {
  const status = [
    { name: 'Overdue', value: 2, color: RED, suffix: '' }, { name: 'Pending today', value: 2, color: AMBER, suffix: '' },
    { name: 'Scheduled', value: 7, color: BRAND, suffix: '' },
  ];
  const meetings = [
    { time: '11:30 AM', title: 'Weekly sales review', who: 'Internal · 6 attendees', day: 'Today' },
    { time: '04:00 PM', title: 'Client meeting — Tata Projects', who: 'Site visit · Rahul S.', day: 'Today' },
    { time: '10:00 AM', title: 'Vendor onboarding — Apex Calibration', who: 'Online · Priya M.', day: 'Tomorrow' },
    { time: '02:30 PM', title: 'Quarterly business review', who: 'Boardroom · 9 attendees', day: 'Thu, 04 Dec' },
  ];
  return (
    <div className="space-y-4">
      <KpiGrid cols="xl:grid-cols-4">
        <Kpi label="Active Tasks" value="11" delta={10} sub="Pending, overdue & scheduled" spark={[7, 8, 9, 8, 10, 12, 11]} />
        <Kpi label="Overdue" value="2" delta={-33.3} goodWhenDown spark={[5, 4, 4, 3, 3, 2, 2]} sub="Past due date" />
        <Kpi label="Due Today" value="2" delta={-20} goodWhenDown sub="Including 1 meeting" spark={[1, 3, 2, 2, 4, 3, 2]} />
        <Kpi label="Meetings This Week" value="6" delta={20} sub="2 today" spark={[3, 5, 4, 6, 5, 7, 6]} />
      </KpiGrid>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Tasks by Status" subtitle="Overdue, pending and scheduled" action="Open queue">
          <Donut data={status} centerValue="11" centerLabel="active" />
        </Card>
        <Card className="lg:col-span-2" title="My Work Queue" subtitle="Ordered by overdue, pending, scheduled" action="Open queue" bodyClass="p-0">
          <TaskList tasks={TASKS} />
        </Card>
      </div>

      <Card title="Upcoming Meetings" action="View calendar" bodyClass="p-0">
        <ul className="divide-y divide-border/60">
          {meetings.map((m) => (
            <li key={m.title} className="flex items-center gap-4 px-4 py-3 hover:bg-surface/60 cursor-pointer">
              <span className="w-9 h-9 rounded-md bg-sky-50 text-primary inline-flex items-center justify-center shrink-0"><Video size={16} /></span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-heading truncate">{m.title}</div>
                <div className="text-[11px] text-text-muted">{m.who}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-medium text-heading">{m.time}</div>
                <div className="text-[11px] text-text-muted">{m.day}</div>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <DataSource apis="getQueueSummary, listQueue, getMeetingCounts, listMeetings" />
    </div>
  );
}

const TAB_VIEWS = {
  sales: SalesTab, orders: OrdersTab, clients: ClientsTab, work: WorkTab,
};

/* ───────────────────────── Page ───────────────────────── */

export default function DashboardTabsPreviewPage() {
  const [tab, setTab] = useState('sales');
  const [period, setPeriod] = useState('FY 2026-27');
  const [periodOpen, setPeriodOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const View = TAB_VIEWS[tab];

  return (
    <div className="space-y-4 pb-10">
      <div className="rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-xs px-3 py-1.5">
        Design preview (multi-tab) — static sample data, for approval only. The live dashboard is still at <strong>/dashboard</strong>.
      </div>

      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-heading leading-tight">Dashboard</h1>
          <p className="text-xs text-text-muted mt-0.5">Good morning — here is how the business is doing.</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => { setPeriodOpen((o) => !o); setNewOpen(false); }}
              className="h-9 px-3 inline-flex items-center gap-2 text-sm bg-bg border border-border rounded-md hover:border-primary/60 cursor-pointer"
            >
              <Calendar size={14} className="text-text-muted" />
              <span className="text-heading">{period}</span>
              <ChevronDown size={14} className="text-text-muted" />
            </button>
            {periodOpen && (
              <div className="absolute right-0 mt-1 w-48 bg-bg border border-border rounded-md shadow-lg z-20 py-1">
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setPeriod(p); setPeriodOpen(false); }}
                    className={`w-full text-left px-3 py-1.5 text-sm hover:bg-surface cursor-pointer ${p === period ? 'text-primary font-medium' : 'text-heading'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="button" title="Refresh" className="h-9 w-9 inline-flex items-center justify-center bg-bg border border-border rounded-md hover:border-primary/60 text-text-muted cursor-pointer">
            <RefreshCw size={14} />
          </button>
          <span className="hidden md:inline text-[11px] text-text-muted">Updated 10:42 AM</span>

          <div className="relative">
            <button
              type="button"
              onClick={() => { setNewOpen((o) => !o); setPeriodOpen(false); }}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-sm font-medium bg-primary text-on-primary rounded-md hover:bg-primary-hover cursor-pointer"
            >
              <Plus size={15} /> New <ChevronDown size={14} />
            </button>
            {newOpen && (
              <div className="absolute right-0 mt-1 w-56 bg-bg border border-border rounded-md shadow-lg z-20 py-1">
                {NEW_ITEMS.map((n) => (
                  <button key={n} type="button" onClick={() => setNewOpen(false)} className="w-full text-left px-3 py-1.5 text-sm text-heading hover:bg-surface cursor-pointer">
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="border-b border-border overflow-x-auto">
        <nav className="flex gap-1 min-w-max" role="tablist">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-sm border-b-2 -mb-px cursor-pointer transition-colors ${
                  active ? 'border-primary text-primary font-medium' : 'border-transparent text-text-muted hover:text-heading'
                }`}
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </nav>
      </div>

      <View />
    </div>
  );
}
