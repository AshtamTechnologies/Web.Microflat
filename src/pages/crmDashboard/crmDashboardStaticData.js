/**
 * crmDashboardStaticData.js
 * Static sample dataset for the Zoho/Odoo-style 4-Tab CRM Dashboard.
 * Scope strictly limited to: Sales, Client, Orders, My Work Queue.
 * (Excludes Vendor, Approval, and Project creation data.)
 */

export const DATE_RANGE_OPTIONS = [
  { value: 'THIS_MONTH', label: 'This Month (Dec 2026)' },
  { value: 'THIS_QUARTER', label: 'Q3 FY 2026-27' },
  { value: 'THIS_FY', label: 'FY 2026-27 (YTD)' },
];

export const SCOPE_OPTIONS = [
  { value: 'ALL', label: 'All Team Data' },
  { value: 'MINE', label: 'My Assigned Records' },
];

// ─────────────────────────────────────────────────────────────────────────────
// TAB 1: SALES DATA (Inquiries, Deals, Funnel, Lead Sources, Scorecard)
// ─────────────────────────────────────────────────────────────────────────────
export const SALES_KPIS = [
  {
    id: 'open-inquiries',
    label: 'Open Inquiries',
    value: '128',
    delta: '+14.2%',
    trend: 'up',
    subtext: '19 unassigned • 24 high priority',
    tone: 'info',
  },
  {
    id: 'active-deals',
    label: 'Active Deal Pipeline',
    value: '₹3.42 Cr',
    delta: '+8.6%',
    trend: 'up',
    subtext: '82 active deals across 4 stages',
    tone: 'primary',
  },
  {
    id: 'conversion-rate',
    label: 'Inquiry → Order Win %',
    value: '20.3%',
    delta: '+2.1%',
    trend: 'up',
    subtext: '26 orders from 128 inquiries',
    tone: 'success',
  },
  {
    id: 'overdue-followups',
    label: 'Overdue Follow-ups',
    value: '11',
    delta: '-3 vs last wk',
    trend: 'down',
    subtext: '7 inquiries • 4 negotiating deals',
    tone: 'warning',
  },
];

// 5-Stage Inquiry-to-Order Funnel
export const INQUIRY_TO_ORDER_FUNNEL = [
  {
    stage: 'Inquiries',
    count: 128,
    value: 48500000,
    valueLabel: '₹4.85 Cr',
    conversionFromPrev: '100%',
    colorKey: 'brand700',
  },
  {
    stage: 'Deals',
    count: 82,
    value: 34200000,
    valueLabel: '₹3.42 Cr',
    conversionFromPrev: '64.1%',
    colorKey: 'brand600',
  },
  {
    stage: 'Quotations',
    count: 58,
    value: 25600000,
    valueLabel: '₹2.56 Cr',
    conversionFromPrev: '70.7%',
    colorKey: 'brand500',
  },
  {
    stage: 'Customer PO',
    count: 31,
    value: 14800000,
    valueLabel: '₹1.48 Cr',
    conversionFromPrev: '53.4%',
    colorKey: 'brand400',
  },
  {
    stage: 'Sales Orders',
    count: 26,
    value: 12450000,
    valueLabel: '₹1.25 Cr',
    conversionFromPrev: '83.9%',
    colorKey: 'success',
  },
];

export const DEAL_STAGE_PIPELINE = [
  { stage: 'Qualification', count: 28, value: 9400000, valueLabel: '₹94.0 L', share: 27 },
  { stage: 'Technical Spec', count: 22, value: 8800000, valueLabel: '₹88.0 L', share: 26 },
  { stage: 'Negotiation', count: 19, value: 9600000, valueLabel: '₹96.0 L', share: 28 },
  { stage: 'PO Awaited', count: 13, value: 6400000, valueLabel: '₹64.0 L', share: 19 },
];

export const LEAD_SOURCE_PERFORMANCE = [
  { source: 'Direct OEM Referral', inquiries: 42, won: 11, winRate: 26.2 },
  { source: 'Trade Expo / Indiamart', inquiries: 36, won: 6, winRate: 16.7 },
  { source: 'Website RFQ', inquiries: 29, won: 5, winRate: 17.2 },
  { source: 'Repeat Account', inquiries: 21, won: 4, winRate: 19.0 },
];

export const LOST_BUSINESS_REASONS = [
  { reason: 'Price Variance vs Competitor', count: 9, share: 39 },
  { reason: 'Lead Time / Delivery Window', count: 6, share: 26 },
  { reason: 'Technical Spec Mismatch', count: 5, share: 22 },
  { reason: 'Project Deferred by Client', count: 3, share: 13 },
];

export const SALESPERSON_SCORECARD = [
  { id: 1, name: 'Aarav Mehta', inquiries: 38, dealsWon: 10, revenue: '₹48.5 L', winRate: '26.3%' },
  { id: 2, name: 'Priya Nair', inquiries: 32, dealsWon: 8, revenue: '₹39.2 L', winRate: '25.0%' },
  { id: 3, name: 'Rohan Kulkarni', inquiries: 34, dealsWon: 5, revenue: '₹24.8 L', winRate: '14.7%' },
  { id: 4, name: 'Sneha Joshi', inquiries: 24, dealsWon: 3, revenue: '₹12.0 L', winRate: '12.5%' },
];

export const RECENT_SALES_RECORDS = [
  {
    code: 'DL-2026-0118',
    type: 'Deal',
    client: 'Bharat Precision Gears Ltd.',
    product: 'Cast Iron Surface Plate 2000×1000',
    owner: 'Aarav Mehta',
    value: '₹24.60 L',
    followUp: 'Today, 04:30 PM',
    status: 'In Progress',
  },
  {
    code: 'INQ-2026-0342',
    type: 'Inquiry',
    client: 'Tata Advanced Systems',
    product: 'Granite Metrology Table Grade 0',
    owner: 'Priya Nair',
    value: '₹18.20 L',
    followUp: 'Overdue (2d)',
    status: 'Pending',
  },
  {
    code: 'DL-2026-0114',
    type: 'Deal',
    client: 'Kirloskar Pneumatic Co.',
    product: 'Box Angle Plate & Straight Edge Set',
    owner: 'Rohan Kulkarni',
    value: '₹11.40 L',
    followUp: 'Tomorrow, 11:00 AM',
    status: 'Under Review',
  },
  {
    code: 'INQ-2026-0339',
    type: 'Inquiry',
    client: 'L&T Heavy Engineering',
    product: 'T-Slotted Cast Iron Bed Plate',
    owner: 'Aarav Mehta',
    value: '₹32.00 L',
    followUp: '04 Dec 2026',
    status: 'Active',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// TAB 2: CLIENT DATA (Portfolio, Top Clients, Regional Split)
// ─────────────────────────────────────────────────────────────────────────────
export const CLIENT_KPIS = [
  {
    id: 'total-clients',
    label: 'Total Registered Clients',
    value: '214',
    delta: '+9 this month',
    trend: 'up',
    subtext: '186 active • 28 dormant',
    tone: 'primary',
  },
  {
    id: 'active-buying',
    label: 'Active Ordering Accounts',
    value: '74',
    delta: '+6.2%',
    trend: 'up',
    subtext: 'Placed ≥1 inquiry/order in 90d',
    tone: 'success',
  },
  {
    id: 'repeat-rate',
    label: 'Repeat Client Rate',
    value: '68.4%',
    delta: '+3.8%',
    trend: 'up',
    subtext: '51 repeat accounts in FY',
    tone: 'info',
  },
  {
    id: 'top5-concentration',
    label: 'Top 5 Client Share',
    value: '42.0%',
    delta: 'Balanced',
    trend: 'neutral',
    subtext: '₹52.3 L of ₹1.25 Cr order book',
    tone: 'warning',
  },
];

export const TOP_CLIENTS_BY_VALUE = [
  { name: 'Bharat Precision Gears', value: 1840000, valueLabel: '₹18.4 L', orders: 4 },
  { name: 'L&T Heavy Engineering', value: 1520000, valueLabel: '₹15.2 L', orders: 3 },
  { name: 'Tata Advanced Systems', value: 1260000, valueLabel: '₹12.6 L', orders: 2 },
  { name: 'Kirloskar Pneumatic', value: 980000, valueLabel: '₹9.8 L', orders: 3 },
  { name: 'Mahindra Aerospace', value: 840000, valueLabel: '₹8.4 L', orders: 2 },
];

export const CLIENT_REGIONAL_SPLIT = [
  { region: 'West (Pune / Mumbai / Gujarat)', clients: 92, share: 43, orderValue: '₹58.4 L' },
  { region: 'South (Bengaluru / Chennai)', clients: 64, share: 30, orderValue: '₹39.1 L' },
  { region: 'North (NCR / Ludhiana)', clients: 38, share: 18, orderValue: '₹19.8 L' },
  { region: 'East & Export', clients: 20, share: 9, orderValue: '₹7.2 L' },
];

export const CLIENT_BUSINESS_SUMMARY = [
  {
    code: 'CL-0041',
    name: 'Bharat Precision Gears Ltd.',
    region: 'West',
    inquiries: 8,
    activeQuotes: 2,
    confirmedOrders: 4,
    totalValue: '₹18.40 L',
    status: 'Active',
  },
  {
    code: 'CL-0018',
    name: 'L&T Heavy Engineering',
    region: 'West',
    inquiries: 6,
    activeQuotes: 3,
    confirmedOrders: 3,
    totalValue: '₹15.20 L',
    status: 'Active',
  },
  {
    code: 'CL-0076',
    name: 'Tata Advanced Systems',
    region: 'South',
    inquiries: 5,
    activeQuotes: 1,
    confirmedOrders: 2,
    totalValue: '₹12.60 L',
    status: 'Active',
  },
  {
    code: 'CL-0102',
    name: 'Kirloskar Pneumatic Co.',
    region: 'West',
    inquiries: 4,
    activeQuotes: 2,
    confirmedOrders: 3,
    totalValue: '₹9.80 L',
    status: 'Active',
  },
  {
    code: 'CL-0139',
    name: 'Godrej Tooling Division',
    region: 'West',
    inquiries: 2,
    activeQuotes: 0,
    confirmedOrders: 0,
    totalValue: '₹0.00',
    status: 'Inactive',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// TAB 3: ORDERS DATA (Quotations, PO Pending SO, Order Book, Pending Delivery)
// ─────────────────────────────────────────────────────────────────────────────
export const ORDERS_KPIS = [
  {
    id: 'open-quotes',
    label: 'Open Quotations',
    value: '34',
    delta: '₹1.64 Cr value',
    trend: 'neutral',
    subtext: '14 under client negotiation',
    tone: 'info',
  },
  {
    id: 'po-pending-so',
    label: 'POs Pending Sales Order',
    value: '5',
    delta: '₹23.5 L blocked',
    trend: 'down',
    subtext: 'Customer PO received • SO pending',
    tone: 'danger',
  },
  {
    id: 'order-book',
    label: 'Confirmed Order Book',
    value: '₹1.25 Cr',
    delta: '+18.4%',
    trend: 'up',
    subtext: '26 confirmed orders this month',
    tone: 'success',
  },
  {
    id: 'pending-delivery',
    label: 'Pending Deliveries',
    value: '14',
    delta: '3 due this week',
    trend: 'warning',
    subtext: '₹62.4 L awaiting dispatch',
    tone: 'warning',
  },
];

export const MONTHLY_ORDER_BOOK = [
  { month: 'Jul', confirmed: 78, target: 85 },
  { month: 'Aug', confirmed: 92, target: 90 },
  { month: 'Sep', confirmed: 88, target: 95 },
  { month: 'Oct', confirmed: 106, target: 100 },
  { month: 'Nov', confirmed: 112, target: 110 },
  { month: 'Dec', confirmed: 125, target: 115 },
];

export const PRODUCT_CATEGORY_SALES = [
  { category: 'Granite Surface Plates', orders: 11, revenue: 46.5 },
  { category: 'Cast Iron Bed Plates', orders: 7, revenue: 38.0 },
  { category: 'Angle & Box Plates', orders: 5, revenue: 22.4 },
  { category: 'Straight Edges & Parallels', orders: 3, revenue: 17.6 },
];

export const PO_PENDING_SO_LIST = [
  {
    quotationNo: 'QT-2026-0194',
    client: 'Bharat Precision Gears Ltd.',
    poNumber: 'PO/BPG/26-884',
    poDate: '29 Nov 2026',
    value: '₹7.80 L',
    owner: 'Aarav Mehta',
    aging: '3 days',
  },
  {
    quotationNo: 'QT-2026-0189',
    client: 'Mahindra Aerospace',
    poNumber: 'MA/45001928',
    poDate: '28 Nov 2026',
    value: '₹5.40 L',
    owner: 'Priya Nair',
    aging: '4 days',
  },
  {
    quotationNo: 'QT-2026-0185',
    client: 'Tata Advanced Systems',
    poNumber: 'TAS-PO-7712',
    poDate: '26 Nov 2026',
    value: '₹4.95 L',
    owner: 'Priya Nair',
    aging: '6 days',
  },
  {
    quotationNo: 'QT-2026-0181',
    client: 'Kirloskar Pneumatic Co.',
    poNumber: 'KPC/99210',
    poDate: '30 Nov 2026',
    value: '₹3.10 L',
    owner: 'Rohan Kulkarni',
    aging: '2 days',
  },
  {
    quotationNo: 'QT-2026-0178',
    client: 'BEML Metrology Unit',
    poNumber: 'BEML-26-441',
    poDate: '01 Dec 2026',
    value: '₹2.25 L',
    owner: 'Sneha Joshi',
    aging: '1 day',
  },
];

export const RECENT_ORDER_CONFIRMATIONS = [
  {
    orderNo: 'OC-2026-0089',
    client: 'L&T Heavy Engineering',
    poRef: 'LT/HE/26-109',
    deliveryDue: '18 Dec 2026',
    value: '₹15.20 L',
    status: 'In Progress',
  },
  {
    orderNo: 'OC-2026-0088',
    client: 'Bharat Precision Gears Ltd.',
    poRef: 'PO/BPG/26-840',
    deliveryDue: '10 Dec 2026',
    value: '₹10.60 L',
    status: 'Confirmed',
  },
  {
    orderNo: 'OC-2026-0085',
    client: 'Kirloskar Pneumatic Co.',
    poRef: 'KPC/98902',
    deliveryDue: '06 Dec 2026',
    value: '₹6.70 L',
    status: 'Pending',
  },
  {
    orderNo: 'OC-2026-0082',
    client: 'Tata Advanced Systems',
    poRef: 'TAS-PO-7640',
    deliveryDue: '02 Dec 2026',
    value: '₹7.65 L',
    status: 'Completed',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// TAB 4: MY WORK QUEUE DATA (My Queue, Follow-ups, Meetings, Delegations)
// ─────────────────────────────────────────────────────────────────────────────
export const QUEUE_KPIS = [
  {
    id: 'open-queue',
    label: 'My Open Queue',
    value: '9',
    delta: '3 overdue',
    trend: 'down',
    subtext: '4 inquiries • 3 quotes • 2 orders',
    tone: 'warning',
  },
  {
    id: 'due-today',
    label: 'Due Today',
    value: '4',
    delta: '2 high priority',
    trend: 'neutral',
    subtext: 'Scheduled for 02 Dec 2026',
    tone: 'primary',
  },
  {
    id: 'todays-meetings',
    label: 'Today’s Meetings',
    value: '3',
    delta: 'Next at 03:30 PM',
    trend: 'info',
    subtext: '2 client calls • 1 internal review',
    tone: 'info',
  },
  {
    id: 'delegated-to-me',
    label: 'Delegated to Me',
    value: '2',
    delta: 'Active',
    trend: 'up',
    subtext: 'Covering Rohan Kulkarni (leave)',
    tone: 'success',
  },
];

export const MY_QUEUE_ITEMS = [
  {
    id: 'mq-1',
    refCode: 'QT-2026-0194',
    module: 'Orders',
    title: 'Convert Customer PO to Order Confirmation (Bharat Precision)',
    dueLabel: 'Overdue (2d)',
    dueCategory: 'OVERDUE',
    priority: 'High',
    done: false,
  },
  {
    id: 'mq-2',
    refCode: 'INQ-2026-0342',
    module: 'Sales',
    title: 'Send technical flatness tolerance sheet to Tata Advanced Systems',
    dueLabel: 'Overdue (1d)',
    dueCategory: 'OVERDUE',
    priority: 'High',
    done: false,
  },
  {
    id: 'mq-3',
    refCode: 'DL-2026-0118',
    module: 'Sales',
    title: 'Commercial negotiation follow-up call with Purchase Head',
    dueLabel: 'Today, 04:30 PM',
    dueCategory: 'TODAY',
    priority: 'Medium',
    done: false,
  },
  {
    id: 'mq-4',
    refCode: 'OC-2026-0085',
    module: 'Orders',
    title: 'Confirm dispatch readiness & packing list for Kirloskar',
    dueLabel: 'Today, 05:30 PM',
    dueCategory: 'TODAY',
    priority: 'High',
    done: false,
  },
  {
    id: 'mq-5',
    refCode: 'CL-0041',
    module: 'Client',
    title: 'Update GST & billing contact revision for Bharat Precision',
    dueLabel: 'Tomorrow',
    dueCategory: 'UPCOMING',
    priority: 'Low',
    done: false,
  },
];

export const TODAYS_MEETINGS = [
  {
    id: 'mt-1',
    time: '03:30 PM – 04:15 PM',
    title: 'Granite Surface Plate Spec Review',
    client: 'Tata Advanced Systems',
    mode: 'Video Call',
    status: 'Upcoming',
  },
  {
    id: 'mt-2',
    time: '04:30 PM – 05:00 PM',
    title: 'Final Price & Delivery Terms Closure',
    client: 'Bharat Precision Gears Ltd.',
    mode: 'Phone Call',
    status: 'Upcoming',
  },
  {
    id: 'mt-3',
    time: '11:00 AM – 11:30 AM',
    title: 'Weekly Order Book & Dispatch Sync',
    client: 'Internal Sales Team',
    mode: 'Conference Room',
    status: 'Completed',
  },
];

export const DELEGATED_TO_ME_LIST = [
  {
    id: 'del-1',
    fromUser: 'Rohan Kulkarni',
    scope: 'Sales Inquiries & Deal Follow-ups (West)',
    period: '01 Dec – 04 Dec 2026',
    openItems: 3,
    status: 'Active',
  },
  {
    id: 'del-2',
    fromUser: 'Sneha Joshi',
    scope: 'Quotation Revision Follow-up (BEML)',
    period: '02 Dec – 03 Dec 2026',
    openItems: 1,
    status: 'Active',
  },
];
