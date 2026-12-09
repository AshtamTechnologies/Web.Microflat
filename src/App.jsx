import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DashboardPreviewPage from './pages/DashboardPreviewPage';
import DashboardTabsPreviewPage from './pages/DashboardTabsPreviewPage';
import CrmDashboardStaticPage from './pages/crmDashboard/CrmDashboardStaticPage';
import DelegationPage from './pages/delegation/DelegationPage';
import AllDelegationsPage from './pages/delegation/AllDelegationsPage';
import DelegationFormPage from './pages/delegation/DelegationFormPage';
import DelegationViewPage from './pages/delegation/DelegationViewPage';
import MeetingPage from './pages/meetings/MeetingPage';
import MeetingFormPage from './pages/meetings/MeetingFormPage';
import MeetingViewPage from './pages/meetings/MeetingViewPage';
import AppLayout from './components/layout/AppLayout';
import UsersPage from './pages/users/UsersPage';
import { UsersProvider } from './context/UsersContext';
import VendorsPage from './pages/vendors/VendorsPage';
import VendorDashboardPage from './pages/vendors/VendorDashboardPage';
import VendorFormPage from './pages/vendors/VendorFormPage';
import VendorApprovalPage from './pages/approvals/VendorApprovalPage';
import VendorApprovalViewPage from './pages/approvals/VendorApprovalViewPage';
import PurchaseRequisitionApprovalPage from './pages/approvals/PurchaseRequisitionApprovalPage';
import ApprovalsPage from './pages/approvals/ApprovalsPage';
import ApprovalSettingsPage from './pages/approvals/ApprovalSettingsPage';
import VendorEffectiveDatesPage from './pages/vendors/VendorEffectiveDatesPage';
import { VendorsProvider } from './context/VendorsContext';
import VendorBankDetailsPage from './pages/vendorBankDetails/VendorBankDetailsPage';
import VendorBankDetailsFormPage from './pages/vendorBankDetails/VendorBankDetailsFormPage';
import VendorBankDetailsViewPage from './pages/vendorBankDetails/VendorBankDetailsViewPage';
import { VendorBankDetailsProvider } from './context/VendorBankDetailsContext';
import { CountryStateProvider } from './context/CountryStateContext';

import PurchaseRequisition from './pages/PurchaseRequisition/PurchaseRequisition';
import PurchaseRequisitionDashboardPage from './pages/PurchaseRequisition/PurchaseRequisitionDashboardPage';
import PurchaseRequisitionCreate from './pages/PurchaseRequisition/PurchaseRequisitionCreate';
import PurchaseRequisitionView from './pages/PurchaseRequisition/PurchaseRequisitionView';
import PurchaseRequisitionEdit from './pages/PurchaseRequisition/PurchaseRequisitionEdit';
import { PurchaseRequisitionProvider } from './context/PurchaseRequisitionContext';

import InquiriesPage from './pages/inquiries/InquiriesPage';
import InquiryFormPage from './pages/inquiries/InquiryFormPage';
import InquiryViewPage from './pages/inquiries/InquiryViewPage';
import { InquiriesProvider } from './context/InquiriesContext';
import DealsPage from './pages/deals/DealsPage';
import DealViewPage from './pages/deals/DealViewPage';
import { DealsProvider } from './context/DealsContext';
import { InquiryDocumentsProvider } from './context/InquiryDocumentsContext';

import QuotationsPage from './pages/quotations/QuotationsPage';
import QuotationFormPage from './pages/quotations/QuotationFormPage';
import QuotationViewPage from './pages/quotations/QuotationViewPage';
import { QuotationsProvider } from './context/QuotationsContext';

import SalesOrdersPage from './pages/salesOrders/SalesOrdersPage';
import SalesOrderFormPage from './pages/salesOrders/SalesOrderFormPage';
import SalesOrderViewPage from './pages/salesOrders/SalesOrderViewPage';
import { SalesOrdersProvider } from './context/SalesOrdersContext';

import ProformaInvoicesPage from './pages/proformaInvoices/ProformaInvoicesPage';
import ProformaInvoiceFormPage from './pages/proformaInvoices/ProformaInvoiceFormPage';
import ExportRegistrationsPage from './pages/configuration/ExportRegistrationsPage';

import ProjectsListPage from './pages/projects/ProjectsListPage';
import ProjectFormPage from './pages/projects/ProjectFormPage';
import ProjectDetailPage from './pages/projects/ProjectDetailPage';

import SeriesSetupPage from './pages/configuration/SeriesSetupPage';
import FinancialYearsPage from './pages/configuration/FinancialYearsPage';
import { SeriesProvider } from './context/SeriesContext';
import { FinancialYearsProvider } from './context/FinancialYearsContext';

import EmailTemplatesPage from './pages/configuration/EmailTemplatesPage';
import EmailTemplateFormPage from './pages/configuration/EmailTemplateFormPage';
import { EmailTemplatesProvider } from './context/EmailTemplatesContext';
import MyQueuePage from './pages/queue/MyQueuePage';
import { NotificationsProvider } from './context/NotificationsContext';
import DocumentTypesPage from './pages/configuration/DocumentTypesPage';
import { DocumentTypesProvider } from './context/DocumentTypesContext';

import ProductCategoriesPage from './pages/configuration/ProductCategoriesPage';
import { ProductCategoriesProvider } from './context/ProductCategoriesContext';
import ProductsPage from './pages/products/ProductsPage';
import ProductPriceListPage from './pages/products/ProductPriceListPage';
import ProductFormPage from './pages/products/ProductFormPage';
import ProductViewPage from './pages/products/ProductViewPage';
import { ProductsProvider } from './context/ProductsContext';
import GradesPage from './pages/configuration/GradesPage';
import { GradesProvider } from './context/GradesContext';
import MaterialsPage from './pages/configuration/MaterialsPage';
import { MaterialsProvider } from './context/MaterialsContext';
import SpecParametersPage from './pages/configuration/SpecParametersPage';
import { SpecParametersProvider } from './context/SpecParametersContext';
import StandardsPage from './pages/configuration/StandardsPage';
import CurrenciesPage from './pages/configuration/CurrenciesPage';
import { CurrenciesProvider } from './context/CurrenciesContext';
import { StandardsProvider } from './context/StandardsContext';

import UomPage from './pages/configuration/UomPage';
import { UomProvider } from './context/UomContext';

import RegionsPage from './pages/configuration/RegionsPage';
import { RegionsProvider } from './context/RegionsContext';

import PaymentTermsPage from './pages/configuration/PaymentTermsPage';
import { PaymentTermsProvider } from './context/PaymentTermsContext';
import DeliveryTermsPage from './pages/configuration/DeliveryTermsPage';
import { DeliveryTermsProvider } from './context/DeliveryTermsContext';
import NotificationSetupPage from './pages/configuration/NotificationSetupPage';
import { NotificationSetupProvider } from './context/NotificationSetupContext';

import TaxConfigsPage from './pages/configuration/TaxConfigsPage';
import { TaxConfigsProvider } from './context/TaxConfigsContext';

import ProcessFlowsPage from './pages/configuration/processFlow/ProcessFlowsPage';
import ProcessFlowEditorPage from './pages/configuration/processFlow/ProcessFlowEditorPage';

import UserViewPage from './pages/users/UserViewPage';
import { UserSessionsProvider } from './context/UserSessionsContext';
import { AuthProvider, useAuthContext } from './context/AuthContext';

import ClientsPage from './pages/clients/ClientsPage';
import ClientFormPage from './pages/clients/ClientFormPage';
import ClientEffectiveDatesPage from './pages/clients/ClientEffectiveDatesPage';
import { ClientsProvider } from './context/ClientsContext';

import CompanyRegistrationPage from './pages/companyRegistration/CompanyRegistrationPage';
import CompanyFormPage from './pages/companyRegistration/CompanyFormPage';
import CompanyViewPage from './pages/companyRegistration/CompanyViewPage';
import { CompanyProvider } from './context/CompanyContext';
import CompanyBankDetailsPage from './pages/companyBankDetails/CompanyBankDetailsPage';
import CompanyBankDetailsFormPage from './pages/companyBankDetails/CompanyBankDetailsFormPage';
import CompanyBankDetailsViewPage from './pages/companyBankDetails/CompanyBankDetailsViewPage';
import { CompanyBankDetailsProvider } from './context/CompanyBankDetailsContext';
import { ProcessFlowProvider } from './context/ProcessFlowContext';
import ReportsHubPage from './pages/reports/ReportsHubPage';
import ReportViewPage from './pages/reports/ReportViewPage';
import ReportPlaceholderPage from './pages/reports/ReportPlaceholderPage';
import ScrollToTop from './components/common/ScrollToTop';
import { GlobalTooltip } from './components/ui';

/**
 * Route guard: enforces authentication on protected routes.
 * While restoring session on reload, renders a clean loading state.
 * If not authenticated, redirects to /login preserving the return path.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuthContext();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-xs text-text-muted font-medium">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <GlobalTooltip />
      <AuthProvider>
        <UserSessionsProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<LoginPage />} />
            <Route path="/reset-password" element={<LoginPage />} />

            {/* Authenticated routes — wrapped in ProtectedRoute, AppLayout, and Context Providers */}
            <Route
              element={
                <ProtectedRoute>
                  <CountryStateProvider>
                    <UsersProvider>
                      <VendorsProvider>
                        <VendorBankDetailsProvider>
                          <ClientsProvider>
                            <PurchaseRequisitionProvider>
                              <DealsProvider>
                              <InquiriesProvider>
                                <ProductsProvider>
                                <InquiryDocumentsProvider>
                                  <DocumentTypesProvider>
                                    <ProductCategoriesProvider>
                                      <GradesProvider>
                                        <MaterialsProvider>
                                          <SpecParametersProvider>
                                            <StandardsProvider>
                                            <CurrenciesProvider>
                                      <UomProvider>
                                        <RegionsProvider>
                                          <PaymentTermsProvider>
                                            <DeliveryTermsProvider>
                                              <TaxConfigsProvider>
                                              <SeriesProvider>
                                                <FinancialYearsProvider>
                                                  <CompanyProvider>
                                                    <CompanyBankDetailsProvider>
                                                      <ProcessFlowProvider>
                                                        <QuotationsProvider>
                                                          <SalesOrdersProvider>
                                                            <EmailTemplatesProvider>
                                                              <NotificationsProvider>
                                                                <NotificationSetupProvider>
                                                                  <AppLayout />
                                                                </NotificationSetupProvider>
                                                              </NotificationsProvider>
                                                            </EmailTemplatesProvider>
                                                          </SalesOrdersProvider>
                                                        </QuotationsProvider>
                                                      </ProcessFlowProvider>
                                                    </CompanyBankDetailsProvider>
                                                  </CompanyProvider>
                                                </FinancialYearsProvider>
                                              </SeriesProvider>
                                            </TaxConfigsProvider>
                                          </DeliveryTermsProvider>
                                          </PaymentTermsProvider>
                                        </RegionsProvider>
                                      </UomProvider>
                                            </CurrenciesProvider>
                                            </StandardsProvider>
                                          </SpecParametersProvider>
                                        </MaterialsProvider>
                                      </GradesProvider>
                                    </ProductCategoriesProvider>
                                  </DocumentTypesProvider>
                                </InquiryDocumentsProvider>
                                </ProductsProvider>
                              </InquiriesProvider>
                              </DealsProvider>
                            </PurchaseRequisitionProvider>
                          </ClientsProvider>
                        </VendorBankDetailsProvider>
                      </VendorsProvider>
                    </UsersProvider>
                  </CountryStateProvider>
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/dashboard-preview" element={<DashboardPreviewPage />} />
              <Route path="/dashboard-preview-tabs" element={<DashboardTabsPreviewPage />} />
              <Route path="/crm-dashboard" element={<CrmDashboardStaticPage />} />
              <Route path="/my-queue" element={<MyQueuePage />} />
              <Route path="/delegation" element={<DelegationPage />} />
              <Route path="/delegation/all" element={<AllDelegationsPage />} />
              <Route path="/delegation/new" element={<DelegationFormPage />} />
              <Route path="/delegation/:id" element={<DelegationViewPage />} />
              <Route path="/delegation/:id/edit" element={<DelegationFormPage />} />

              {/* Meeting Routes */}
              <Route path="/meetings" element={<MeetingPage />} />
              <Route path="/meetings/new" element={<MeetingFormPage />} />
              <Route path="/meetings/:id" element={<MeetingViewPage />} />
              <Route path="/meetings/:id/edit" element={<MeetingFormPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/users/:id" element={<UserViewPage />} />
              <Route path="/vendors" element={<VendorsPage />} />
              <Route path="/vendors/dashboard" element={<VendorDashboardPage />} />
              <Route path="/vendors/new" element={<VendorFormPage />} />
              <Route path="/vendors/:id" element={<VendorEffectiveDatesPage />} />
              <Route path="/vendors/:id/edit" element={<VendorFormPage />} />
              <Route path="/vendors/:id/effective-dates" element={<VendorEffectiveDatesPage />} />
              <Route path="/approvals" element={<ApprovalsPage />} />
              <Route path="/approvals/:id" element={<VendorApprovalViewPage />} />
              <Route path="/approvals/settings" element={<ApprovalSettingsPage />} />
              <Route path="/approvals/vendors" element={<VendorApprovalPage />} />
              <Route path="/approvals/vendors/:id" element={<VendorApprovalViewPage />} />
              <Route path="/approvals/purchase-requisitions" element={<PurchaseRequisitionApprovalPage />} />

              {/* Vendor Bank Details Routes */}
              <Route path="/vendor-bank-details" element={<VendorBankDetailsPage />} />
              <Route path="/vendor-bank-details/new" element={<VendorBankDetailsFormPage />} />
              <Route path="/vendor-bank-details/:vendorId" element={<VendorBankDetailsViewPage />} />
              <Route path="/vendor-bank-details/:vendorId/view" element={<VendorBankDetailsViewPage />} />
              <Route path="/vendor-bank-details/:vendorId/edit" element={<VendorBankDetailsFormPage />} />

              {/* Client Routes */}
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/clients/new" element={<ClientFormPage />} />
              <Route path="/clients/:id" element={<ClientEffectiveDatesPage />} />
              <Route path="/clients/:id/edit" element={<ClientEffectiveDatesPage />} />
              <Route path="/clients/:id/effective-dates" element={<ClientEffectiveDatesPage />} />

              {/* Company Registration Routes */}
              <Route path="/company-registration" element={<CompanyRegistrationPage />} />
              <Route path="/company-registration/new" element={<CompanyFormPage />} />
              <Route path="/company-registration/:id" element={<CompanyViewPage />} />
              <Route path="/company-registration/:id/edit" element={<CompanyFormPage />} />

              {/* Company Bank Details Routes */}
              <Route path="/company-bank-details" element={<CompanyBankDetailsPage />} />
              <Route path="/company-bank-details/new" element={<CompanyBankDetailsFormPage />} />
              <Route path="/company-bank-details/:companyId" element={<CompanyBankDetailsViewPage />} />
              <Route path="/company-bank-details/:companyId/view" element={<CompanyBankDetailsViewPage />} />
              <Route path="/company-bank-details/:companyId/edit" element={<CompanyBankDetailsFormPage />} />

              {/* Purchase Requisition Routes */}
              <Route path="/purchase-requisition" element={<PurchaseRequisition />} />
              <Route path="/purchase-requisition/dashboard" element={<PurchaseRequisitionDashboardPage />} />
              <Route path="/purchase-requisition/create" element={<PurchaseRequisitionCreate />} />
              <Route path="/purchase-requisition/:id" element={<PurchaseRequisitionView />} />
              <Route path="/purchase-requisition/:id/edit" element={<PurchaseRequisitionEdit />} />

              {/* Inquiry Routes */}
              <Route path="/inquiries" element={<InquiriesPage />} />
              <Route path="/inquiries/new" element={<InquiryFormPage />} />
              <Route path="/inquiries/:id" element={<InquiryViewPage />} />
              <Route path="/inquiries/:id/edit" element={<InquiryFormPage />} />

              {/* Deal Routes */}
              <Route path="/deals" element={<DealsPage />} />
              <Route path="/deals/:id" element={<DealViewPage />} />

              {/* Quotation Routes */}
              <Route path="/quotations" element={<QuotationsPage />} />
              <Route path="/quotations/new" element={<QuotationFormPage />} />
              <Route path="/quotations/:id" element={<QuotationViewPage />} />
              <Route path="/quotations/:id/new-revision" element={<QuotationFormPage />} />

              {/* Sales Order (Order Confirmation) Routes */}
              <Route path="/sales-orders" element={<SalesOrdersPage />} />
              <Route path="/sales-orders/new" element={<SalesOrderFormPage />} />
              <Route path="/sales-orders/:id" element={<SalesOrderViewPage />} />
              <Route path="/sales-orders/:id/edit" element={<SalesOrderFormPage />} />

              {/* Proforma Invoice Routes */}
              <Route path="/proforma-invoices" element={<ProformaInvoicesPage />} />
              <Route path="/proforma-invoices/:id" element={<ProformaInvoiceFormPage mode="view" />} />
              <Route path="/proforma-invoices/:id/edit" element={<ProformaInvoiceFormPage mode="edit" />} />

              {/* Projects Routes */}
              <Route path="/projects" element={<ProjectsListPage />} />
              <Route path="/projects/new" element={<ProjectFormPage />} />
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
              <Route path="/projects/:id/edit" element={<ProjectFormPage />} />

              {/* Product Routes */}
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/prices" element={<ProductPriceListPage />} />
              <Route path="/product-prices" element={<ProductPriceListPage />} />
              <Route path="/products/new" element={<ProductFormPage />} />
              <Route path="/products/:id" element={<ProductViewPage />} />
              <Route path="/products/:id/edit" element={<ProductFormPage />} />

              {/* Reports Routes */}
              <Route path="/reports" element={<ReportsHubPage />} />
              <Route path="/reports/inquiry-register" element={<ReportViewPage />} />
              <Route path="/reports/pending-follow-up" element={<ReportViewPage />} />
              <Route path="/reports/sales-funnel" element={<ReportViewPage />} />
              <Route path="/reports/lost-business" element={<ReportViewPage />} />
              <Route path="/reports/lead-source-performance" element={<ReportViewPage />} />
              <Route path="/reports/deal-pipeline" element={<ReportViewPage />} />
              <Route path="/reports/quotation-register" element={<ReportViewPage />} />
              <Route path="/reports/price-discount" element={<ReportViewPage />} />
              <Route path="/reports/order-book" element={<ReportViewPage />} />
              <Route path="/reports/pending-delivery" element={<ReportViewPage />} />
              <Route path="/reports/product-sales" element={<ReportViewPage />} />
              <Route path="/reports/tax-summary" element={<ReportViewPage />} />
              <Route path="/reports/client-business" element={<ReportViewPage />} />
              <Route path="/reports/salesperson-scorecard" element={<ReportViewPage />} />
              <Route path="/reports/project-status" element={<ReportViewPage />} />
              <Route path="/reports/project-cost" element={<ReportViewPage />} />
              <Route path="/reports/pending-approvals" element={<ReportViewPage />} />
              <Route path="/reports/approval-history" element={<ReportViewPage />} />
              <Route path="/reports/client-directory" element={<ReportViewPage />} />
              <Route path="/reports/vendor-compliance" element={<ReportViewPage />} />
              <Route path="/reports/product-catalogue" element={<ReportViewPage />} />
              <Route path="/reports/quotation-expiry" element={<ReportViewPage />} />
              <Route path="/reports/monthly-mis" element={<ReportViewPage />} />
              <Route path="/reports/dormant-clients" element={<ReportViewPage />} />
              <Route path="/reports/sales-activity" element={<ReportViewPage />} />
              <Route path="/reports/sales-cycle" element={<ReportViewPage />} />

              {/* Configuration Routes */}
              <Route path="/configuration/series" element={<Navigate to="/configuration/series/po" replace />} />
              <Route path="/configuration/series/:docType" element={<SeriesSetupPage />} />
              <Route path="/configuration/financial-years" element={<FinancialYearsPage />} />
              <Route path="/configuration/email-templates" element={<EmailTemplatesPage />} />
              <Route path="/configuration/email-templates/new" element={<EmailTemplateFormPage />} />
              <Route path="/configuration/email-templates/:id/edit" element={<EmailTemplateFormPage />} />
              <Route path="/configuration/document-types" element={<DocumentTypesPage />} />
              <Route path="/configuration/product-categories" element={<ProductCategoriesPage />} />
              <Route path="/configuration/grades" element={<GradesPage />} />
              <Route path="/configuration/materials" element={<MaterialsPage />} />
              <Route path="/configuration/spec-parameters" element={<SpecParametersPage />} />
              <Route path="/configuration/standards" element={<StandardsPage />} />
              <Route path="/configuration/currencies" element={<CurrenciesPage />} />
              <Route path="/configuration/uom" element={<UomPage />} />
              <Route path="/configuration/regions" element={<RegionsPage />} />
              <Route path="/configuration/payment-terms" element={<PaymentTermsPage />} />
              <Route path="/configuration/delivery-terms" element={<DeliveryTermsPage />} />
              <Route path="/configuration/notification-setup" element={<NotificationSetupPage />} />
              <Route path="/configuration/tax-configs" element={<TaxConfigsPage />} />
              <Route path="/configuration/export-registrations" element={<ExportRegistrationsPage />} />
              <Route path="/configuration/process-flows" element={<ProcessFlowsPage />} />
              <Route path="/configuration/process-flows/:flowId" element={<ProcessFlowEditorPage />} />
            </Route>

            {/* Default: redirect root to login */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </UserSessionsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
