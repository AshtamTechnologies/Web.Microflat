/**
 * SalesOrderViewPage.jsx — Full detailed view of an Order Confirmation (Sales Order).
 *
 * Route: /sales-orders/:id
 * Aligned with Frontend-API-Guide.md §5.4g.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  IconAdd,
  IconBack,
  IconCheck,
  IconDelete,
  IconDownload,
  IconEdit,
  IconFileText,
  IconMail,
  IconRefresh,
  IconSalesOrder,
  IconSend,
  IconUpload,
  IconView,
} from '../../constants/icons';
import { proformaInvoiceService } from '../../services';
import CreateProformaInvoiceModal from '../proformaInvoices/components/CreateProformaInvoiceModal';
import {
  PageHeader,
  Card,
  Badge,
  Button,
  ScrollableTabs,
  DetailField,
  TableContainer,
  Th,
  Td,
  EmptyState,
  FormattedHtmlBlock,
  IconButton,
  TableActions,
} from '../../components/ui';
import { useSalesOrdersContext } from '../../context/SalesOrdersContext';
import { usePaymentTermsContext } from '../../context/PaymentTermsContext';
import { useDeliveryTermsContext } from '../../context/DeliveryTermsContext';
import {
  formatCurrency,
  getOrderStatusBadgeVariant,
  TAX_TREATMENTS,
} from '../../models/salesOrders/orderConfirmationModel';
import { formatDate, formatDateTime } from '../../utils/dateUtils';
import { isHtmlMarkup } from '../../utils/htmlUtils';
import { triggerPdfDownload } from '../../utils/fileHelpers';
import useColumnResize from '../../hooks/useColumnResize';
import ChangeOrderStatusModal from './components/ChangeOrderStatusModal';
import UploadOrderDocumentModal from './components/UploadOrderDocumentModal';
import SendOrderMailModal from './components/SendOrderMailModal';
import MailLogViewModal from '../../components/common/MailLogViewModal';

function formatAddressForDisplay(a) {
  if (!a) return '—';
  if (typeof a === 'string') return a || '—';
  const parts = [
    a.address1 || a.addressLine1 || a.address,
    a.address2 || a.addressLine2,
    a.city,
    a.stateName || a.state,
    a.zipCode || a.pincode,
  ].filter(Boolean);
  const typeTag = a.addressType ? `${a.addressType}: ` : '';
  const labelTag = a.addressLabel && a.addressLabel !== a.addressType ? `(${a.addressLabel}) ` : '';
  return `${typeTag}${labelTag}${parts.join(', ')}`.trim() || parts.join(', ') || '—';
}

export default function SalesOrderViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from;
  const {
    fetchSalesOrderById,
    downloadSalesOrderDocument,
    deleteSalesOrderDocument,
  } = useSalesOrdersContext();
  const { paymentTerms: masterPaymentTerms = [], ensurePaymentTermsLoaded } = usePaymentTermsContext?.() || {};
  const { deliveryTerms: masterDeliveryTerms = [], ensureDeliveryTermsLoaded } = useDeliveryTermsContext?.() || {};

  useEffect(() => {
    ensurePaymentTermsLoaded?.();
    ensureDeliveryTermsLoaded?.();
  }, [ensurePaymentTermsLoaded, ensureDeliveryTermsLoaded]);

  const [orderDetail, setOrderDetail] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [orderDetailError, setOrderDetailError] = useState('');

  useEffect(() => {
    let isMounted = true;
    if (id && fetchSalesOrderById) {
      queueMicrotask(() => {
        if (isMounted) {
          setOrderDetail(null);
          setOrderDetailError('');
          setIsLoadingDetail(true);
        }
      });
      fetchSalesOrderById(id)
        .then((res) => {
          if (!res) throw new Error('The sales order API returned no detail record.');
          if (isMounted) setOrderDetail(res);
        })
        .catch((err) => {
          if (isMounted) {
            setOrderDetailError(err?.message || 'Failed to load sales order details.');
          }
        })
        .finally(() => {
          if (isMounted) setIsLoadingDetail(false);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [id, fetchSalesOrderById]);

  const order = orderDetail;

  const reloadOrderDetail = useCallback(async () => {
    if (!id || !fetchSalesOrderById) return;
    try {
      const res = await fetchSalesOrderById(id);
      if (res) {
        setOrderDetail(res);
      }
    } catch (err) {
      console.warn('Failed to reload order detail:', err);
    }
  }, [id, fetchSalesOrderById]);

  async function handleDeleteDocument(docId) {
    if (!order?.id) return;
    await deleteSalesOrderDocument?.(order.id, docId);
    reloadOrderDetail();
  }

  const [activeTab, setActiveTab] = useState('overview');
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isMailModalOpen, setIsMailModalOpen] = useState(false);
  const [viewingMailLog, setViewingMailLog] = useState(null);
  const [isCreatePiModalOpen, setIsCreatePiModalOpen] = useState(false);
  const [proformaInvoices, setProformaInvoices] = useState([]);
  const [isLoadingPis, setIsLoadingPis] = useState(false);

  const loadOrderProformaInvoices = useCallback(async (ocId) => {
    if (!ocId) return;
    setIsLoadingPis(true);
    try {
      const data = await proformaInvoiceService.listProformaInvoices({
        orderConfirmationId: ocId,
        pageSize: 100,
      });
      setProformaInvoices(Array.isArray(data?.items) ? data.items : []);
    } catch {
      setProformaInvoices([]);
    } finally {
      setIsLoadingPis(false);
    }
  }, []);

  useEffect(() => {
    if (order?.id) {
      loadOrderProformaInvoices(order.id);
    }
  }, [order?.id, loadOrderProformaInvoices]);

  function handleDownloadDocument(doc) {
    if (doc?.downloadUrl && (doc.downloadUrl.startsWith('blob:') || doc.downloadUrl.startsWith('data:'))) {
      const link = document.createElement('a');
      link.href = doc.downloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      if (doc.fileName) link.setAttribute('download', doc.fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }
    if (doc?.file instanceof Blob) {
      const blobUrl = URL.createObjectURL(doc.file);
      const link = document.createElement('a');
      link.href = blobUrl;
      if (doc.fileName) link.download = doc.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      return;
    }
    downloadSalesOrderDocument?.(doc?.id, doc?.fileName);
  }

  const MIN_PRODUCT_COL_WIDTHS = useMemo(
    () => ({
      index: 44,
      product: 240,
      quantity: 70,
      rate: 110,
      otherCharges: 110,
      tax: 90,
      amount: 130,
    }),
    []
  );

  const INITIAL_PRODUCT_COL_WIDTHS = useMemo(
    () => ({
      index: 48,
      product: 360,
      quantity: 80,
      rate: 140,
      otherCharges: 130,
      tax: 100,
      amount: 150,
    }),
    []
  );

  const {
    colWidths: productColWidths,
    resizingCol: resizingProductCol,
    handleStartResize: handleStartProductResize,
  } = useColumnResize(INITIAL_PRODUCT_COL_WIDTHS, MIN_PRODUCT_COL_WIDTHS);

  if (!order) {
    if (isLoadingDetail) {
      return (
        <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
          <p className="text-xs text-text-muted">Loading sales order details...</p>
        </div>
      );
    }
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-heading">
          {orderDetailError ? 'Unable to Load Sales Order' : 'Sales Order Not Found'}
        </h2>
        <p className="text-xs text-text-muted">
          {orderDetailError || `The requested sales order (${id}) does not exist.`}
        </p>
        <Button variant="primary" onClick={() => navigate(fromPath || '/sales-orders')}>
          {fromPath === '/dashboard' ? 'Back to Dashboard' : 'Back to Sales Orders'}
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'proformaInvoices', label: `Proforma Invoices (${proformaInvoices.length})` },
    { id: 'documents', label: `Documents (${order.documents?.length || 0})` },
    { id: 'mail', label: `Mail Log (${order.emailLogs?.length || 0})` },
  ];

  const canUploadDocs = order.status !== 'Cancelled';
  const canChangeStatus =
    (Array.isArray(order.nextStatuses) && order.nextStatuses.length > 0) ||
    order.status === 'Draft' ||
    order.status === 'Confirmed';

  const isDirect = order.orderSource === true || order.isDirectOrder === true;
  const isQuotation = order.orderSource === false || order.isDirectOrder === false || order.quotationId != null;
  const sourceLabel = order.orderSourceName || (isDirect ? 'Direct' : isQuotation ? 'Quotation' : '');

  return (
    <div className="w-full space-y-6 pb-20">
      <PageHeader
        title={
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-heading">{order.orderConfirmationNo}</span>
            {sourceLabel && (
              <Badge variant={isDirect ? 'warning' : 'info'} size="md">
                {sourceLabel}
              </Badge>
            )}
            <Badge variant={getOrderStatusBadgeVariant(order.status)} size="md">
              {order.status}
            </Badge>
            {order.clientPoNo && (
              <Badge variant="role" size="md">
                PO: {order.clientPoNo}
              </Badge>
            )}
          </div>
        }
        subtitle={
          <div className="text-xs text-text-muted mt-0.5 flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-heading">{order.clientName}</span>
            {order.quotationNo ? (
              <>
                <span>·</span>
                <span>
                  Quotation:{' '}
                  {order.quotationId ? (
                    <Link
                      to={`/quotations/${order.quotationId}`}
                      className="font-mono text-primary hover:underline"
                    >
                      {order.quotationNo}
                    </Link>
                  ) : (
                    <span className="font-mono text-heading">{order.quotationNo}</span>
                  )}
                </span>
              </>
            ) : null}
            {order.inquiryNo && (
              <>
                <span>·</span>
                <span>
                  Inquiry: <span className="font-mono">{order.inquiryNo}</span>
                </span>
              </>
            )}
            <span>·</span>
            <span>
              Total:{' '}
              <strong className="text-primary font-mono">
                {formatCurrency(order.grandTotal, order.currency)}
              </strong>
            </span>
          </div>
        }
        icon={<IconSalesOrder className="h-6 w-6 text-primary" aria-hidden="true" />}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={IconBack}
            onClick={() => navigate(fromPath || '/sales-orders')}
          >
            {fromPath === '/dashboard'
              ? 'Back to Dashboard'
              : fromPath?.startsWith('/projects')
                ? 'Back to Project'
                : 'Back to Sales Orders'}
          </Button>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                triggerPdfDownload(
                  `${order.orderConfirmationNo || 'Order-Confirmation'}.pdf`,
                  {
                    title: 'Order Confirmation',
                    documentType: 'Sales Order Confirmation',
                    fileName: `${order.orderConfirmationNo || 'Order-Confirmation'}.pdf`,
                    quotationNo: order.quotationNo,
                    clientName: order.clientName,
                    poNumber: order.clientPoNo,
                    expectedDeliveryDate: order.expectedDeliveryDate,
                    totalAmount: `${order.currency} ${order.grandTotal}`,
                    remarks: `Status: ${order.status} | Source: ${order.orderSourceName}`,
                  }
                );
              }}
              icon={<IconDownload size={14} />}
            >
              Download PDF
            </Button>

            {order.isEditable && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/sales-orders/${order.id}/edit`)}
                icon={<IconEdit size={14} />}
              >
                Edit Draft
              </Button>
            )}

            {canChangeStatus && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsStatusModalOpen(true)}
                icon={<IconRefresh size={14} />}
              >
                Change Status
              </Button>
            )}

            {canUploadDocs && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDocModalOpen(true)}
                icon={<IconUpload size={14} />}
              >
                Upload Document
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsMailModalOpen(true)}
              icon={<IconSend size={14} />}
            >
              Send Mail
            </Button>
          </div>
        }
      />

      {order.status === 'Confirmed' && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <IconCheck size={16} className="text-emerald-600 shrink-0" />
            <span>
              Confirmed on{' '}
              <strong>
                {formatDate(order.confirmedOn || order.orderConfirmationDate)}
              </strong>
              . Ready for Customer Order project execution &amp; dispatch scheduling.
            </span>
          </div>
        </div>
      )}

      <div className="border-b border-border pb-1">
        <ScrollableTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {/* ── TAB 1: OVERVIEW ── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Order & PO Reference">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <DetailField
                  label="Order Confirmation Date"
                  mono
                  value={
                    order.orderConfirmationDate
                      ? formatDate(order.orderConfirmationDate)
                      : '—'
                  }
                />
                <DetailField
                  label="Expected Delivery"
                  mono
                  value={
                    order.expectedDeliveryDate
                      ? formatDate(order.expectedDeliveryDate)
                      : '—'
                  }
                />
                <DetailField label="Source Quotation">
                  {order.quotationNo ? (
                    order.quotationId ? (
                      <Link
                        to={`/quotations/${order.quotationId}`}
                        className="view-field-value mf-detail-value font-mono text-primary hover:underline"
                      >
                        {order.quotationNo} {order.quotationRevisionNo !== null && order.quotationRevisionNo !== undefined ? `(Rev ${order.quotationRevisionNo})` : ''}
                      </Link>
                    ) : (
                      <span className="view-field-value mf-detail-value font-mono text-heading">
                        {order.quotationNo}
                      </span>
                    )
                  ) : (
                    <span className="view-field-value mf-detail-value font-mono text-text-muted">
                      — (Direct Order)
                    </span>
                  )}
                </DetailField>
                <DetailField
                  label="Source Inquiry"
                  mono
                  value={order.inquiryNo || '—'}
                />
                <DetailField
                  label="Client PO No"
                  mono
                  value={order.clientPoNo || '—'}
                />
                <DetailField
                  label="Client PO Date"
                  mono
                  value={order.clientPoDate ? formatDate(order.clientPoDate) : '—'}
                />
              </div>
            </Card>

            <Card title="Client Details">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <DetailField label="Client Company" value={order.clientName || '—'} />
                <DetailField
                  label="Billing Currency"
                  mono
                  value={`${order.currency || '—'}${order.currencyCode && order.currencyCode !== order.currency ? ` (${order.currencyCode})` : ''}`}
                />
                <DetailField
                  label="Contact Person"
                  value={order.contactPerson || '—'}
                />
                <DetailField
                  label="Phone"
                  mono
                  isPhone={Boolean(order.contactPhone)}
                  value={order.contactPhone || '—'}
                />
                <DetailField
                  label="Email"
                  isEmail={Boolean(order.contactEmail)}
                  value={order.contactEmail || '—'}
                />
                {order.gstNo && (
                  <DetailField
                    label="GST No"
                    mono
                    value={order.gstNo}
                  />
                )}
                <DetailField
                  label="Billing / Shipping Address"
                  className="sm:col-span-2"
                  value={formatAddressForDisplay(order.clientAddress)}
                />
              </div>
            </Card>
          </div>

          <Card
            title="Ordered Line Items"
            subtitle={
              isDirect
                ? 'Product line items with quantities, rates, and applied taxes'
                : isQuotation
                  ? 'Items linked to quotation revision lines with applied taxes'
                  : ''
            }
            bodyClassName="p-0"
          >
            <div className="overflow-x-auto">
              <TableContainer>
                <colgroup>
                  <col style={{ width: `${productColWidths.index}px` }} />
                  <col style={{ width: `${productColWidths.product}px` }} />
                  <col style={{ width: `${productColWidths.quantity}px` }} />
                  <col style={{ width: `${productColWidths.rate}px` }} />
                  <col style={{ width: `${productColWidths.otherCharges}px` }} />
                  <col style={{ width: `${productColWidths.tax}px` }} />
                  <col style={{ width: `${productColWidths.amount}px` }} />
                </colgroup>
                <thead>
                  <tr>
                    <Th className="text-center">#</Th>
                    <Th
                      isResizing={resizingProductCol === 'product'}
                      resizeHandler={(e) => handleStartProductResize(e, 'product')}
                    >
                      PRODUCT / VARIANT
                    </Th>
                    <Th
                      isResizing={resizingProductCol === 'quantity'}
                      resizeHandler={(e) => handleStartProductResize(e, 'quantity')}
                      className="text-center"
                    >
                      QTY
                    </Th>
                    <Th
                      isResizing={resizingProductCol === 'rate'}
                      resizeHandler={(e) => handleStartProductResize(e, 'rate')}
                      className="text-right"
                    >
                      RATE ({order.currency})
                    </Th>
                    <Th
                      isResizing={resizingProductCol === 'otherCharges'}
                      resizeHandler={(e) => handleStartProductResize(e, 'otherCharges')}
                      className="text-right"
                    >
                      OTHER CHARGES
                    </Th>
                    <Th
                      isResizing={resizingProductCol === 'tax'}
                      resizeHandler={(e) => handleStartProductResize(e, 'tax')}
                      className="text-center"
                    >
                      TAX %
                    </Th>
                    <Th
                      isResizing={resizingProductCol === 'amount'}
                      resizeHandler={(e) => handleStartProductResize(e, 'amount')}
                      className="text-right"
                    >
                      LINE AMOUNT
                    </Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(order.lineItems || []).map((item, idx) => {
                    const discPct = Number(item.discountPercent) || 0;
                    const lineAmount = item.quantity != null && item.rate != null
                      ? Number(item.quantity) * Number(item.rate) * (1 - discPct / 100) + (Number(item.otherCharges) || 0)
                      : item.lineAmount ?? null;
                    const stdGradeText = [
                      item.standardCode || item.standards,
                      item.gradeCode || item.grade,
                    ].filter(Boolean).join(' · ');
                    const sizeText = item.isCustomSize && item.customSize
                      ? `Custom: ${item.customSize}`
                      : item.variantName;
                    return (
                      <tr key={item.id || idx} className="hover:bg-surface/40 transition-colors">
                        <Td className="text-center font-mono text-xs text-text-muted">
                          {idx + 1}
                        </Td>
                        <Td className="text-xs">
                          <div className="font-bold text-heading">{item.productName}</div>
                          <div className="font-mono text-2xs text-primary font-medium flex items-center gap-1.5 flex-wrap">
                            <span>
                              {[
                                item.itemCode,
                                sizeText,
                                item.hsnCode ? `HSN: ${item.hsnCode}` : null,
                              ].filter(Boolean).join(' · ') || '—'}
                            </span>
                            {stdGradeText && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-3xs font-medium bg-surface/80 border border-border/80 text-text-muted">
                                {stdGradeText}
                              </span>
                            )}
                          </div>
                          {item.accessoryName && item.accessoryRate !== null && item.accessoryRate !== undefined && (
                            <div className="text-3xs text-text-muted mt-0.5">
                              Accessory: <span className="font-medium text-heading">{item.accessoryName}</span> ({formatCurrency(item.accessoryRate, order.currency)}/ea)
                            </div>
                          )}
                          {(item.description || item.technicalDetails) && (
                            <div className="text-3xs text-text-muted whitespace-pre-line max-w-md mt-0.5">
                              {item.description || item.technicalDetails}
                            </div>
                          )}
                        </Td>
                        <Td className="text-center font-mono font-semibold text-xs text-heading">
                          {item.quantity ?? '—'}
                        </Td>
                        <Td className="text-right font-mono text-xs text-heading">
                          <div>{formatCurrency(item.rate, order.currency)}</div>
                          {discPct > 0 && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-3xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400">
                              -{discPct}% disc
                            </span>
                          )}
                        </Td>
                        <Td className="text-right font-mono text-xs text-text-muted">
                          {Number(item.otherCharges) > 0
                            ? formatCurrency(item.otherCharges, order.currency)
                            : '—'}
                        </Td>
                        <Td className="text-center">
                          <Badge variant="neutral" size="sm">
                            {item.taxPercent !== undefined && item.taxPercent !== null ? `${item.taxPercent}%` : '0%'}
                          </Badge>
                        </Td>
                        <Td className="text-right font-mono font-bold text-xs text-heading">
                          {formatCurrency(lineAmount, order.currency)}
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </TableContainer>
            </div>

            <div className="p-4 sm:p-5 bg-surface/40 border-t border-border flex justify-end">
              <div className="w-full sm:w-80 space-y-2 text-xs">
                <div className="flex justify-between text-text-muted">
                  <span>Subtotal</span>
                  <span className="font-mono font-semibold text-heading">
                    {formatCurrency(order.subtotal, order.currency)}
                  </span>
                </div>
                {Number(order.packingCharges) > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>Packing Charges</span>
                    <span className="font-mono font-semibold text-heading">
                      {formatCurrency(order.packingCharges, order.currency)}
                    </span>
                  </div>
                )}
                {Number(order.freightCharges) > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>
                      Freight Charges
                      {order.freightText ? ` (${order.freightText})` : ''}
                    </span>
                    <span className="font-mono font-semibold text-heading">
                      {formatCurrency(order.freightCharges, order.currency)}
                    </span>
                  </div>
                )}
                {Number(order.otherCharges) > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>
                      Other Charges
                      {order.otherChargesDescription
                        ? ` (${order.otherChargesDescription})`
                        : ''}
                    </span>
                    <span className="font-mono font-semibold text-heading">
                      {formatCurrency(order.otherCharges, order.currency)}
                    </span>
                  </div>
                )}
                {(() => {
                  const lineTaxAmount = Number(
                    order.lineTaxAmount ??
                      (order.lineItems || []).reduce((acc, it) => acc + (Number(it.taxAmount) || 0), 0)
                  );
                  return (
                    <>
                      {lineTaxAmount > 0 && (
                        <div className="flex justify-between text-text-muted text-2xs py-1 px-2.5 bg-surface/50 rounded border border-border/50">
                          <span>Product Line Taxes:</span>
                          <span className="font-mono font-medium text-heading">
                            {formatCurrency(lineTaxAmount, order.currency)}
                          </span>
                        </div>
                      )}
                      {Array.isArray(order.taxes) && order.taxes.length > 0 ? (
                        <div className="space-y-1.5 py-1.5 px-2.5 bg-surface/60 rounded-lg border border-border/60">
                          {order.taxes.map((t, idx) => (
                            <div key={t.id || idx} className="flex justify-between items-center text-text-muted text-2xs">
                              <span>{t.taxName}{t.taxPercent !== undefined && t.taxPercent !== null ? ` (${t.taxPercent}%)` : ''}:</span>
                              <span className="font-mono font-medium text-heading">
                                {formatCurrency(t.taxAmount, order.currency)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : order.taxTreatment === 'INTRA_STATE' ? (
                        <>
                          <div className="flex justify-between text-text-muted">
                            <span>CGST</span>
                            <span className="font-mono">
                              {formatCurrency(order.cgst, order.currency)}
                            </span>
                          </div>
                          <div className="flex justify-between text-text-muted">
                            <span>SGST</span>
                            <span className="font-mono">
                              {formatCurrency(order.sgst, order.currency)}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex justify-between text-text-muted">
                          <span>
                            {order.taxTreatment === 'INTER_STATE' || order.totalTax > 0 ? 'IGST' : 'Tax (0%)'}
                          </span>
                          <span className="font-mono">
                            {formatCurrency(order.totalTax, order.currency)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-text-muted pt-1">
                        <span>Total Tax:</span>
                        <span className="font-mono font-semibold text-heading">
                          {formatCurrency(order.totalTax, order.currency)}
                        </span>
                      </div>
                    </>
                  );
                })()}
                <div className="pt-2 border-t border-border flex justify-between items-center text-sm font-bold text-heading">
                  <span>Grand Total</span>
                  <span className="font-mono text-primary">
                    {formatCurrency(order.grandTotal, order.currency)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <Card title="Commercial & Delivery Terms">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(() => {
                const resolvedPaymentTerms =
                  (order.paymentTerms && (Array.isArray(order.paymentTerms) ? order.paymentTerms.length > 0 : Boolean(order.paymentTerms))
                    ? order.paymentTerms
                    : null) ||
                  (Array.isArray(order.paymentTermIds) && order.paymentTermIds.length > 0
                    ? order.paymentTermIds
                        .map((tid) => {
                          const found = masterPaymentTerms.find(
                            (t) => String(t.id ?? t.paymentTermId) === String(tid)
                          );
                          if (!found) return null;
                          const code = found.termCode?.trim();
                          const name = found.termName?.trim();
                          return code && name ? `${code} — ${name}` : (name || code || null);
                        })
                        .filter(Boolean)
                    : null);

                return (
                  <DetailField label="Payment Terms">
                    {resolvedPaymentTerms && (Array.isArray(resolvedPaymentTerms) ? resolvedPaymentTerms.length > 0 : Boolean(resolvedPaymentTerms)) ? (
                      isHtmlMarkup(resolvedPaymentTerms) ? (
                        <FormattedHtmlBlock content={resolvedPaymentTerms} className="mt-1" />
                      ) : (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(Array.isArray(resolvedPaymentTerms)
                            ? resolvedPaymentTerms
                            : typeof resolvedPaymentTerms === 'string'
                              ? (resolvedPaymentTerms.includes(',') ? resolvedPaymentTerms.split(',').map((t) => t.trim()).filter(Boolean) : [resolvedPaymentTerms.trim()])
                              : [resolvedPaymentTerms]
                          ).filter((t) => t && !isHtmlMarkup(t)).map((t, idx) => (
                            <Badge key={idx} variant="neutral" size="xs">
                              {t && typeof t === 'object' ? (t.termCode || t.termName || t.name || JSON.stringify(t)) : String(t || '—')}
                            </Badge>
                          ))}
                        </div>
                      )
                    ) : (
                      <span>—</span>
                    )}
                  </DetailField>
                );
              })()}

              {(() => {
                const resolvedDeliveryTerms =
                  (order.deliveryTerms && (Array.isArray(order.deliveryTerms) ? order.deliveryTerms.length > 0 : Boolean(order.deliveryTerms))
                    ? order.deliveryTerms
                    : null) ||
                  (Array.isArray(order.deliveryTermIds) && order.deliveryTermIds.length > 0
                    ? order.deliveryTermIds
                        .map((tid) => {
                          const found = masterDeliveryTerms.find(
                            (t) => String(t.id ?? t.deliveryTermId) === String(tid)
                          );
                          if (!found) return null;
                          const code = found.termCode?.trim();
                          const name = found.termName?.trim();
                          return code && name ? `${code} — ${name}` : (name || code || null);
                        })
                        .filter(Boolean)
                    : null);

                return (
                  <DetailField label="Delivery Terms">
                    {resolvedDeliveryTerms && (Array.isArray(resolvedDeliveryTerms) ? resolvedDeliveryTerms.length > 0 : Boolean(resolvedDeliveryTerms)) ? (
                      isHtmlMarkup(resolvedDeliveryTerms) ? (
                        <FormattedHtmlBlock content={resolvedDeliveryTerms} className="mt-1" />
                      ) : (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(Array.isArray(resolvedDeliveryTerms)
                            ? resolvedDeliveryTerms
                            : typeof resolvedDeliveryTerms === 'string'
                              ? (resolvedDeliveryTerms.includes(',') ? resolvedDeliveryTerms.split(',').map((t) => t.trim()).filter(Boolean) : [resolvedDeliveryTerms.trim()])
                              : [resolvedDeliveryTerms]
                          ).filter((t) => t && !isHtmlMarkup(t)).map((t, idx) => (
                            <Badge key={idx} variant="neutral" size="xs">
                              {t && typeof t === 'object' ? (t.termCode || t.termName || t.name || JSON.stringify(t)) : String(t || '—')}
                            </Badge>
                          ))}
                        </div>
                      )
                    ) : (
                      <span>—</span>
                    )}
                  </DetailField>
                );
              })()}

              <DetailField label="Dispatch Mode" value={order.dispatchMode || '—'} />
              <DetailField label="Currency" value={order.currency || '—'} />
              <DetailField
                label="Tax Treatment"
                value={
                  TAX_TREATMENTS.find((t) => t.value === order.taxTreatment)?.label ||
                  order.taxTreatment ||
                  '—'
                }
              />
            </div>
          </Card>

          {(order.termsAndConditions || order.remarks) && (
            <Card title="Terms & Remarks">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <DetailField label="Terms & Conditions">
                  {order.termsAndConditions ? (
                    <p className="text-xs text-heading whitespace-pre-line bg-surface/40 p-3 rounded-lg border border-border/60 font-mono mt-1">
                      {order.termsAndConditions}
                    </p>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </DetailField>

                <DetailField label="Remarks">
                  {order.remarks ? (
                    <p className="text-xs text-heading whitespace-pre-line bg-surface/40 p-3 rounded-lg border border-border/60 mt-1">
                      {order.remarks}
                    </p>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </DetailField>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── TAB: PROFORMA INVOICES ── */}
      {activeTab === 'proformaInvoices' && (
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-heading">Proforma Invoices</h3>
              <p className="text-xs text-text-muted">
                Installment or balance payment requests for this Order Confirmation.
              </p>
            </div>
            {order.status === 'Confirmed' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreatePiModalOpen(true)}
                icon={<IconAdd size={15} />}
              >
                Create PI
              </Button>
            )}
          </div>

          {isLoadingPis ? (
            <div className="py-8 text-center text-xs text-text-muted">
              Loading Proforma Invoices...
            </div>
          ) : proformaInvoices.length === 0 ? (
            <EmptyState
              title="No Proforma Invoices yet"
              description={
                order.status === 'Confirmed'
                  ? 'Click Create PI above to raise a pre-dispatch payment request.'
                  : 'Order Confirmation must be Confirmed before creating a Proforma Invoice.'
              }
            />
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>PI No.</Th>
                  <Th>Date</Th>
                  <Th>Type</Th>
                  <Th className="text-right">Total</Th>
                  <Th className="text-right">Claimed</Th>
                  <Th className="text-right">Received</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {proformaInvoices.map((piRow) => (
                  <tr key={piRow.id} className="hover:bg-surface/40 transition-colors text-xs">
                    <Td className="font-mono font-bold text-primary">
                      <Link to={`/proforma-invoices/${piRow.id}`} className="hover:underline">
                        {piRow.proformaInvoiceNo}
                      </Link>
                    </Td>
                    <Td className="font-mono text-text-muted">
                      {piRow.proformaInvoiceDate ? formatDate(piRow.proformaInvoiceDate) : '—'}
                    </Td>
                    <Td>
                      <Badge variant={piRow.invoiceType === 'Export' ? 'info' : 'neutral'} size="sm">
                        {piRow.invoiceType}
                      </Badge>
                    </Td>
                    <Td className="text-right font-mono">
                      {formatCurrency(piRow.totalAmount || 0, piRow.currencyCode || 'INR')}
                    </Td>
                    <Td className="text-right font-mono font-semibold">
                      {formatCurrency(piRow.claimAmount || 0, piRow.currencyCode || 'INR')}
                      {piRow.claimPercent != null ? ` (${piRow.claimPercent}%)` : ''}
                    </Td>
                    <Td className="text-right font-mono">
                      {piRow.receivedAmount != null ? (
                        <Badge variant="success" size="sm">
                          {formatCurrency(piRow.receivedAmount, piRow.currencyCode || 'INR')}
                        </Badge>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td>
                      <Badge
                        variant={
                          piRow.status === 'Issued'
                            ? 'info'
                            : piRow.status === 'Cancelled'
                              ? 'danger'
                              : 'neutral'
                        }
                        size="sm"
                      >
                        {piRow.status}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      <TableActions
                        onView={() => navigate(`/proforma-invoices/${piRow.id}`)}
                        viewTooltip="View Proforma Invoice"
                        onEdit={
                          (piRow.status || '').toLowerCase() === 'draft'
                            ? () => navigate(`/proforma-invoices/${piRow.id}/edit`)
                            : undefined
                        }
                        editTooltip="Edit Draft Proforma Invoice"
                        className="justify-end"
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          )}
        </Card>
      )}

      {/* ── TAB 2: DOCUMENTS ── */}
      {activeTab === 'documents' && (
        <Card
          title="Order Confirmation Documents"
          subtitle="Client PO PDFs, signed order confirmations, and technical attachments"
          actions={
            canUploadDocs && (
              <Button
                variant="primary"
                size="sm"
                icon={<IconUpload size={14} />}
                onClick={() => setIsDocModalOpen(true)}
              >
                Upload Document
              </Button>
            )
          }
          bodyClassName="p-0"
        >
          {(order.documents || []).length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={IconFileText}
                title="No documents uploaded"
                description="Upload the client PO PDF or signed order confirmation copy."
                action={
                  canUploadDocs && (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<IconUpload size={14} />}
                      onClick={() => setIsDocModalOpen(true)}
                    >
                      Upload Document
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>FILE NAME</Th>
                  <Th>DOCUMENT TYPE</Th>
                  <Th>UPLOADED ON</Th>
                  <Th>SIZE</Th>
                  <Th>REMARKS</Th>
                  <Th className="text-right">ACTIONS</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-surface/40 transition-colors text-xs">
                    <Td className="font-semibold text-heading">{doc.fileName}</Td>
                    <Td>
                      <Badge variant="info" size="sm">
                        {doc.documentType}
                      </Badge>
                    </Td>
                    <Td className="font-mono text-text-muted">
                      {doc.uploadedAt ? formatDate(doc.uploadedAt) : '—'}
                    </Td>
                    <Td className="font-mono text-text-muted">{doc.fileSize || '—'}</Td>
                    <Td className="text-text-muted">{doc.remarks || '—'}</Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDownloadDocument(doc)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-primary hover:bg-surface transition-colors cursor-pointer"
                          title="Download document"
                        >
                          <IconDownload size={14} />
                        </button>
                        {canUploadDocs && (
                          <button
                            type="button"
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                            title="Delete document"
                          >
                            <IconDelete size={14} />
                          </button>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          )}
        </Card>
      )}

      {/* ── TAB 3: MAIL LOG ── */}
      {activeTab === 'mail' && (
        <Card
          title="Email Dispatch Log"
          subtitle="History of order confirmation emails sent to client contacts"
          actions={
            <Button
              variant="primary"
              size="sm"
              icon={<IconSend size={14} />}
              onClick={() => setIsMailModalOpen(true)}
            >
              Send Mail
            </Button>
          }
          bodyClassName="p-0"
        >
          {(order.emailLogs || []).length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={IconMail}
                title="No emails sent yet"
                description="Send the formal order confirmation PDF directly to the client contact."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<IconSend size={14} />}
                    onClick={() => setIsMailModalOpen(true)}
                  >
                    Send Order Confirmation Email
                  </Button>
                }
              />
            </div>
          ) : (
            <TableContainer>
              <thead>
                <tr>
                  <Th>SENT AT</Th>
                  <Th>TO</Th>
                  <Th>CC</Th>
                  <Th>SUBJECT</Th>
                  <Th>STATUS</Th>
                  <Th className="text-center">ACTIONS</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.emailLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface/40 transition-colors text-xs">
                    <Td className="text-text-muted whitespace-nowrap">
                      {formatDateTime(log.sentOn || log.sentAt)}
                    </Td>
                    <Td className="font-medium text-heading">{log.to}</Td>
                    <Td className="text-text-muted">{log.cc || '—'}</Td>
                    <Td className="text-heading">{log.subject}</Td>
                    <Td>
                      <Badge
                        variant={log.result === 'Success' ? 'success' : 'danger'}
                        size="sm"
                      >
                        {log.result}
                      </Badge>
                    </Td>
                    <Td className="text-center">
                      <IconButton
                        size="sm"
                        variant="ghost"
                        title="View Email"
                        aria-label="View Email"
                        icon={<IconView size={14} />}
                        onClick={() => setViewingMailLog(log)}
                      />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableContainer>
          )}
        </Card>
      )}

      <ChangeOrderStatusModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        order={order}
        onSuccess={reloadOrderDetail}
      />

      <CreateProformaInvoiceModal
        isOpen={isCreatePiModalOpen}
        onClose={() => setIsCreatePiModalOpen(false)}
        orderConfirmationId={order.id}
        orderConfirmationNo={order.orderConfirmationNo}
        orderDate={order.orderConfirmationDate ? String(order.orderConfirmationDate).slice(0, 10) : ''}
        onCreated={(created) => {
          if (created?.id) {
            navigate(`/proforma-invoices/${created.id}/edit`);
          } else {
            loadOrderProformaInvoices(order.id);
          }
        }}
      />

      <UploadOrderDocumentModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        order={order}
        onSuccess={reloadOrderDetail}
      />

      <SendOrderMailModal
        isOpen={isMailModalOpen}
        onClose={() => setIsMailModalOpen(false)}
        order={order}
        onSuccess={reloadOrderDetail}
      />

      <MailLogViewModal
        isOpen={Boolean(viewingMailLog)}
        onClose={() => setViewingMailLog(null)}
        log={viewingMailLog}
      />
    </div>
  );
}

