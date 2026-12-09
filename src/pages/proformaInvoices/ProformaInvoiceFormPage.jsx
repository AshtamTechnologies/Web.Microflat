import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  PageHeader,
  Card,
  Badge,
  Button,
  Input,
  DatePicker,
  Textarea,
  SearchableSelect,
  Checkbox,
  ConfirmModal,
  TableContainer,
  Th,
  Td,
} from '../../components/ui';
import {
  IconBack,
  IconCheck,
  IconEdit,
  IconFileText,
  IconFileCheck,
  IconDownload,
  IconAdd,
  IconTrash,
  IconInfo,
} from '../../constants/icons';
import { proformaInvoiceService } from '../../services';
import { useCountryState, DEFAULT_INDIAN_STATES } from '../../context/CountryStateContext';
import { formatCurrency } from '../../mocks/quotations';
import { formatDate } from '../../utils/dateUtils';
import { triggerPdfDownload } from '../../utils/fileHelpers';
import { stripHtmlToPlainText } from '../../utils/htmlUtils';
import RecordReceiptModal from './components/RecordReceiptModal';

const STATUS_BADGE_MAP = {
  Draft: 'neutral',
  Issued: 'info',
  Cancelled: 'danger',
};

function mapPiToForm(pi) {
  if (!pi) return null;
  return {
    proformaInvoiceDate: pi.proformaInvoiceDate ? String(pi.proformaInvoiceDate).slice(0, 10) : '',
    title: pi.title || '',
    claimPercent:
      pi.claimPercent !== null && pi.claimPercent !== undefined ? String(pi.claimPercent) : '',

    buyerName: pi.buyerName || '',
    buyerAddress: pi.buyerAddress || '',
    buyerGstNo: pi.buyerGstNo || '',
    buyerStateId: pi.buyerStateId ? String(pi.buyerStateId) : '',
    buyerContact: pi.buyerContact || '',

    consigneeName: pi.consigneeName || '',
    consigneeAddress: pi.consigneeAddress || '',
    consigneeContact: pi.consigneeContact || '',

    clientPoNo: pi.clientPoNo || '',
    clientPoDate: pi.clientPoDate ? String(pi.clientPoDate).slice(0, 10) : '',
    deliveryTerms: pi.deliveryTerms || '',
    paymentTerms: pi.paymentTerms || '',
    dispatchMode: pi.dispatchMode || '',

    vesselFlightNo: pi.vesselFlightNo || '',
    countryOfOrigin: pi.countryOfOrigin || '',
    countryOfSupply: pi.countryOfSupply || '',
    portOfLoading: pi.portOfLoading || '',
    portOfDischarge: pi.portOfDischarge || '',
    finalDestination: pi.finalDestination || '',
    priceBasis: pi.priceBasis || '',
    goodsHeading: pi.goodsHeading || '',
    claimRodtep: Boolean(pi.claimRodtep),
    dbkScheme: Boolean(pi.dbkScheme),

    companyBankDetailId: pi.companyBankDetailId ? String(pi.companyBankDetailId) : '',
    notes: pi.notes || '',

    packingCharges:
      pi.packingCharges !== null && pi.packingCharges !== undefined ? String(pi.packingCharges) : '',
    freightCharges:
      pi.freightCharges !== null && pi.freightCharges !== undefined ? String(pi.freightCharges) : '',
    freightText: pi.freightText || '',
    otherCharges:
      pi.otherCharges !== null && pi.otherCharges !== undefined ? String(pi.otherCharges) : '',
    otherChargesDescription: pi.otherChargesDescription || '',
    gstPercent:
      pi.gstPercent !== null && pi.gstPercent !== undefined ? String(pi.gstPercent) : '0',
    remarks: pi.remarks || '',

    lines: Array.isArray(pi.lines)
      ? pi.lines.map((line) => ({
          orderConfirmationLineItemId:
            line.orderConfirmationLineItemId !== undefined
              ? line.orderConfirmationLineItemId
              : null,
          description: line.description || '',
          hsnCode: line.hsnCode || '',
          quantity: line.quantity !== undefined && line.quantity !== null ? String(line.quantity) : '1',
          unit: line.unit || 'Nos',
          rate: line.rate !== undefined && line.rate !== null ? String(line.rate) : '0',
          discountPercent:
            line.discountPercent !== null && line.discountPercent !== undefined
              ? String(line.discountPercent)
              : '',
          amount: line.amount ?? 0,
        }))
      : [],
  };
}

export default function ProformaInvoiceFormPage({ mode = 'view' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { fetchStatesForCountry, getStatesForCountry } = useCountryState();

  const [pi, setPi] = useState(null);
  const [form, setForm] = useState(null);
  const [lookups, setLookups] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewingPdf, setIsPreviewingPdf] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const [pendingStatus, setPendingStatus] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isConfirmDeleteReceiptOpen, setIsConfirmDeleteReceiptOpen] = useState(false);
  const [isDeletingReceipt, setIsDeletingReceipt] = useState(false);

  const applyPiResponse = useCallback((data) => {
    setPi(data);
    setForm(mapPiToForm(data));
  }, []);

  useEffect(() => {
    fetchStatesForCountry?.('India');
  }, [fetchStatesForCountry]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    Promise.all([
      proformaInvoiceService.getProformaInvoiceById(id),
      proformaInvoiceService.getProformaInvoiceLookups().catch(() => ({})),
    ])
      .then(([piData, lookupData]) => {
        if (!isMounted) return;
        applyPiResponse(piData);
        setLookups(lookupData || {});
      })
      .catch((err) => {
        if (!isMounted) return;
        toast.error(err?.detail || err?.message || 'Failed to load Proforma Invoice');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, applyPiResponse]);

  const indianStateOptions = useMemo(() => {
    const cached = getStatesForCountry?.('India');
    const list = Array.isArray(cached) && cached.length > 0 ? cached : DEFAULT_INDIAN_STATES;
    return [
      { value: '', label: '-- Select State --' },
      ...list.map((s) => ({
        value: String(s.id || s.stateId),
        label: s.stateName || s.name,
      })),
    ];
  }, [getStatesForCountry]);

  const bankOptions = useMemo(() => {
    const banks = Array.isArray(lookups?.bankAccounts) ? lookups.bankAccounts : [];
    return [
      { value: '', label: '-- Select Bank Account --' },
      ...banks.map((b) => ({
        value: String(b.companyBankDetailId || b.id),
        label: `${b.bankName}${b.branchName ? ` · ${b.branchName}` : ''}${b.accountNumber ? ` (${b.accountNumber})` : ''}`,
      })),
    ];
  }, [lookups?.bankAccounts]);

  const dispatchModeOptions = useMemo(
    () => (lookups?.dispatchModes || []).map((m) => ({ value: m, label: m })),
    [lookups?.dispatchModes]
  );

  const priceBasisOptions = useMemo(
    () => (lookups?.priceBases || []).map((b) => ({ value: b, label: b })),
    [lookups?.priceBases]
  );

  const canEditPi = Boolean(pi?.isEditable);
  const isEditable = mode === 'edit' && canEditPi;
  const isExport = pi?.invoiceType === 'Export';
  const currency = pi?.currencyCode || 'INR';

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateLine = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.lines];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, lines: next };
    });
  };

  const handleAddLine = () => {
    setForm((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          orderConfirmationLineItemId: null,
          description: '',
          hsnCode: '',
          quantity: '1',
          unit: 'Nos',
          rate: '0',
          discountPercent: '',
          amount: 0,
        },
      ],
    }));
  };

  const handleRemoveLine = (idx) => {
    if (form.lines.length <= 1) {
      toast.error('At least 1 line item is required.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    if (!form || !pi || !isEditable) return;

    if (!form.proformaInvoiceDate) {
      toast.error('Proforma Invoice Date is required.');
      return;
    }
    if (!form.title.trim()) {
      toast.error('Title is required.');
      return;
    }
    if (!form.buyerName.trim()) {
      toast.error('Buyer Name is required.');
      return;
    }

    const hasClaim = form.claimPercent !== '' && form.claimPercent !== null;
    if (hasClaim) {
      const cp = Number(form.claimPercent);
      if (isNaN(cp) || cp < 0.01 || cp > 100) {
        toast.error('Claim % must be between 0.01 and 100, or empty for full balance.');
        return;
      }
    }

    if (!form.lines || form.lines.length === 0) {
      toast.error('At least 1 line item is required.');
      return;
    }

    for (let i = 0; i < form.lines.length; i++) {
      const l = form.lines[i];
      if (!String(l.description || '').trim()) {
        toast.error(`Line #${i + 1}: Description is required.`);
        return;
      }
      if (Number(l.quantity) <= 0 || isNaN(Number(l.quantity))) {
        toast.error(`Line #${i + 1}: Quantity must be greater than 0.`);
        return;
      }
      if (Number(l.rate) < 0 || isNaN(Number(l.rate))) {
        toast.error(`Line #${i + 1}: Rate must be 0 or greater.`);
        return;
      }
      if (l.discountPercent !== '' && l.discountPercent !== null) {
        const dp = Number(l.discountPercent);
        if (isNaN(dp) || dp < 0 || dp > 100) {
          toast.error(`Line #${i + 1}: Discount % must be between 0 and 100.`);
          return;
        }
      }
    }

    const numOrNull = (v) =>
      v !== '' && v !== null && v !== undefined && !isNaN(Number(v)) ? Number(v) : null;

    const payload = {
      proformaInvoiceDate: form.proformaInvoiceDate,
      title: form.title.trim(),
      claimPercent: hasClaim ? Number(form.claimPercent) : null,

      buyerName: form.buyerName.trim(),
      buyerAddress: form.buyerAddress.trim() || null,
      buyerGstNo: form.buyerGstNo.trim() || null,
      buyerStateId: form.buyerStateId ? Number(form.buyerStateId) : null,
      buyerContact: form.buyerContact.trim() || null,

      consigneeName: form.consigneeName.trim() || null,
      consigneeAddress: form.consigneeAddress.trim() || null,
      consigneeContact: form.consigneeContact.trim() || null,

      clientPoNo: form.clientPoNo.trim() || null,
      clientPoDate: form.clientPoDate || null,
      deliveryTerms: form.deliveryTerms.trim() || null,
      paymentTerms: form.paymentTerms.trim() || null,
      dispatchMode: form.dispatchMode.trim() || null,

      vesselFlightNo: form.vesselFlightNo.trim() || null,
      countryOfOrigin: form.countryOfOrigin.trim() || null,
      countryOfSupply: form.countryOfSupply.trim() || null,
      portOfLoading: form.portOfLoading.trim() || null,
      portOfDischarge: form.portOfDischarge.trim() || null,
      finalDestination: form.finalDestination.trim() || null,
      priceBasis: form.priceBasis.trim() || null,
      goodsHeading: form.goodsHeading.trim() || null,
      claimRodtep: Boolean(form.claimRodtep),
      dbkScheme: Boolean(form.dbkScheme),

      companyBankDetailId: form.companyBankDetailId ? Number(form.companyBankDetailId) : null,
      notes: form.notes.trim() || null,

      packingCharges: numOrNull(form.packingCharges),
      freightCharges: numOrNull(form.freightCharges),
      freightText: form.freightText.trim() || null,
      otherCharges: numOrNull(form.otherCharges),
      otherChargesDescription: form.otherChargesDescription.trim() || null,
      gstPercent: isExport ? 0 : (numOrNull(form.gstPercent) ?? 0),
      remarks: form.remarks.trim() || null,

      lines: form.lines.map((l) => ({
        orderConfirmationLineItemId:
          l.orderConfirmationLineItemId !== null && l.orderConfirmationLineItemId !== undefined
            ? Number(l.orderConfirmationLineItemId)
            : null,
        description: l.description.trim(),
        hsnCode: l.hsnCode.trim() || null,
        quantity: Number(l.quantity),
        unit: l.unit.trim() || null,
        rate: Number(l.rate),
        discountPercent:
          l.discountPercent !== '' && l.discountPercent !== null
            ? Number(l.discountPercent)
            : null,
      })),
    };

    setIsSaving(true);
    try {
      const updated = await proformaInvoiceService.updateProformaInvoice(pi.id, payload);
      applyPiResponse(updated);
      toast.success('Proforma Invoice saved.');
      navigate(`/proforma-invoices/${pi.id}`);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to save Proforma Invoice');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!pi || !pendingStatus) return;
    setIsUpdatingStatus(true);
    try {
      const updated = await proformaInvoiceService.updateProformaInvoiceStatus(pi.id, pendingStatus);
      applyPiResponse(updated);
      toast.success(`Proforma Invoice marked as ${pendingStatus}.`);
      setPendingStatus(null);
    } catch (err) {
      toast.error(err?.detail || err?.message || `Failed to mark as ${pendingStatus}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDeleteReceipt = async () => {
    if (!pi) return;
    setIsDeletingReceipt(true);
    try {
      const updated = await proformaInvoiceService.removeProformaInvoiceReceipt(pi.id);
      applyPiResponse(updated);
      toast.success('Payment receipt removed.');
      setIsConfirmDeleteReceiptOpen(false);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to remove payment receipt');
    } finally {
      setIsDeletingReceipt(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (!pi) return;
    setIsPreviewingPdf(true);
    try {
      const blob = await proformaInvoiceService.previewProformaInvoicePdf(pi.id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to preview PDF');
    } finally {
      setIsPreviewingPdf(false);
    }
  };

  const handleGeneratePdf = async () => {
    if (!pi) return;
    setIsGeneratingPdf(true);
    try {
      const updated = await proformaInvoiceService.generateProformaInvoicePdf(pi.id);
      applyPiResponse(updated);
      toast.success('Proforma Invoice PDF generated and saved.');
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to generate PDF');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!pi || !pi.hasPdf) return;
    setIsDownloadingPdf(true);
    try {
      const blob = await proformaInvoiceService.downloadProformaInvoicePdf(pi.id);
      const safeName = `${String(pi.proformaInvoiceNo || `PI-${pi.id}`).replace(/\//g, '-')}.pdf`;
      triggerPdfDownload(blob, safeName);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to download PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  if (isLoading || !pi || !form) {
    return (
      <div className="py-16 text-center text-xs text-text-muted">
        {isLoading ? 'Loading Proforma Invoice...' : 'Proforma Invoice not found.'}
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title={pi.proformaInvoiceNo || `PI #${pi.id}`}
        subtitle={
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <Badge variant={STATUS_BADGE_MAP[pi.status] || 'neutral'} size="sm">
              {pi.status}
            </Badge>
            <Badge variant={isExport ? 'info' : 'neutral'} size="sm">
              {pi.invoiceType}
            </Badge>
            {pi.orderConfirmationId && (
              <span>
                Order:{' '}
                <Link
                  to={`/sales-orders/${pi.orderConfirmationId}`}
                  className="font-mono font-semibold text-primary hover:underline"
                >
                  {pi.orderConfirmationNo || `OC #${pi.orderConfirmationId}`}
                </Link>
              </span>
            )}
            {pi.installmentNo && <span>· Installment #{pi.installmentNo}</span>}
            {pi.receivedAmount !== null && pi.receivedAmount !== undefined && (
              <Badge variant="success" size="sm">
                Paid: {formatCurrency(pi.receivedAmount, currency)}
              </Badge>
            )}
          </div>
        }
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={IconBack}
            onClick={() =>
              navigate(mode === 'edit' ? `/proforma-invoices/${pi.id}` : '/proforma-invoices')
            }
          >
            {mode === 'edit' ? 'Back to Proforma Invoice' : 'Back to Proforma Invoices'}
          </Button>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'view' && canEditPi && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/proforma-invoices/${pi.id}/edit`)}
                icon={<IconEdit size={14} />}
              >
                Edit
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              disabled={isPreviewingPdf}
              onClick={handlePreviewPdf}
              icon={<IconFileText size={14} />}
            >
              {isPreviewingPdf ? 'Opening...' : 'Preview PDF'}
            </Button>

            {pi.status !== 'Cancelled' && (
              <Button
                variant="secondary"
                size="sm"
                disabled={isGeneratingPdf}
                onClick={handleGeneratePdf}
                icon={<IconFileCheck size={14} />}
              >
                {isGeneratingPdf ? 'Generating...' : 'Generate / Save PDF'}
              </Button>
            )}

            {pi.hasPdf && (
              <Button
                variant="secondary"
                size="sm"
                disabled={isDownloadingPdf}
                onClick={handleDownloadPdf}
                icon={<IconDownload size={14} />}
              >
                {isDownloadingPdf ? 'Downloading...' : 'Download PDF'}
              </Button>
            )}

            {pi.canRecordReceipt && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsReceiptModalOpen(true)}
                  icon={<IconCheck size={14} />}
                >
                  {pi.receivedAmount != null ? 'Update Receipt' : 'Mark as Received'}
                </Button>
                {pi.receivedAmount != null && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsConfirmDeleteReceiptOpen(true)}
                  >
                    Remove Receipt
                  </Button>
                )}
              </>
            )}

            {Array.isArray(pi.nextStatuses) &&
              pi.nextStatuses.map((nextSt) => (
                <Button
                  key={nextSt}
                  variant={nextSt === 'Issued' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setPendingStatus(nextSt)}
                >
                  {nextSt === 'Issued' ? 'Issue PI' : nextSt}
                </Button>
              ))}

            {isEditable && (
              <Button
                variant="primary"
                size="sm"
                disabled={isSaving}
                onClick={handleSave}
                icon={<IconCheck size={14} />}
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            )}
          </div>
        }
      />

      {!canEditPi && (
        <div className="p-3 rounded-xl border border-border bg-surface/50 flex items-center gap-2 text-xs text-text-muted">
          <IconInfo size={15} className="text-primary shrink-0" />
          <span>
            This Proforma Invoice is <strong>{pi.status}</strong> and is read-only.
          </span>
        </div>
      )}

      {/* Header & Claim */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-heading border-b border-border pb-2">
          Header &amp; Installment
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <Input label="PI Number" disabled value={pi.proformaInvoiceNo || ''} />
          <DatePicker
            label="PI Date"
            required
            disabled={!isEditable}
            value={form.proformaInvoiceDate}
            onChange={(val) =>
              updateField(
                'proformaInvoiceDate',
                typeof val === 'string' ? val : (val?.target?.value ?? '')
              )
            }
          />
          <Input
            label="Claim % (Optional)"
            type="number"
            step="0.01"
            min="0.01"
            max="100"
            disabled={!isEditable}
            placeholder="Full remaining balance"
            value={form.claimPercent}
            onChange={(e) => updateField('claimPercent', e.target.value)}
          />
          <Input
            label="Invoice Heading / Title"
            required
            maxLength={200}
            disabled={!isEditable}
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
          />
        </div>
      </Card>

      {/* Buyer & Consignee */}
      <div className={`grid grid-cols-1 ${isExport ? 'lg:grid-cols-2' : ''} gap-4`}>
        <Card className="p-4 sm:p-5 space-y-3.5">
          <div className="text-xs font-bold uppercase tracking-wider text-heading border-b border-border pb-2">
            Buyer Details
          </div>
          <Input
            label="Buyer Name"
            required
            disabled={!isEditable}
            value={form.buyerName}
            onChange={(e) => updateField('buyerName', e.target.value)}
          />
          <Textarea
            label="Buyer Address"
            rows={2}
            disabled={!isEditable}
            value={form.buyerAddress}
            onChange={(e) => updateField('buyerAddress', e.target.value)}
          />
          {!isExport && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Buyer GST No."
                disabled={!isEditable}
                value={form.buyerGstNo}
                onChange={(e) => updateField('buyerGstNo', e.target.value)}
              />
              <SearchableSelect
                label="Buyer State"
                options={indianStateOptions}
                disabled={!isEditable}
                value={form.buyerStateId}
                onChange={(e) => updateField('buyerStateId', e.target.value)}
              />
              <Input
                label="Buyer Contact"
                disabled={!isEditable}
                value={form.buyerContact}
                onChange={(e) => updateField('buyerContact', e.target.value)}
              />
            </div>
          )}
        </Card>

        {isExport && (
          <Card className="p-4 sm:p-5 space-y-3.5">
            <div className="text-xs font-bold uppercase tracking-wider text-heading border-b border-border pb-2">
              Consignee Details (Export)
            </div>
            <Input
              label="Consignee Name"
              disabled={!isEditable}
              value={form.consigneeName}
              onChange={(e) => updateField('consigneeName', e.target.value)}
            />
            <Textarea
              label="Consignee Address"
              rows={2}
              disabled={!isEditable}
              value={form.consigneeAddress}
              onChange={(e) => updateField('consigneeAddress', e.target.value)}
            />
            <Input
              label="Consignee Contact"
              disabled={!isEditable}
              value={form.consigneeContact}
              onChange={(e) => updateField('consigneeContact', e.target.value)}
            />
          </Card>
        )}
      </div>

      {/* Terms, Dispatch & Bank */}
      <Card className="p-4 sm:p-5 space-y-3.5">
        <div className="text-xs font-bold uppercase tracking-wider text-heading border-b border-border pb-2">
          Order Reference, Terms &amp; Bank
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          <Input
            label="Client PO No."
            disabled={!isEditable}
            value={form.clientPoNo}
            onChange={(e) => updateField('clientPoNo', e.target.value)}
          />
          <DatePicker
            label="Client PO Date"
            disabled={!isEditable}
            value={form.clientPoDate}
            onChange={(val) =>
              updateField(
                'clientPoDate',
                typeof val === 'string' ? val : (val?.target?.value ?? '')
              )
            }
          />
          <SearchableSelect
            label="Dispatch Mode"
            options={dispatchModeOptions}
            allowCustom={true}
            disabled={!isEditable}
            placeholder="Select or type dispatch mode..."
            searchPlaceholder="Search or type custom mode..."
            value={form.dispatchMode}
            onChange={(e) => updateField('dispatchMode', e.target.value)}
          />
          <SearchableSelect
            label="Bank for Payment"
            options={bankOptions}
            disabled={!isEditable}
            value={form.companyBankDetailId}
            onChange={(e) => updateField('companyBankDetailId', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            label="Delivery Terms"
            disabled
            value={stripHtmlToPlainText(form.deliveryTerms)}
          />
          <Input
            label="Payment Terms"
            disabled
            value={stripHtmlToPlainText(form.paymentTerms)}
          />
        </div>

        <Textarea
          label="Notes"
          rows={2}
          disabled={!isEditable}
          value={form.notes}
          onChange={(e) => updateField('notes', e.target.value)}
        />
      </Card>

      {/* Export Section (Export only) */}
      {isExport && (
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-heading border-b border-border pb-2">
            Export Shipping &amp; Statutory Details
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <Input
              label="Vessel / Flight No."
              disabled={!isEditable}
              value={form.vesselFlightNo}
              onChange={(e) => updateField('vesselFlightNo', e.target.value)}
            />
            <Input
              label="Country of Origin"
              disabled={!isEditable}
              value={form.countryOfOrigin}
              onChange={(e) => updateField('countryOfOrigin', e.target.value)}
            />
            <Input
              label="Country of Supply"
              disabled={!isEditable}
              value={form.countryOfSupply}
              onChange={(e) => updateField('countryOfSupply', e.target.value)}
            />
            <SearchableSelect
              label="Price Basis"
              options={priceBasisOptions}
              allowCustom={true}
              disabled={!isEditable}
              placeholder="Select or type price basis..."
              searchPlaceholder="Search or type custom price basis..."
              value={form.priceBasis}
              onChange={(e) => updateField('priceBasis', e.target.value)}
            />
            <Input
              label="Port of Loading"
              disabled={!isEditable}
              value={form.portOfLoading}
              onChange={(e) => updateField('portOfLoading', e.target.value)}
            />
            <Input
              label="Port of Discharge"
              disabled={!isEditable}
              value={form.portOfDischarge}
              onChange={(e) => updateField('portOfDischarge', e.target.value)}
            />
            <Input
              label="Final Destination"
              disabled={!isEditable}
              value={form.finalDestination}
              onChange={(e) => updateField('finalDestination', e.target.value)}
            />
            <Input
              label="Goods Heading"
              disabled={!isEditable}
              value={form.goodsHeading}
              onChange={(e) => updateField('goodsHeading', e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-heading cursor-pointer">
              <Checkbox
                checked={form.claimRodtep}
                disabled={!isEditable}
                onChange={(e) => updateField('claimRodtep', e.target.checked)}
              />
              <span>Claim RoDTEP</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-heading cursor-pointer">
              <Checkbox
                checked={form.dbkScheme}
                disabled={!isEditable}
                onChange={(e) => updateField('dbkScheme', e.target.checked)}
              />
              <span>Drawback (DBK) Scheme</span>
            </label>
          </div>

          {/* Read-only Export Registrations */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3 rounded-xl border border-border bg-surface/40 text-xs">
            <div>
              <div className="text-3xs text-text-muted">IEC Code</div>
              <div className="font-mono font-semibold text-heading">{pi.iecCode || '—'}</div>
            </div>
            <div>
              <div className="text-3xs text-text-muted">LUT ARN No.</div>
              <div className="font-mono font-semibold text-heading">{pi.lutArnNo || '—'}</div>
            </div>
            <div>
              <div className="text-3xs text-text-muted">LUT Date</div>
              <div className="font-mono font-semibold text-heading">
                {pi.lutDate ? formatDate(pi.lutDate) : '—'}
              </div>
            </div>
            <div>
              <div className="text-3xs text-text-muted">REX No.</div>
              <div className="font-mono font-semibold text-heading">{pi.rexNo || '—'}</div>
            </div>
            <div>
              <div className="text-3xs text-text-muted">AD Code</div>
              <div className="font-mono font-semibold text-heading">{pi.adCode || '—'}</div>
            </div>
          </div>
        </Card>
      )}

      {/* Lines Grid */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-heading">
            Line Items
          </span>
          {isEditable && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={handleAddLine}
              icon={<IconAdd size={14} />}
            >
              Add Line
            </Button>
          )}
        </div>

        <TableContainer>
          <thead>
            <tr>
              <Th className="w-12 text-center">#</Th>
              <Th>Description</Th>
              <Th className="w-28">HSN</Th>
              <Th className="w-24 text-right">Qty</Th>
              <Th className="w-24">Unit</Th>
              <Th className="w-32 text-right">Rate ({currency})</Th>
              <Th className="w-24 text-right">Disc %</Th>
              <Th className="w-32 text-right">Amount</Th>
              {isEditable && <Th className="w-14 text-right">Del</Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {form.lines.map((line, idx) => (
              <tr key={idx}>
                <Td className="text-center font-mono text-xs text-text-muted">{idx + 1}</Td>
                <Td>
                  <Input
                    disabled={!isEditable}
                    value={line.description}
                    onChange={(e) => updateLine(idx, 'description', e.target.value)}
                  />
                </Td>
                <Td>
                  <Input
                    disabled={!isEditable}
                    value={line.hsnCode}
                    onChange={(e) => updateLine(idx, 'hsnCode', e.target.value)}
                  />
                </Td>
                <Td>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    disabled={!isEditable}
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                  />
                </Td>
                <Td>
                  <Input
                    disabled={!isEditable}
                    value={line.unit}
                    onChange={(e) => updateLine(idx, 'unit', e.target.value)}
                  />
                </Td>
                <Td>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    disabled={!isEditable}
                    value={line.rate}
                    onChange={(e) => updateLine(idx, 'rate', e.target.value)}
                  />
                </Td>
                <Td>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    disabled={!isEditable}
                    placeholder="0"
                    value={line.discountPercent}
                    onChange={(e) => updateLine(idx, 'discountPercent', e.target.value)}
                  />
                </Td>
                <Td className="text-right font-mono text-xs font-semibold text-heading">
                  {formatCurrency(line.amount || 0, currency)}
                </Td>
                {isEditable && (
                  <Td className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => handleRemoveLine(idx)}
                      title="Remove line"
                    >
                      <IconTrash size={14} className="text-danger" />
                    </Button>
                  </Td>
                )}
              </tr>
            ))}
          </tbody>
        </TableContainer>
      </Card>

      {/* Charges & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-7 p-4 sm:p-5 space-y-3.5">
          <div className="text-xs font-bold uppercase tracking-wider text-heading border-b border-border pb-2">
            Charges &amp; Tax
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Input
              label={`Packing Charges (${currency})`}
              type="number"
              step="0.01"
              min="0"
              disabled={!isEditable}
              value={form.packingCharges}
              onChange={(e) => updateField('packingCharges', e.target.value)}
            />
            <Input
              label={`Freight Charges (${currency})`}
              type="number"
              step="0.01"
              min="0"
              disabled={!isEditable}
              value={form.freightCharges}
              onChange={(e) => updateField('freightCharges', e.target.value)}
            />
            <Input
              label="Freight Text"
              placeholder="e.g. FOR / To Pay"
              disabled={!isEditable}
              value={form.freightText}
              onChange={(e) => updateField('freightText', e.target.value)}
            />
            <Input
              label={`Other Charges (${currency})`}
              type="number"
              step="0.01"
              min="0"
              disabled={!isEditable}
              value={form.otherCharges}
              onChange={(e) => updateField('otherCharges', e.target.value)}
            />
            <Input
              label="Other Charges Desc."
              disabled={!isEditable}
              value={form.otherChargesDescription}
              onChange={(e) => updateField('otherChargesDescription', e.target.value)}
            />
            {!isExport && (
              <Input
                label="GST %"
                type="number"
                step="0.01"
                min="0"
                max="100"
                disabled={!isEditable}
                value={form.gstPercent}
                onChange={(e) => updateField('gstPercent', e.target.value)}
              />
            )}
          </div>
          <Textarea
            label="Internal Remarks"
            rows={2}
            disabled={!isEditable}
            value={form.remarks}
            onChange={(e) => updateField('remarks', e.target.value)}
          />
        </Card>

        <Card className="lg:col-span-5 p-4 sm:p-5 space-y-2.5 text-xs">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <span className="font-bold uppercase tracking-wider text-heading">
              Invoice Summary
            </span>
            <Badge variant="neutral" size="sm">
              {pi.taxMode || 'NONE'}
            </Badge>
          </div>

          <div className="flex justify-between text-text-muted">
            <span>Sub Total</span>
            <span className="font-mono font-semibold text-heading">
              {formatCurrency(pi.subTotal || 0, currency)}
            </span>
          </div>
          <div className="flex justify-between text-text-muted">
            <span>Taxable Amount</span>
            <span className="font-mono font-semibold text-heading">
              {formatCurrency(pi.taxableAmount || 0, currency)}
            </span>
          </div>
          {!isExport && pi.taxMode === 'CGST_SGST' && (
            <>
              <div className="flex justify-between text-text-muted">
                <span>CGST ({(Number(pi.gstPercent || 0) / 2)}%)</span>
                <span className="font-mono text-heading">
                  {formatCurrency(pi.cgstAmount || 0, currency)}
                </span>
              </div>
              <div className="flex justify-between text-text-muted">
                <span>SGST ({(Number(pi.gstPercent || 0) / 2)}%)</span>
                <span className="font-mono text-heading">
                  {formatCurrency(pi.sgstAmount || 0, currency)}
                </span>
              </div>
            </>
          )}
          {!isExport && pi.taxMode === 'IGST' && (
            <div className="flex justify-between text-text-muted">
              <span>IGST ({pi.gstPercent || 0}%)</span>
              <span className="font-mono text-heading">
                {formatCurrency(pi.igstAmount || 0, currency)}
              </span>
            </div>
          )}
          {Number(pi.roundOff || 0) !== 0 && (
            <div className="flex justify-between text-text-muted">
              <span>Round Off</span>
              <span className="font-mono text-heading">
                {formatCurrency(pi.roundOff, currency)}
              </span>
            </div>
          )}

          <div className="border-t border-border pt-2 flex justify-between font-bold text-sm text-heading">
            <span>Total</span>
            <span className="font-mono">{formatCurrency(pi.totalAmount || 0, currency)}</span>
          </div>
          <div className="flex justify-between text-text-muted">
            <span>Already Paid</span>
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(pi.alreadyPaid || 0, currency)}
            </span>
          </div>
          <div className="flex justify-between text-text-muted">
            <span>Balance Due</span>
            <span className="font-mono font-semibold text-heading">
              {formatCurrency(pi.balanceDue || 0, currency)}
            </span>
          </div>
          <div className="border-t border-border pt-2 flex justify-between font-bold text-sm text-primary">
            <span>
              Claimed Now{pi.claimPercent != null ? ` (${pi.claimPercent}%)` : ''}
            </span>
            <span className="font-mono">{formatCurrency(pi.claimAmount || 0, currency)}</span>
          </div>

          {pi.receivedAmount != null && (
            <div className="mt-2 p-2.5 rounded-lg bg-success/10 border border-success/20 text-2xs space-y-0.5">
              <div className="font-semibold text-success">
                Received: {formatCurrency(pi.receivedAmount, currency)}
                {pi.receivedDate ? ` on ${formatDate(pi.receivedDate)}` : ''}
              </div>
              {pi.receivedRemarks && (
                <div className="text-text-muted">{pi.receivedRemarks}</div>
              )}
            </div>
          )}
        </Card>
      </div>

      <RecordReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        pi={pi}
        onSuccess={applyPiResponse}
      />

      <ConfirmModal
        isOpen={Boolean(pendingStatus)}
        onClose={() => setPendingStatus(null)}
        onConfirm={handleConfirmStatusChange}
        title={`${pendingStatus === 'Issued' ? 'Issue' : 'Cancel'} Proforma Invoice?`}
        message={
          pendingStatus === 'Issued'
            ? `Are you sure you want to issue "${pi.proformaInvoiceNo}"? After issuing, it cannot be edited.`
            : `Are you sure you want to cancel "${pi.proformaInvoiceNo}"?`
        }
        confirmText={isUpdatingStatus ? 'Updating...' : `Yes, ${pendingStatus}`}
        confirmVariant={pendingStatus === 'Cancelled' ? 'danger' : 'primary'}
      />

      <ConfirmModal
        isOpen={isConfirmDeleteReceiptOpen}
        onClose={() => setIsConfirmDeleteReceiptOpen(false)}
        onConfirm={handleDeleteReceipt}
        title="Remove Payment Receipt?"
        message={`Are you sure you want to remove the recorded payment receipt for "${pi.proformaInvoiceNo}"?`}
        confirmText={isDeletingReceipt ? 'Removing...' : 'Remove Receipt'}
        confirmVariant="danger"
      />
    </div>
  );
}
