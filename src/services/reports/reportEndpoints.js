/**
 * src/services/reports/reportEndpoints.js
 * Centralized API endpoints for Reports module (Catalog + 21 Reports).
 * Mapped to Swagger OpenAPI definitions (/api/reports/*).
 */

const BASE = '/api/reports';

export const REPORT_ENDPOINTS = {
  // Catalog
  CATALOG:               `${BASE}`,

  // Sales & CRM
  INQUIRY_REGISTER:      `${BASE}/inquiry-register`,
  PENDING_FOLLOW_UP:     `${BASE}/pending-follow-up`,
  SALES_FUNNEL:          `${BASE}/sales-funnel`,
  LOST_BUSINESS:         `${BASE}/lost-business`,
  LEAD_SOURCE:           `${BASE}/lead-source-performance`,
  DEAL_PIPELINE:         `${BASE}/deal-pipeline`,
  MONTHLY_MIS:           `${BASE}/monthly-mis`,
  DORMANT_CLIENTS:       `${BASE}/dormant-clients`,
  SALES_ACTIVITY:        `${BASE}/sales-activity`,
  SALES_CYCLE:           `${BASE}/sales-cycle`,

  // Quotations & Orders
  QUOTATION_REGISTER:    `${BASE}/quotation-register`,
  PRICE_DISCOUNT:        `${BASE}/price-discount`,
  ORDER_BOOK:            `${BASE}/order-book`,
  PENDING_DELIVERY:      `${BASE}/pending-delivery`,
  PRODUCT_SALES:         `${BASE}/product-sales`,
  TAX_SUMMARY:           `${BASE}/tax-summary`,
  CLIENT_BUSINESS:       `${BASE}/client-business`,

  // People & Scorecards
  SALESPERSON_SCORECARD: `${BASE}/salesperson-scorecard`,

  // Projects
  PROJECT_STATUS:        `${BASE}/project-status`,
  PROJECT_COST:          `${BASE}/project-cost`,

  // Approvals & Governance
  PENDING_APPROVALS:     `${BASE}/pending-approvals`,
  APPROVAL_HISTORY:      `${BASE}/approval-history`,

  // Master Directories
  CLIENT_DIRECTORY:      `${BASE}/client-directory`,
  VENDOR_COMPLIANCE:     `${BASE}/vendor-compliance`,
  PRODUCT_CATALOGUE:     `${BASE}/product-catalogue`,
};
