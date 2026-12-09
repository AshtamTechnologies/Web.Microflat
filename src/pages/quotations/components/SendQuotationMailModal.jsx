import { useState, useEffect, useCallback, useMemo } from 'react';
import { Modal, Button, CancelButton, Input, SearchableSelect, RichTextEditor, Badge } from '../../../components/ui';
import { useQuotationsContext } from '../../../context/QuotationsContext';
import { useAuthContext } from '../../../context/AuthContext';
import { useEmailTemplates } from '../../../context/EmailTemplatesContext';
import {
  resolveHtmlEmailFromTemplate,
  applyCustomPlaceholderValues,
  plainTextToHtml,
} from '../../../utils/emailTemplateUtils';
import TemplatePlaceholdersFields from '../../../components/common/TemplatePlaceholdersFields';
import toast from 'react-hot-toast';
import { IconSend, IconAttachment } from '../../../constants/icons';

function getDefaultQuotationSubject(quotation, currentRev) {
  return `Quotation ${quotation?.quotationNo || ''} (Revision ${currentRev}) · MicroFlat ERP`;
}

function getDefaultQuotationBody(quotation, currentRev) {
  return plainTextToHtml(
    `Dear ${quotation?.contactPerson || 'Sir/Madam'},\n\nPlease find attached our official commercial quotation ${quotation?.quotationNo || ''} (Revision ${currentRev}) for your kind consideration.\n\nLooking forward to your valued feedback.\n\nBest Regards,\nMicroFlat Sales & Estimation Team`
  );
}

export default function SendQuotationMailModal({ isOpen, onClose, quotation, onSuccess }) {
  const { sendMailLog, fetchRevisionDocuments } = useQuotationsContext();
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
  const [missingPlaceholders, setMissingPlaceholders] = useState([]);
  const [placeholderValues, setPlaceholderValues] = useState({});
  const [rawTemplateContent, setRawTemplateContent] = useState({ subject: '', body: '' });
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [docsFailed, setDocsFailed] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');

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
      const defaultSubject = getDefaultQuotationSubject(quotation, currentRev);
      const defaultBody = getDefaultQuotationBody(quotation, currentRev);

      if (!template) {
        setRawTemplateContent({ subject: '', body: '' });
        setMissingPlaceholders([]);
        setPlaceholderValues({});
        setSubject(defaultSubject);
        setBody(defaultBody);
        return;
      }

      const resolved = await resolveHtmlEmailFromTemplate(
        template,
        templateValues,
        previewTemplate
      );
      const nextRawSubject = resolved.rawSubject || defaultSubject;
      const nextRawBody = resolved.rawBody || defaultBody;
      setRawTemplateContent({ subject: nextRawSubject, body: nextRawBody });
      setMissingPlaceholders(resolved.missingPlaceholders || []);
      setPlaceholderValues({});
      setSubject(nextRawSubject);
      setBody(nextRawBody);
    },
    [quotation, currentRev, templateValues, previewTemplate]
  );

  function handlePlaceholderChange(key, value) {
    const nextValues = { ...placeholderValues, [key]: value };
    setPlaceholderValues(nextValues);
    setSubject(applyCustomPlaceholderValues(rawTemplateContent.subject, nextValues));
    setBody(applyCustomPlaceholderValues(rawTemplateContent.body, nextValues));
  }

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
      setMissingPlaceholders([]);
      setPlaceholderValues({});
      setRawTemplateContent({ subject: '', body: '' });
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
          const resolved = await resolveHtmlEmailFromTemplate(
            first,
            templateValues,
            previewTemplate
          );
          if (cancelled) return;
          const nextRawSubject = resolved.rawSubject || getDefaultQuotationSubject(quotation, currentRev);
          const nextRawBody = resolved.rawBody || getDefaultQuotationBody(quotation, currentRev);
          setRawTemplateContent({ subject: nextRawSubject, body: nextRawBody });
          setMissingPlaceholders(resolved.missingPlaceholders || []);
          setPlaceholderValues({});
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

  // Load revision documents for the attachment picker
  useEffect(() => {
    if (!isOpen || !quotation) return;
    let cancelled = false;

    async function loadDocuments() {
      await Promise.resolve();
      if (cancelled) return;
      setIsLoadingDocs(true);
      setDocsFailed(false);
      setSendError('');
      try {
        const docs = await fetchRevisionDocuments(quotation.id, currentRev);
        if (cancelled) return;
        setDocuments(docs);
        const pdfs = docs.filter((d) => String(d.documentTypeCode).toUpperCase() === 'QUOTATION_PDF');
        const newest = pdfs.reduce(
          (best, d) => (!best || Number(d.id) > Number(best.id) ? d : best),
          null
        );
        setSelectedDocIds(newest ? [Number(newest.id)] : []);
      } catch {
        if (!cancelled) {
          setDocuments([]);
          setSelectedDocIds([]);
          setDocsFailed(true);
        }
      } finally {
        if (!cancelled) setIsLoadingDocs(false);
      }
    }

    loadDocuments();
    return () => {
      cancelled = true;
    };
  }, [isOpen, quotation, currentRev, fetchRevisionDocuments]);

  function toggleDoc(id) {
    const n = Number(id);
    setSelectedDocIds((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]));
  }

  async function handleSend() {
    if (!quotation || isSending) return;
    setIsSending(true);
    setSendError('');
    try {
      const payload = { to, cc, subject, body, revisionNo: currentRev };
      // No documents (or list failed to load): omit the field so the server attaches/builds its default PDF.
      if (!docsFailed && documents.length > 0) payload.attachmentDocumentIds = selectedDocIds;
      await sendMailLog(quotation.id, payload);
      if (onSuccess) await onSuccess();
      onClose();
    } catch (err) {
      const msg = err?.detail || err?.message || 'Could not send the quotation email.';
      setSendError(msg);
      toast.error(msg);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Send Quotation by Email"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="From"
            disabled
            value={fromEmail}
          />
          <SearchableSelect
            label="Email Template"
            placeholder="Default Message"
            searchPlaceholder="Search templates…"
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

        <TemplatePlaceholdersFields
          missingPlaceholders={missingPlaceholders}
          values={placeholderValues}
          onChange={handlePlaceholderChange}
        />

        <Input
          label="Subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />

        <RichTextEditor
          label="Email Message Body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your email message here..."
          minHeight="min-h-[180px]"
        />

        {/* Attachments */}
        <div className="p-3 bg-surface rounded-xl border border-border space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-heading">
              <IconAttachment size={16} className="text-primary" />
              Attachments
            </div>
            <Badge variant="info">
              {docsFailed ? 'Default PDF' : `${selectedDocIds.length} selected`}
            </Badge>
          </div>
          {isLoadingDocs ? (
            <p className="text-text-muted">Loading documents…</p>
          ) : docsFailed ? (
            <p className="text-text-muted">
              Could not load documents. The latest generated quotation PDF will be attached.
            </p>
          ) : documents.length === 0 ? (
            <p className="text-text-muted">
              No documents on this revision. The quotation PDF will be built from the saved letter and attached.
            </p>
          ) : (
            <ul className="space-y-1 max-h-40 overflow-y-auto">
              {documents.map((d) => (
                <li key={d.id}>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedDocIds.includes(Number(d.id))}
                      onChange={() => toggleDoc(d.id)}
                    />
                    <span className="font-medium text-heading">{d.fileName}</span>
                    <span className="text-text-muted">
                      ({d.documentTypeName}{d.uploadedAt ? ` · ${d.uploadedAt}` : ''})
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        {sendError && (
          <p role="alert" className="text-xs text-danger">{sendError}</p>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <CancelButton onClick={onClose}>Cancel</CancelButton>
          <Button variant="primary" onClick={handleSend} disabled={isSending} icon={<IconSend size={15} />}>
            Send Quotation Email
          </Button>
        </div>
      </div>
    </Modal>
  );
}

