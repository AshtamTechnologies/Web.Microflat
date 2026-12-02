/**
 * DashboardPreviewPage.jsx — STATIC design mockup of the proposed Dashboard.
 *
 * Purpose: get team approval on the new look. 100% hardcoded sample data —
 * no API calls, no services, no shared dashboard components.
 * The live dashboard (DashboardPage.jsx) is untouched and still on /dashboard.
 * Route: /dashboard-preview
 */

import { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';
import {
  Plus, RefreshCw, ChevronDown, ArrowUpRight, ArrowDownRight, ChevronRight,
  Calendar, AlertTriangle, Clock,
} from 'lucide-react';

/* ───────────────────────── Sample data (static) ───────────────────────── */

const BRAND = '#0076BA';
const GREEN = '#16A34A';
const RED = '#DC2626';
const AMBER = '#D97706';
const SLATE = '#94A3B8';

const PERIODS = ['This Month', 'Last Month', 'This Quarter', 'FY 2026-27', 'Custom Range'];

const NEW_ITEMS = ['New Inquiry', 'New Quotation', 'New Purchase Requisition', 'Add Vendor', 'Schedule Meeting'];

const KPIS = [
  { label: 'Inquiries', value: '184', delta: 12.4, spark: [22, 28, 25, 31, 29, 36, 41], sub: 'vs 164 last period' },
  { label: 'Active Deals', value: '62', delta: 6.8, spark: [30, 32, 31, 35, 38, 37, 41], sub: '₹ 4.82 Cr pipeline' },
  { label: 'Quotations Sent', value: '97', delta: -3.1, spark: [18, 22, 20, 19, 23, 21, 18], sub: '₹ 3.10 Cr quoted' },
  { label: 'Orders Confirmed', value: '41', delta: 18.2, spark: [5, 7, 6, 9, 8, 11, 12], sub: 'vs 35 last period' },
  { label: 'Order Value', value: '₹ 2.36 Cr', delta: 9.5, spark: [12, 15, 14, 19, 18, 22, 25], sub: 'Confirmed orders' },
  { label: 'Win Rate', value: '22.3%', delta: 2.1, spark: [18, 19, 20, 19, 21, 22, 22], sub: 'Inquiry → Order' },
];

const REVENUE = [
  { m: 'Apr', v: 148 }, { m: 'May', v: 172 }, { m: 'Jun', v: 156 }, { m: 'Jul', v: 201 },
  { m: 'Aug', v: 188 }, { m: 'Sep', v: 236 }, { m: 'Oct', v: 219 }, { m: 'Nov', v: 264 },
];

const FUNNEL = [
  { stage: 'Inquiries', count: 184, pct: 100 },
  { stage: 'Deals', count: 62, pct: 34 },
  { stage: 'Quotations', count: 97, pct: 53 },
  { stage: 'Orders', count: 41, pct: 22 },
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
  { name: 'Cold Outreach', value: 11, color: '#7C3AED' },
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
  Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const TONE_STYLE = {
  danger: 'bg-red-50 text-red-700 border-red-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
};

/* ───────────────────────── Small building blocks ───────────────────────── */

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

function Sparkline({ data, color }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * 80},${26 - ((v - min) / (max - min || 1)) * 22}`)
    .join(' ');
  return (
    <svg width="80" height="28" viewBox="0 0 80 28" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function KpiCard({ k }) {
  const up = k.delta >= 0;
  const color = up ? GREEN : RED;
  return (
    <div className="bg-bg border border-border rounded-lg p-4 flex flex-col gap-2">
      <span className="text-xs font-medium text-text-muted">{k.label}</span>
      <div className="flex items-end justify-between gap-2">
        <span className="text-2xl font-semibold text-heading tracking-tight leading-none">{k.value}</span>
        <Sparkline data={k.spark} color={color} />
      </div>
      <div className="flex items-center gap-1.5 text-[11px]">
        <span className="inline-flex items-center font-semibold" style={{ color }}>
          {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {Math.abs(k.delta)}%
        </span>
        <span className="text-text-muted truncate">{k.sub}</span>
      </div>
    </div>
  );
}

function Chip({ className, children }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-medium ${className}`}>{children}</span>
  );
}

/* ───────────────────────── Page ───────────────────────── */

export default function DashboardPreviewPage() {
  const [period, setPeriod] = useState('FY 2026-27');
  const [periodOpen, setPeriodOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [metric, setMetric] = useState('Order Value');

  return (
    <div className="space-y-4 pb-10">
      {/* Preview ribbon */}
      <div className="rounded-md border border-amber-200 bg-amber-50 text-amber-800 text-xs px-3 py-1.5">
        Design preview — static sample data, for approval only. The live dashboard is still at <strong>/dashboard</strong>.
      </div>

      {/* ── Top bar ─────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-heading leading-tight">Dashboard</h1>
          <p className="text-xs text-text-muted mt-0.5">Good morning — here is how the business is doing.</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Period */}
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

          <button
            type="button"
            title="Refresh"
            className="h-9 w-9 inline-flex items-center justify-center bg-bg border border-border rounded-md hover:border-primary/60 text-text-muted cursor-pointer"
          >
            <RefreshCw size={14} />
          </button>
          <span className="hidden md:inline text-[11px] text-text-muted">Updated 10:42 AM</span>

          {/* New */}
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

      {/* ── KPI strip ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {KPIS.map((k) => <KpiCard key={k.label} k={k} />)}
      </div>

      {/* ── Row 2: revenue + funnel ─────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card
          className="xl:col-span-2"
          title="Confirmed Order Value"
          subtitle="Month by month, ₹ lakh"
          action="All sales orders"
        >
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-xl font-semibold text-heading">₹ 2.36 Cr</div>
              <div className="text-[11px] text-text-muted">Total this period</div>
            </div>
            <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
              {['Order Value', 'Orders'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`px-2.5 py-1 rounded cursor-pointer ${metric === m ? 'bg-primary text-on-primary' : 'text-text-muted hover:text-heading'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={REVENUE} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={BRAND} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={BRAND} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="m" tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke={SLATE} />
                <Tooltip formatter={(v) => [`₹ ${v} L`, 'Order value']} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Area type="monotone" dataKey="v" stroke={BRAND} strokeWidth={2.2} fill="url(#revFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Inquiry to Order" subtitle="Where inquiries drop off" action="View inquiries">
          <div className="space-y-3.5">
            {FUNNEL.map((f, i) => (
              <div key={f.stage}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-heading">{f.stage}</span>
                  <span className="text-text-muted">
                    <strong className="text-heading">{f.count}</strong> · {f.pct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${f.pct}%`, background: BRAND, opacity: 1 - i * 0.18 }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-border/70 text-[11px] text-text-muted flex justify-between">
            <span>Overall conversion</span>
            <strong className="text-heading">22.3%</strong>
          </div>
        </Card>
      </div>

      {/* ── Row 3: clients, sources, tasks ──────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card title="Top Clients" subtitle="By confirmed order value (₹ lakh)" action="Full report">
          <ul className="space-y-3">
            {CLIENTS.map((c) => (
              <li key={c.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-heading truncate pr-2">{c.name}</span>
                  <span className="font-medium text-heading">₹ {c.value}</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface">
                  <div className="h-full rounded-full" style={{ width: `${(c.value / CLIENTS[0].value) * 100}%`, background: BRAND }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Lead Sources" subtitle="Share of inquiries" action="Full report">
          <div className="flex items-center gap-4">
            <div className="w-36 h-36 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={SOURCES} dataKey="value" innerRadius={44} outerRadius={64} paddingAngle={2} stroke="none">
                    {SOURCES.map((s) => <Cell key={s.name} fill={s.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-semibold text-heading leading-none">184</span>
                <span className="text-[10px] text-text-muted">inquiries</span>
              </div>
            </div>
            <ul className="space-y-2 flex-1 min-w-0">
              {SOURCES.map((s) => (
                <li key={s.name} className="flex items-center justify-between text-xs gap-2">
                  <span className="inline-flex items-center gap-2 text-heading truncate">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: s.color }} />
                    {s.name}
                  </span>
                  <span className="text-text-muted">{s.value}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="My Work Queue" subtitle="2 overdue · 2 due today · 1 upcoming" action="Open queue" bodyClass="p-0">
          <ul className="divide-y divide-border/60">
            {TASKS.map((t) => (
              <li key={t.title} className="flex items-start gap-3 px-4 py-2.5 hover:bg-surface/60 cursor-pointer">
                <span className="mt-0.5 text-text-muted">
                  {t.tone === 'danger' ? <AlertTriangle size={14} className="text-red-600" /> : <Clock size={14} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-heading truncate">{t.title}</div>
                  <div className="mt-1"><Chip className={TONE_STYLE[t.tone]}>{t.due}</Chip></div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* ── Row 4: tables ───────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card title="Latest Quotations" action="View all" bodyClass="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-text-muted bg-surface/60">
                <th className="font-medium py-2 px-4">Quotation</th>
                <th className="font-medium py-2 px-2">Client</th>
                <th className="font-medium py-2 px-2 text-right">Amount</th>
                <th className="font-medium py-2 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {QUOTES.map((q) => (
                <tr key={q.no} className="hover:bg-surface/60 cursor-pointer">
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-primary">{q.no}</div>
                    <div className="text-[11px] text-text-muted">{q.date}</div>
                  </td>
                  <td className="py-2.5 px-2 text-heading">{q.client}</td>
                  <td className="py-2.5 px-2 text-right font-medium text-heading whitespace-nowrap">{q.amt}</td>
                  <td className="py-2.5 px-4"><Chip className={STATUS_STYLE[q.status]}>{q.status}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Latest Confirmed Orders" action="View all" bodyClass="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-text-muted bg-surface/60">
                <th className="font-medium py-2 px-4">Order</th>
                <th className="font-medium py-2 px-2">Client</th>
                <th className="font-medium py-2 px-2">Client PO</th>
                <th className="font-medium py-2 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {ORDERS.map((o) => (
                <tr key={o.no} className="hover:bg-surface/60 cursor-pointer">
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-primary">{o.no}</div>
                    <div className="text-[11px] text-text-muted">{o.date}</div>
                  </td>
                  <td className="py-2.5 px-2 text-heading">{o.client}</td>
                  <td className="py-2.5 px-2 text-text-muted">{o.po}</td>
                  <td className="py-2.5 px-4 text-right font-medium text-heading whitespace-nowrap">{o.amt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
