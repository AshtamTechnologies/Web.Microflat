/**
 * src/pages/reports/reportConfigs.js
 * Central configuration registry for all 21 Reports.
 * Maps columns, formats, filter bars, and service functions.
 */

import { reportService } from '../../services';
import { ApprovalStatusLabel } from '../../constants/approvalStatus';

export const REPORT_CONFIGS = {
  // ── Sales & CRM ───────────────────────────────────────────────────────────
  'inquiry-register': {
    title: 'Inquiry Master',
    subtitle: 'Comprehensive registry of incoming inquiries, statuses, and assigned sales representatives.',
    fetchFn: reportService.getInquiryRegister,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Inquiry Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search inquiry no, client...' },
    ],
    columns: [
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text', width: 140 },
      { key: 'inquiryDate', label: 'Date', format: 'date', width: 110 },
      { key: 'companyName', label: 'Company / Client', format: 'text', width: 220 },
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
      { key: 'region', label: 'Region' },
      { key: 'source', label: 'Source' },
      { key: 'priority', label: 'Priority' },
      { key: 'status', label: 'Status' },
      { key: 'assignedToName', label: 'Assigned To' },
    ],
  },

  'pending-follow-up': {
    title: 'Follow-up Tracker',
    subtitle: 'Ageing and upcoming client follow-ups across inquiries and active negotiations.',
    fetchFn: reportService.getPendingFollowUp,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search client, doc no...' },
    ],
    columns: [
      { key: 'documentType', label: 'Doc Type', format: 'badge' },
      { key: 'documentNo', label: 'Doc No', format: 'text' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'lastActionOn', label: 'Last Action On', format: 'date' },
      { key: 'daysPending', label: 'Days Pending', format: 'number', align: 'right' },
      { key: 'ageingBucket', label: 'Ageing Bucket', format: 'badge' },
      { key: 'assignedToName', label: 'Salesperson', format: 'text' },
    ],
  },

  'sales-funnel': {
    title: 'Sales Funnel',
    subtitle: 'Conversion stages and deal pipeline velocity from inquiry to won order.',
    fetchFn: reportService.getSalesFunnel,
    hasChart: true,
    chartNameKey: 'stage',
    chartValueKey: 'value',
    chartTitle: 'Pipeline Value by Stage (₹)',
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'stage', label: 'Funnel Stage', format: 'text' },
      { key: 'count', label: 'Count', format: 'number', align: 'right' },
      { key: 'value', label: 'Value', format: 'currency', align: 'right' },
      { key: 'conversionPercent', label: 'Conversion %', format: 'percent', align: 'right' },
    ],
  },

  'lost-business': {
    title: 'Loss Reason Analysis',
    subtitle: 'Dropped inquiries and lost negotiations with categorized loss reasons.',
    fetchFn: reportService.getLostBusiness,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Lost Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client, reason...' },
    ],
    columns: [
      { key: 'documentType', label: 'Type', format: 'badge' },
      { key: 'documentNo', label: 'Doc No', format: 'text' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'value', label: 'Lost Value', format: 'currency', align: 'right' },
      { key: 'lostOn', label: 'Lost Date', format: 'date' },
      { key: 'reason', label: 'Reason', format: 'text' },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
  },

  'lead-source-performance': {
    title: 'Lead Channel ROI',
    subtitle: 'Effectiveness and conversion rates across different marketing and inquiry channels.',
    fetchFn: reportService.getLeadSourcePerformance,
    hasChart: true,
    chartNameKey: 'sourceName',
    chartValueKey: 'orderValue',
    chartTitle: 'Revenue by Lead Channel (₹)',
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'sourceName', label: 'Lead Source', format: 'text' },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'won', label: 'Won', format: 'number', align: 'right' },
      { key: 'lost', label: 'Lost', format: 'number', align: 'right' },
      { key: 'orders', label: 'Orders Won', format: 'number', align: 'right' },
      { key: 'conversionPercent', label: 'Win Rate %', format: 'percent', align: 'right' },
      { key: 'orderValue', label: 'Total Revenue', format: 'currency', align: 'right' },
    ],
  },

  'deal-pipeline': {
    title: 'Active Deals',
    subtitle: 'Active opportunities in pipeline with expected values and negotiation stages.',
    fetchFn: reportService.getDealPipeline,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Deal Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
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
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
  },

  // ── Quotations & Orders ───────────────────────────────────────────────────
  'quotation-register': {
    title: 'Quotes Master',
    subtitle: 'Official commercial quotations issued, latest revisions, validity, and statuses.',
    fetchFn: reportService.getQuotationRegister,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Quotation Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search quotation no, client...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text' },
      { key: 'quotationDate', label: 'Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'inquiryNo', label: 'Inquiry No', format: 'text' },
      { key: 'revisionNo', label: 'Rev No', format: 'number', align: 'right' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'validUntil', label: 'Valid Until', format: 'date' },
      { key: 'daysToExpiry', label: 'Days Left', format: 'number', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
      { key: 'assignedToName', label: 'Assigned To', format: 'text' },
    ],
  },

  'price-discount': {
    title: 'Price & Discount Variance',
    subtitle: 'Analysis of standard price deviations, special discounts, and margins offered.',
    fetchFn: reportService.getPriceDiscount,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client, quotation...' },
    ],
    columns: [
      { key: 'quotationNo', label: 'Quotation No', format: 'text' },
      { key: 'quotationDate', label: 'Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'firstQuotedValue', label: 'First Quote', format: 'currency', align: 'right' },
      { key: 'finalQuotedValue', label: 'Final Quote', format: 'currency', align: 'right' },
      { key: 'discount', label: 'Discount', format: 'currency', align: 'right' },
      { key: 'discountPercent', label: 'Discount %', format: 'percent', align: 'right' },
      { key: 'status', label: 'Status', format: 'badge' },
    ],
  },

  'order-book': {
    title: 'Confirmed Orders',
    subtitle: 'Confirmed sales orders booked, order values, and fulfillment progress.',
    fetchFn: reportService.getOrderBook,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Order Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client...' },
    ],
    columns: [
      { key: 'orderConfirmationNo', label: 'Order No', format: 'text' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'clientPoNo', label: 'PO No', format: 'text' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'expectedDeliveryDate', label: 'Delivery Date', format: 'date' },
      { key: 'status', label: 'Status', format: 'badge' },
    ],
  },

  'pending-delivery': {
    title: 'Dispatch & Delivery Schedule',
    subtitle: 'Orders pending shipment, manufacturing progress, and overdue dispatch tracking.',
    fetchFn: reportService.getPendingDelivery,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Expected Date Range' },
      { type: 'search', key: 'Search', placeholder: 'Search order no, client...' },
      { type: 'boolean', key: 'OverdueOnly', label: 'Overdue Only' },
    ],
    columns: [
      { key: 'orderConfirmationNo', label: 'Order No', format: 'text' },
      { key: 'orderConfirmationDate', label: 'Order Date', format: 'date' },
      { key: 'clientName', label: 'Client', format: 'text' },
      { key: 'totalQuantity', label: 'Quantity', format: 'number', align: 'right' },
      { key: 'totalAmount', label: 'Total Amount', format: 'currency', align: 'right' },
      { key: 'expectedDeliveryDate', label: 'Expected Delivery', format: 'date' },
      { key: 'daysLeft', label: 'Days Left', format: 'number', align: 'right' },
      { key: 'projectStatus', label: 'Status', format: 'badge' },
    ],
  },

  'product-sales': {
    title: 'Sales by Product',
    subtitle: 'Quantity and volume sales breakdown by product family, category, and client.',
    fetchFn: reportService.getProductSales,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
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
    ],
  },

  'tax-summary': {
    title: 'Tax Summary',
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
  },

  'client-business': {
    title: 'Customer Account Summary',
    subtitle: 'Inquiries, quotations, orders, value, win % and last activity per client.',
    fetchFn: reportService.getClientBusiness,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search client code, name...' },
    ],
    columns: [
      { key: 'clientName', label: 'Client Name', format: 'text', width: 220 },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right', width: 110 },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right', width: 110 },
      { key: 'orders', label: 'Orders', format: 'number', align: 'right', width: 100 },
      { key: 'orderValue', label: 'Order Value', format: 'currency', align: 'right', width: 140 },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent', align: 'right', width: 110 },
    ],
    exportColumns: [
      { key: 'clientCode', label: 'Client Code' },
      { key: 'clientName', label: 'Client Name' },
      { key: 'inquiries', label: 'Inquiries' },
      { key: 'quotations', label: 'Quotations' },
      { key: 'orders', label: 'Orders' },
      { key: 'orderValue', label: 'Order Value', format: 'currency' },
      { key: 'wonInquiries', label: 'Won Inquiries' },
      { key: 'winPercent', label: 'Win Rate %', format: 'percent' },
      { key: 'lastInquiryDate', label: 'Last Inquiry Date', format: 'date' },
      { key: 'lastOrderDate', label: 'Last Order Date', format: 'date' },
    ],
  },

  // ── People & Scorecards ───────────────────────────────────────────────────
  'salesperson-scorecard': {
    title: 'Executive Sales Scorecard',
    subtitle: 'Individual sales performance metrics, deal closures, conversion rates, and revenue.',
    fetchFn: reportService.getSalespersonScorecard,
    hasChart: true,
    chartNameKey: 'userName',
    chartValueKey: 'orderValue',
    chartTitle: 'Revenue by Salesperson (₹)',
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
    ],
    columns: [
      { key: 'userName', label: 'Salesperson', format: 'text' },
      { key: 'inquiries', label: 'Inquiries', format: 'number', align: 'right' },
      { key: 'quotations', label: 'Quotations', format: 'number', align: 'right' },
      { key: 'orders', label: 'Orders Closed', format: 'number', align: 'right' },
      { key: 'winPercent', label: 'Win %', format: 'percent', align: 'right' },
      { key: 'orderValue', label: 'Total Revenue', format: 'currency', align: 'right' },
    ],
  },

  // ── Projects ──────────────────────────────────────────────────────────────
  'project-status': {
    title: 'Project Status',
    subtitle: 'Milestone tracking, manufacturing completion %, and target delivery schedules.',
    fetchFn: reportService.getProjectStatus,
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
    ],
  },

  'project-cost': {
    title: 'Project Cost Variance',
    subtitle: 'Budgeted vs actual incurred costs, material expenses, and margin variance.',
    fetchFn: reportService.getProjectCost,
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
    ],
  },

  // ── Approvals & Governance ────────────────────────────────────────────────
  'pending-approvals': {
    title: 'Pending Approvals',
    subtitle: 'Pending approval requests and work-queue items with who holds them and days pending.',
    fetchFn: reportService.getPendingApprovals,
    hideSummaryCards: true,
    filters: [
      {
        type: 'select',
        key: 'Source',
        label: 'Source',
        options: [
          { value: '', label: 'All Sources' },
          { value: 'Approval', label: 'Approvals' },
          { value: 'Task', label: 'Tasks' },
        ],
      },
      { type: 'search', key: 'Search', placeholder: 'Search doc no, requested by...' },
    ],
    columns: [
      { key: 'source', label: 'Type', format: 'badge', width: 110 },
      { key: 'reference', label: 'Document No', format: 'text', width: 140 },
      { key: 'moduleName', label: 'Module', format: 'badge', width: 140 },
      { key: 'title', label: 'Subject / Title', format: 'text', width: 260 },
      { key: 'pendingWith', label: 'Pending With', format: 'text', width: 140 },
      { key: 'daysPending', label: 'Days Pending', format: 'number', align: 'right', width: 100 },
    ],
    exportColumns: [
      { key: 'source', label: 'Type' },
      { key: 'reference', label: 'Document No' },
      { key: 'moduleName', label: 'Module' },
      { key: 'title', label: 'Subject / Title' },
      { key: 'initiatedByName', label: 'Requested By' },
      { key: 'initiatedOn', label: 'Submitted On', format: 'date' },
      { key: 'pendingWith', label: 'Pending With' },
      { key: 'daysPending', label: 'Days Pending' },
      { key: 'dueDate', label: 'Due Date', format: 'date' },
    ],
  },

  'approval-history': {
    title: 'Approval History & Turnaround',
    subtitle: 'Approved / rejected requests with approver, delegation, comments and turnaround hours.',
    fetchFn: reportService.getApprovalHistory,
    filters: [
      { type: 'daterange', fromKey: 'FromDate', toKey: 'ToDate', label: 'Action Date Range' },
      { type: 'financialYear', key: 'FinancialYearId', label: 'Financial Year' },
      { type: 'month', key: 'Month', label: 'Month' },
      { type: 'search', key: 'Search', placeholder: 'Search doc no, approver...' },
    ],
    columns: [
      { key: 'moduleName', label: 'Module', format: 'badge' },
      { key: 'reference', label: 'Document No', format: 'text' },
      { key: 'approvalType', label: 'Approval Type', format: 'text' },
      { key: 'actionedByName', label: 'Approver', format: 'text' },
      {
        key: 'status',
        label: 'Decision',
        format: 'badge',
        formatValue: (val) => ApprovalStatusLabel[val] || val,
      },
      { key: 'actionedOn', label: 'Action Date', format: 'date', width: 120 },
      { key: 'comments', label: 'Comments / Remarks', format: 'text' },
      { key: 'hoursTaken', label: 'Hours Taken', format: 'number', align: 'right', width: 140 },
    ],
  },

  // ── Master Directories ────────────────────────────────────────────────────
  'client-directory': {
    title: 'Client Master Directory',
    subtitle: 'Complete customer database with regions, GST compliance, and primary contacts.',
    fetchFn: reportService.getClientDirectory,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search client code, company...' },
      { type: 'boolean', key: 'MissingGst', label: 'Missing GST' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'clientCode', label: 'Client Code', format: 'text' },
      { key: 'clientName', label: 'Company / Client', format: 'text' },
      { key: 'state', label: 'State', format: 'text' },
      { key: 'gstNo', label: 'GST No', format: 'text' },
      { key: 'primaryContactName', label: 'Primary Contact', format: 'text' },
      { key: 'primaryContactEmail', label: 'Email', format: 'text' },
      { key: 'primaryContactPhone', label: 'Phone', format: 'text' },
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
    subtitle: 'Vendor qualification status, PAN/GST compliance, and bank account verification.',
    fetchFn: reportService.getVendorCompliance,
    filters: [
      { type: 'search', key: 'Search', placeholder: 'Search vendor code, name...' },
      { type: 'boolean', key: 'BankVerified', label: 'Bank Verified' },
    ],
    columns: [
      { key: 'vendorCode', label: 'Vendor Code', format: 'text' },
      { key: 'vendorName', label: 'Vendor Name', format: 'text' },
      { key: 'panNo', label: 'PAN', format: 'text' },
      { key: 'gstNo', label: 'GST', format: 'text' },
      {
        key: 'bankVerified',
        label: 'Bank Status',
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
        label: 'Active',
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
      { type: 'search', key: 'Search', placeholder: 'Search product code, name...' },
      { type: 'boolean', key: 'IsActive', label: 'Active Only' },
    ],
    columns: [
      { key: 'productCode', label: 'Product Code', format: 'text' },
      { key: 'productName', label: 'Product Name', format: 'text' },
      { key: 'category', label: 'Category', format: 'text' },
      { key: 'primaryStandard', label: 'Standard', format: 'text' },
      { key: 'material', label: 'Material', format: 'text' },
      { key: 'finishType', label: 'Finish', format: 'text' },
      {
        key: 'isActive',
        label: 'Status',
        format: 'badge',
        formatValue: (val) => (val ? 'Active' : 'Inactive'),
      },
    ],
  },
};
