/**
 * src/services/reports/reportService.js
 * Real Reports service communicating with backend endpoints.
 * Implements Report Catalog + 21 Reports mapped to Swagger OpenAPI specifications.
 */

import { axiosInstance } from '../../axiosConfig/axiosInstance';
import { REPORT_ENDPOINTS } from './reportEndpoints';
import { normalizeApiError } from '../../utils/apiError';

/**
 * Generic helper to execute report GET requests.
 * @param {string} endpoint - API endpoint path
 * @param {object} [params] - Query parameters
 */
async function fetchReport(endpoint, params) {
  try {
    const response = await axiosInstance.get(endpoint, params ? { params } : undefined);
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

// Catalog — returns all 21 report definitions
export const getReportCatalog = (params) => fetchReport(REPORT_ENDPOINTS.CATALOG, params);

// Sales & CRM
export const getInquiryRegister = (params) => fetchReport(REPORT_ENDPOINTS.INQUIRY_REGISTER, params);
export const getPendingFollowUp = (params) => fetchReport(REPORT_ENDPOINTS.PENDING_FOLLOW_UP, params);
export const getSalesFunnel = (params) => fetchReport(REPORT_ENDPOINTS.SALES_FUNNEL, params);
export const getLostBusiness = (params) => fetchReport(REPORT_ENDPOINTS.LOST_BUSINESS, params);
export const getLeadSourcePerformance = (params) => fetchReport(REPORT_ENDPOINTS.LEAD_SOURCE, params);
export const getDealPipeline = (params) => fetchReport(REPORT_ENDPOINTS.DEAL_PIPELINE, params);
export const getMonthlyMis = (params) => fetchReport(REPORT_ENDPOINTS.MONTHLY_MIS, params);
export const getDormantClients = (params) => fetchReport(REPORT_ENDPOINTS.DORMANT_CLIENTS, params);
export const getSalesActivity = (params) => fetchReport(REPORT_ENDPOINTS.SALES_ACTIVITY, params);
export const getSalesCycle = (params) => fetchReport(REPORT_ENDPOINTS.SALES_CYCLE, params);

// Quotations & Orders
export const getQuotationRegister = (params) => fetchReport(REPORT_ENDPOINTS.QUOTATION_REGISTER, params);
export const getPriceDiscount = (params) => fetchReport(REPORT_ENDPOINTS.PRICE_DISCOUNT, params);
export const getOrderBook = (params) => fetchReport(REPORT_ENDPOINTS.ORDER_BOOK, params);
export const getPendingDelivery = (params) => fetchReport(REPORT_ENDPOINTS.PENDING_DELIVERY, params);
export const getProductSales = (params) => fetchReport(REPORT_ENDPOINTS.PRODUCT_SALES, params);
export const getTaxSummary = (params) => fetchReport(REPORT_ENDPOINTS.TAX_SUMMARY, params);
export const getClientBusiness = (params) => fetchReport(REPORT_ENDPOINTS.CLIENT_BUSINESS, params);

// People & Scorecards
export const getSalespersonScorecard = (params) => fetchReport(REPORT_ENDPOINTS.SALESPERSON_SCORECARD, params);

// Projects
export const getProjectStatus = (params) => fetchReport(REPORT_ENDPOINTS.PROJECT_STATUS, params);
export const getProjectCost = (params) => fetchReport(REPORT_ENDPOINTS.PROJECT_COST, params);

// Approvals & Governance
export const getPendingApprovals = (params) => fetchReport(REPORT_ENDPOINTS.PENDING_APPROVALS, params);
export const getApprovalHistory = (params) => fetchReport(REPORT_ENDPOINTS.APPROVAL_HISTORY, params);

// Master Directories
export const getClientDirectory = (params) => fetchReport(REPORT_ENDPOINTS.CLIENT_DIRECTORY, params);
export const getVendorCompliance = (params) => fetchReport(REPORT_ENDPOINTS.VENDOR_COMPLIANCE, params);
export const getProductCatalogue = (params) => fetchReport(REPORT_ENDPOINTS.PRODUCT_CATALOGUE, params);

export const reportService = {
  getReportCatalog,
  getInquiryRegister,
  getPendingFollowUp,
  getSalesFunnel,
  getLostBusiness,
  getLeadSourcePerformance,
  getDealPipeline,
  getMonthlyMis,
  getDormantClients,
  getSalesActivity,
  getSalesCycle,
  getQuotationRegister,
  getPriceDiscount,
  getOrderBook,
  getPendingDelivery,
  getProductSales,
  getTaxSummary,
  getClientBusiness,
  getSalespersonScorecard,
  getProjectStatus,
  getProjectCost,
  getPendingApprovals,
  getApprovalHistory,
  getClientDirectory,
  getVendorCompliance,
  getProductCatalogue,
};

export default reportService;
