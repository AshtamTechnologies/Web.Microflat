/**
 * services/index.js — Unified service provider.
 *
 * Switches between real API services and offline mock services based on:
 *   import.meta.env.VITE_USE_MOCK_API === 'true' (default: false).
 * Approvals always use the live API service.
 *
 * Each service exports capabilities indicating supported features.
 */

import * as realAuth from './auth/authService';
import * as mockAuth from './auth/authService.mock';

import * as realUsers from './users/usersService';
import * as mockUsers from './users/usersService.mock';

import * as realRoles from './roles/rolesService';
import * as mockRoles from './roles/rolesService.mock';

import * as realProcessFlow from './processFlow/processFlowService';
import * as mockProcessFlow from './processFlow/processFlowService.mock';

import * as realDocumentTypes from './documentTypes/documentTypesService';
import * as mockDocumentTypes from './documentTypes/documentTypesService.mock';

import * as realDocumentSeries from './documentSeries/documentSeriesService';
import * as mockDocumentSeries from './documentSeries/documentSeriesService.mock';

import * as realVendors from './vendors/vendorService';
import * as mockVendors from './vendors/vendorService.mock';

import * as realClients from './clients/clientService';
import * as mockClients from './clients/clientService.mock';

import * as realApprovals from './approvals/approvalsService';

import * as realUoms from './uom/uomService';
import * as mockUoms from './uom/uomService.mock';

import * as realRegions from './regions/regionService';
import * as mockRegions from './regions/regionService.mock';

import * as realPaymentTerms from './paymentTerms/paymentTermService';
import * as mockPaymentTerms from './paymentTerms/paymentTermService.mock';

import * as realGrades from './grades/gradesService';
import * as mockGrades from './grades/gradesService.mock';

import * as realMaterials from './materials/materialsService';
import * as mockMaterials from './materials/materialsService.mock';

import * as realSpecParameters from './specParameters/specParametersService';
import * as mockSpecParameters from './specParameters/specParametersService.mock';

import * as realStandards from './standards/standardsService';
import * as mockStandards from './standards/standardsService.mock';

import * as realCurrencies from './currencies/currencyService';
import * as mockCurrencies from './currencies/currencyService.mock';

import * as realProductCategories from './productCategories/productCategoriesService';
import * as mockProductCategories from './productCategories/productCategoriesService.mock';

import * as realTaxConfigs from './taxConfigs/taxConfigsService';
import * as mockTaxConfigs from './taxConfigs/taxConfigsService.mock';

import * as realProducts from './products/productService';
import { projectService } from './projects/projectService';

import * as delegationService from './delegation/delegationService';

import * as geographyService from './geography/geographyService';

import * as meetingsService from './meetings/meetingsService';

import * as realFinancialYears from './financialYears/financialYearService';
import * as mockFinancialYears from './financialYears/financialYearService.mock';

import * as realEmailTemplates from './emailTemplates/emailTemplatesService';
import * as mockEmailTemplates from './emailTemplates/emailTemplatesService.mock';

import * as realMyQueue from './myQueue/myQueueService';
import * as mockMyQueue from './myQueue/myQueueService.mock';

import * as realNotifications from './notifications/notificationsService';
import * as mockNotifications from './notifications/notificationsService.mock';

import * as realOrderConfirmations from './salesOrders/orderConfirmationService';
import * as realQuotations from './quotations/quotationService';
import * as realDeliveryTerms from './deliveryTerms/deliveryTermService';
import * as mockDeliveryTerms from './deliveryTerms/deliveryTermService.mock';

import * as realNotificationSetup from './notificationSetup/notificationSetupService';
import * as mockNotificationSetup from './notificationSetup/notificationSetupService.mock';

import * as realDeals from './deals/dealService';
import * as mockDeals from './deals/dealService.mock';

import * as realInquiries from './inquiries/inquiryService';
import * as mockInquiries from './inquiries/inquiryService.mock';

import * as realReports from './reports/reportService';
import * as realProformaInvoices from './proformaInvoices/proformaInvoiceService';
import * as realExportRegistrations from './exportRegistrations/exportRegistrationService';
import * as realDashboard from './dashboard/dashboardService';

const useMock = import.meta.env.VITE_USE_MOCK_API === 'true';

export const authService = useMock ? mockAuth : realAuth;
export const userService = useMock ? mockUsers : realUsers;
export const roleService = useMock ? mockRoles : realRoles;
export const processFlowService = useMock ? mockProcessFlow : realProcessFlow;
export const documentTypesService = useMock ? mockDocumentTypes : realDocumentTypes;
export const documentSeriesService = useMock ? mockDocumentSeries : realDocumentSeries;
export const vendorService = useMock ? mockVendors : realVendors;
export const clientService = useMock ? mockClients : realClients;
export const approvalsService = realApprovals;
export const uomService = useMock ? mockUoms : realUoms;
export const regionService = useMock ? mockRegions : realRegions;
export const paymentTermService = useMock ? mockPaymentTerms : realPaymentTerms;
export const gradesService = useMock ? mockGrades : realGrades;
export const materialsService = useMock ? mockMaterials : realMaterials;
export const specParametersService = useMock ? mockSpecParameters : realSpecParameters;
export const standardsService = useMock ? mockStandards : realStandards;
export const currencyService = useMock ? mockCurrencies : realCurrencies;
export const productCategoriesService = useMock ? mockProductCategories : realProductCategories;
export const taxConfigService = useMock ? mockTaxConfigs : realTaxConfigs;
export const productService = realProducts;
export const financialYearService = useMock ? mockFinancialYears : realFinancialYears;
export const emailTemplatesService = useMock ? mockEmailTemplates : realEmailTemplates;
export const myQueueService = useMock ? mockMyQueue : realMyQueue;
export const notificationsService = useMock ? mockNotifications : realNotifications;
export const orderConfirmationService = realOrderConfirmations;
export const quotationService = realQuotations;
export const deliveryTermService = useMock ? mockDeliveryTerms : realDeliveryTerms;
export const notificationSetupService = useMock ? mockNotificationSetup : realNotificationSetup;
export const dealService = useMock ? mockDeals : realDeals;
export const inquiryService = useMock ? mockInquiries : realInquiries;
export { delegationService };
export { geographyService };
export { meetingsService };
export { projectService };
export const reportService = realReports;
export const proformaInvoiceService = realProformaInvoices;
export const exportRegistrationService = realExportRegistrations;
export const dashboardService = realDashboard;
export const isMockApi = useMock;
