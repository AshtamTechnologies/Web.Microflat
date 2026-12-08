import { useState, useEffect, useCallback, useMemo } from 'react';
import { Modal, Button, CancelButton, Input, SearchableSelect, Textarea, Badge } from '../../../components/ui';
import { useSalesOrdersContext } from '../../../context/SalesOrdersContext';
import { useAuthContext } from '../../../context/AuthContext';
import { useEmailTemplates } from '../../../context/EmailTemplatesContext';
import { resolvePlainTextEmailFromTemplate } from '../../../utils/emailTemplateUtils';
import { IconSend, IconAttachment } from '../../../constants/icons';

function getDefaultOrderSubject(order) {
  return `Order Confirmation ${order?.orderConfirmationNo || ''}${order?.clientPoNo ? ` · Against PO ${order.clientPoNo}` : ''
    } · MicroFlat ERP`;
}

function getDefaultOrderBody(order) {
  return `Dear ${order?.contactPerson || 'Sir/Madam'},\n\nThank you for your purchase order${order?.clientPoNo ? ` (${order.clientPoNo})` : ''
    }. Please find attached our formal Order Confirmation ${order?.orderConfirmationNo || ''
    }${order?.quotationNo ? ` against quotation ${order.quotationNo}` : ''}.\n\nBest Regards,\nMicroFlat Sales & Order Processing Team`;
}

export default function SendOrderMailModal({ isOpen, onClose, order, onSuccess }) {
  const { sendSalesOrderMail } = useSalesOrdersContext();
  const { user } = useAuthContext();
  const { fetchTemplates, previewTemplate } = useEmailTemplates();

  const fromEmail = user?.email || 'orders@microflat.in';

  const [to, setTo] = useState(order?.contactEmail || '');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState(() => getDefaultOrderSubject(order));
  const [body, setBody] = useState(() => getDefaultOrderBody(order));
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const templateValues = useMemo(() => {
    const senderName =
      `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
      user?.email ||
      'MicroFlat Sales & Order Processing Team';
    const amount = order?.grandTotal ?? order?.totalAmount;

    return {
      ClientContact: order?.contactPerson || 'Sir/Madam',
      CompanyName: order?.clientName || '',
      OrderNumber: order?.orderConfirmationNo || '',
      CustomerPONumber: order?.clientPoNo || '',
      DeliveryDate: order?.expectedDeliveryDate || '',
      CurrencySymbol: order?.currencyCode || order?.currency || 'INR',
      OrderAmount: amount != null ? String(amount) : '',
      QuotationNumber: order?.quotationNo || '',
      SenderName: senderName,
    };
  }, [order, user]);

  const applyTemplate = useCallback(
    async (template) => {
      if (!template) {
        setSubject(getDefaultOrderSubject(order));
        setBody(getDefaultOrderBody(order));
        return;
      }

      const resolved = await resolvePlainTextEmailFromTemplate(
        template,
        templateValues,
        previewTemplate
      );
      setSubject(resolved.subject || getDefaultOrderSubject(order));
      setBody(resolved.body || getDefaultOrderBody(order));
    },
    [order, templateValues, previewTemplate]
  );

  useEffect(() => {
    if (!isOpen || !order) return;

    let cancelled = false;

    async function loadTemplates() {
      await Promise.resolve();
      if (cancelled) return;

      setIsSubmitting(false);
      setTo(order.contactEmail || '');
      setCc('');
      setSubject(getDefaultOrderSubject(order));
      setBody(getDefaultOrderBody(order));
      setSelectedTemplateId('');
      setIsLoadingTemplates(true);

      try {
        const res = await fetchTemplates({
          ModuleName: 'ORDER_CONFIRMATION',
          Status: 'Active',
          PageNumber: 1,
          PageSize: 50,
        });
        if (cancelled) return;

        const items = res?.items || [];
        setTemplates(items);

        if (items.length > 0) {
          const first = items[0];
          setSelectedTemplateId(String(first.id));
          const resolved = await resolvePlainTextEmailFromTemplate(
            first,
            templateValues,
            previewTemplate
          );
          if (cancelled) return;
          if (resolved.subject) setSubject(resolved.subject);
          if (resolved.body) setBody(resolved.body);
        }
      } finally {
        if (!cancelled) setIsLoadingTemplates(false);
      }
    }

    loadTemplates();

    return () => {
      cancelled = true;
    };
  }, [isOpen, order, fetchTemplates, previewTemplate, templateValues]);

  async function handleTemplateChange(e) {
    const nextId = e.target.value;
    setSelectedTemplateId(nextId);
    const matched = templates.find((t) => String(t.id) === String(nextId)) || null;
    await applyTemplate(matched);
  }

  const templateOptions = useMemo(
    () => [
      { value: '', label: 'Default Message' },
      ...templates.map((t) => ({
        value: String(t.id),
        label: t.templateName || t.templateCode || `Template #${t.id}`,
      })),
    ],
    [templates]
  );

  async function handleSend() {
    if (!order || !to.trim() || isSubmitting) return;
    try {
      setIsSubmitting(true);
      const res = await sendSalesOrderMail(order.id, {
        to: to.trim(),
        cc: cc.trim(),
        subject: subject.trim(),
        body,
      });
      if (res) {
        onSuccess?.();
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Send Order Confirmation by Email"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="From" disabled value={fromEmail} />
          <SearchableSelect
            label="Email Template"
            placeholder="Default Message"
            searchPlaceholder="Search templates…"
            id="order-email-template"
            value={selectedTemplateId}
            onChange={handleTemplateChange}
            options={templateOptions}
            disabled={isLoadingTemplates}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="To (Client Recipient)"
            required
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <Input
            label="Cc (Optional)"
            type="email"
            placeholder="e.g. accounts@client.com"
            value={cc}
            onChange={(e) => setCc(e.target.value)}
          />
        </div>

        <Input
          label="Subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />

        <Textarea
          label="Email Message Body"
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />

        <div className="p-3 bg-surface rounded-xl border border-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <IconAttachment size={16} className="text-primary" />
            <span className="font-semibold text-heading">
              {order?.orderConfirmationNo}.pdf
            </span>
            <span className="text-text-muted">(System-generated Order Confirmation PDF)</span>
          </div>
          <Badge variant="info">Ready to Attach</Badge>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <CancelButton onClick={onClose} disabled={isSubmitting}>Cancel</CancelButton>
          <Button variant="primary" onClick={handleSend} disabled={isSubmitting} icon={<IconSend size={15} />}>
            {isSubmitting ? 'Sending...' : 'Send Order Confirmation Email'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

