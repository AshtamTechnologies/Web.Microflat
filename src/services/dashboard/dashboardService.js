/**
 * src/services/dashboard/dashboardService.js
 * Dedicated server-aggregated Dashboard endpoints (/api/dashboard/...).
 */

import { axiosInstance } from '../../axiosConfig/axiosInstance';
import { normalizeApiError } from '../../utils/apiError';

const BASE = '/api/dashboard';

async function fetchDashboard(endpoint, params) {
  try {
    const cleanParams = params
      ? Object.fromEntries(
          Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
        )
      : undefined;
    const response = await axiosInstance.get(
      endpoint,
      cleanParams && Object.keys(cleanParams).length > 0 ? { params: cleanParams } : undefined
    );
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export const getSalesOverview = (params) => fetchDashboard(`${BASE}/sales-overview`, params);
export const getInquiriesMonthly = (params) => fetchDashboard(`${BASE}/inquiries-monthly`, params);
export const getClientsOverview = (params) => fetchDashboard(`${BASE}/clients-overview`, params);
export const getOrdersOverview = (params) => fetchDashboard(`${BASE}/orders-overview`, params);
export const getRegionSalespersonBusiness = (params) =>
  fetchDashboard(`${BASE}/region-salesperson-business`, params);
export const getRegionProductSales = (params) =>
  fetchDashboard(`${BASE}/region-product-sales`, params);

export const dashboardService = {
  getSalesOverview,
  getInquiriesMonthly,
  getClientsOverview,
  getOrdersOverview,
  getRegionSalespersonBusiness,
  getRegionProductSales,
};

export default dashboardService;
