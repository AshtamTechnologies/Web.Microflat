import { useState, useEffect, useCallback, useMemo } from 'react';
import { Modal, Button, CancelButton, Input, Select, Textarea, Badge } from '../../../components/ui';
import { useQuotationsContext } from '../../../context/QuotationsContext';
import { useAuthContext } from '../../../context/AuthContext';
import { useEmailTemplates } from '../../../context/EmailTemplatesContext';
import { resolvePlainTextEmailFromTemplate } from '../../../utils/emailTemplateUtils';
import { IconSend, IconAttachment } from '../../../constants/icons';

function getDefaultQuotationSubject(quotation, currentRev) {
  return `Quotation ${quotation?.quotationNo || ''} (Revision ${currentRev}) · MicroFlat ERP`;
}

function getDefaultQuotationBody(quotation, currentRev) {
  return `Dear ${quotation?.contactPerson || 'Sir/Madam'},\n\nPlease find attached our official commercial quotation ${quotation?.quotationNo || ''} (Revision ${currentRev}) for your kind consideration.\n\nLooking forward to your valued feedback.\n\nBest Regards,\nMicroFlat Sales & Estimation Team`;
}

export default function SendQuotationMailModal({ isOpen, onClose, quotation }) {
  const { sendMailLog } = useQuotationsContext();
  const { user } = useAuthContext();
  const { fetchTemplates, previewTemplate } = useEmailTemplates();

  const currentRev = quotation?.currentRevision !== undefined ? quotation.currentRevision : 0;
  const fromEmail = user?.email || 'quotes@microflat.in';

  const [to, setTo] = useState(quotation?.contactEmail || '');
  const [cc, setCc] = useState('');
  const [subject, setSubject] = useState(() => getDefaultQuotationSubject(quotation, currentRev));
  const [body, setBody] = useState(() => getDefaultQuotationBody(quotation, currentRev));
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);

  const templateValues = useMemo(() => {
    const senderName =
      `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
      user?.email ||
      'MicroFlat Sales & Estimation Team';
    const amount = quotation?.grandTotal ?? quotation?.totalAmount;

    return {
      ClientContact: quotation?.contactPerson || 'Sir/Madam',
      CompanyName: quotation?.clientName || '',
      QuotationNumber: quotation?.quotationNo || '',
      QuotationDate: quotation?.quotationDate || quotation?.latestRevisionDate || '',
      ValidUntilDate: quotation?.validUntilDate || quotation?.validityDate || '',
      CurrencySymbol: quotation?.currency || 'INR',
      TotalAmount: amount != null ? String(amount) : '',
      SenderName: senderName,
    };
  }, [quotation, user]);

  const applyTemplate = useCallback(
    async (template) => {
      if (!template) {
        setSubject(getDefaultQuotationSubject(quotation, currentRev));
        setBody(getDefaultQuotationBody(quotation, currentRev));
        return;
      }

      const resolved = await resolvePlainTextEmailFromTemplate(
        template,
        templateValues,
        previewTemplate
      );
      setSubject(resolved.subject || getDefaultQuotationSubject(quotation, currentRev));
      setBody(resolved.body || getDefaultQuotationBody(quotation, currentRev));
    },
    [quotation, currentRev, templateValues, previewTemplate]
  );

  useEffect(() => {
    if (!isOpen || !quotation) return;

    let cancelled = false;

    async function loadTemplates() {
      await Promise.resolve();
      if (cancelled) return;

      setTo(quotation.contactEmail || '');
      setCc('');
      setSubject(getDefaultQuotationSubject(quotation, currentRev));
      setBody(getDefaultQuotationBody(quotation, currentRev));
      setSelectedTemplateId('');
      setIsLoadingTemplates(true);

      try {
        const res = await fetchTemplates({
          ModuleName: 'QUOTATION',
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
  }, [isOpen, quotation, currentRev, fetchTemplates, previewTemplate, templateValues]);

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

  function handleSend() {
    if (!quotation) return;
    sendMailLog(quotation.id, {
      to,
      cc,
      subject,
      body,
      revisionNo: currentRev,
    });
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Send Quotation by Email"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="From"
            disabled
            value={fromEmail}
          />
          <Select
            label="Email Template"
            id="quotation-email-template"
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

        {/* Attachment preview banner */}
        <div className="p-3 bg-surface rounded-xl border border-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <IconAttachment size={16} className="text-primary" />
            <span className="font-semibold text-heading">
              {quotation?.quotationNo}_Rev{currentRev}.pdf
            </span>
            <span className="text-text-muted">(System-generated PDF)</span>
          </div>
          <Badge variant="info">Ready to Attach</Badge>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <CancelButton onClick={onClose}>Cancel</CancelButton>
          <Button variant="primary" onClick={handleSend} icon={<IconSend size={15} />}>
            Send Quotation Email
          </Button>
        </div>
      </div>
    </Modal>
  );
}

