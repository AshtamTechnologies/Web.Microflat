import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Modal,
  Button,
  CancelButton,
  Input,
  Textarea,
  RichTextEditor,
  SearchableSelect,
  Badge,
} from '../../../components/ui';
import { useUsersContext } from '../../../context/UsersContext';
import { quotationService } from '../../../services';
import { isAssignableUser } from '../../../utils/userFilters';
import { IconCheck, IconFileText, IconInfo } from '../../../constants/icons';

/**
 * Toggle to enable RichTextEditor (HTML) for letter paragraphs once backend PDF
 * generator supports HTML instead of **markdown** bold markers.
 */
const USE_RICH_TEXT_EDITOR = true

const SALUTATION_OPTIONS = [
  { value: '', label: '-- None --' },
  { value: 'Mr.', label: 'Mr.' },
  { value: 'Ms.', label: 'Ms.' },
  { value: 'Mrs.', label: 'Mrs.' },
  { value: 'Dr.', label: 'Dr.' },
];

const EMPTY_FORM = {
  subject: '',
  salutation: '',
  attentionText: '',
  greetingText: '',
  introText: '',
  productText: '',
  notesText: '',
  closingText: '',
  signatoryUserId: '',
  signatoryName: '',
};

export default function LetterHeaderModal({
  isOpen,
  onClose,
  revisionId,
  revisionNo,
  quotationNo,
  onSaved,
}) {
  const { allUsers = [], users = [], ensureAllActiveUsersLoaded } = useUsersContext();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isEditable, setIsEditable] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!isOpen) return;
    ensureAllActiveUsersLoaded?.();
  }, [isOpen, ensureAllActiveUsersLoaded]);

  useEffect(() => {
    if (!isOpen || !revisionId) return;
    let isMounted = true;
    setIsLoading(true);
    quotationService
      .getRevisionLetterHeader(revisionId)
      .then((data) => {
        if (!isMounted || !data) return;
        const isAlreadySaved = Boolean(data.isSaved);
        setIsSaved(isAlreadySaved);
        setIsEditable(data.isEditable !== false);

        const rawProductText = data.productText || '';
        const formattedProductText = !isAlreadySaved
          ? USE_RICH_TEXT_EDITOR
            ? rawProductText.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            : rawProductText.replace(/\*\*/g, '')
          : rawProductText;

        setForm({
          subject: data.subject || '',
          salutation: data.salutation || '',
          attentionText: data.attentionText || '',
          greetingText: data.greetingText || '',
          introText: data.introText || '',
          productText: formattedProductText,
          notesText: data.notesText || '',
          closingText: data.closingText || '',
          signatoryUserId: data.signatoryUserId ? String(data.signatoryUserId) : '',
          signatoryName: data.signatoryName || '',
        });
      })
      .catch((err) => {
        if (!isMounted) return;
        toast.error(err?.detail || err?.message || 'Failed to load letter header');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, revisionId]);

  const signatoryOptions = useMemo(() => {
    const source = allUsers.length > 0 ? allUsers : users;
    const filtered = source.filter(isAssignableUser);
    return [
      { value: '', label: '-- Select Signatory --' },
      ...filtered
        .map((u) => {
          const uid = u.userId || u.id;
          const fullName = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
          const name = fullName || u.fullName || u.name || u.userName || '';
          return uid && name ? { value: String(uid), label: name } : null;
        })
        .filter(Boolean),
    ];
  }, [allUsers, users]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  async function handleSave({ openPreviewAfter = false } = {}) {
    if (!revisionId) return;
    if (!form.subject.trim()) {
      toast.error('Subject is required.');
      return;
    }

    setIsSaving(true);
    try {
      const cleanText = (val) => {
        const raw = typeof val === 'string' ? val : (val?.target?.value ?? '');
        return String(raw || '').trim() || null;
      };

      const payload = {
        subject: String(form.subject || '').trim(),
        salutation: form.salutation || null,
        attentionText: cleanText(form.attentionText),
        greetingText: cleanText(form.greetingText),
        introText: cleanText(form.introText),
        productText: cleanText(form.productText),
        notesText: cleanText(form.notesText),
        closingText: cleanText(form.closingText),
        signatoryUserId: form.signatoryUserId ? Number(form.signatoryUserId) : null,
        signatoryName: cleanText(form.signatoryName),
      };
      const saved = await quotationService.saveRevisionLetterHeader(revisionId, payload);
      setIsSaved(Boolean(saved?.isSaved ?? true));
      setIsEditable(saved?.isEditable !== false);
      onSaved?.(saved);
      toast.success('Letter header saved.');

      if (openPreviewAfter) {
        await handlePreviewPdf();
      }
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to save letter header');
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePreviewPdf() {
    if (!revisionId) return;
    setIsPreviewing(true);
    try {
      const blob = await quotationService.previewRevisionPdf(revisionId);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to preview quotation PDF');
    } finally {
      setIsPreviewing(false);
    }
  }

  const renderParagraphField = (label, field, { rows = 2, placeholder = '', hint = '' } = {}) => {
    if (USE_RICH_TEXT_EDITOR) {
      return (
        <div>
          <label className="mf-label block mb-1">{label}</label>
          <RichTextEditor
            value={form[field]}
            onChange={(val) =>
              updateField(field, typeof val === 'string' ? val : (val?.target?.value ?? ''))
            }
            placeholder={placeholder}
            minHeight={rows >= 3 ? '120px' : '90px'}
            disabled={!isEditable}
            showColorPicker={false}
          />
          {hint && <p className="text-3xs text-text-muted mt-1">{hint}</p>}
        </div>
      );
    }
    return (
      <Textarea
        label={label}
        rows={rows}
        maxLength={4000}
        disabled={!isEditable}
        placeholder={placeholder}
        value={form[field]}
        onChange={(e) => updateField(field, e.target.value)}
        hint={hint || undefined}
      />
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Quotation Letter Header · ${quotationNo || ''} (Rev ${revisionNo ?? 0})`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="max-h-[68vh] overflow-y-auto pr-1 space-y-4">
          {isLoading ? (
            <div className="py-10 text-center text-xs text-text-muted">
              Loading letter header...
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-surface/50 text-xs">
                <div className="flex items-center gap-2 text-text-muted">
                  <IconInfo size={15} className="text-primary shrink-0" />
                  {!isEditable ? (
                    <span>Read-only: only the latest Draft revision can be edited.</span>
                  ) : isSaved ? (
                    <span>Saved letter text for this revision.</span>
                  ) : (
                    <span>Suggested letter text (not yet saved for this revision).</span>
                  )}
                </div>
                <Badge variant={isSaved ? 'success' : 'warning'} size="sm">
                  {isSaved ? 'Saved' : 'Not Saved'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <SearchableSelect
                  label="Salutation"
                  options={SALUTATION_OPTIONS}
                  value={form.salutation}
                  disabled={!isEditable}
                  onChange={(e) => updateField('salutation', e.target.value)}
                />
                <div className="sm:col-span-3">
                  <Input
                    label="Kind Attention"
                    maxLength={500}
                    disabled={!isEditable}
                    placeholder="Contact name (E: email | M: mobile)"
                    value={form.attentionText}
                    onChange={(e) => updateField('attentionText', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <Input
                    label="Subject"
                    required
                    maxLength={500}
                    disabled={!isEditable}
                    placeholder="Your requirement of ..."
                    value={form.subject}
                    onChange={(e) => updateField('subject', e.target.value)}
                  />
                </div>
                <Input
                  label="Greeting"
                  maxLength={100}
                  disabled={!isEditable}
                  placeholder="Dear Sir,"
                  value={form.greetingText}
                  onChange={(e) => updateField('greetingText', e.target.value)}
                />
              </div>

              {renderParagraphField('Intro Paragraph', 'introText', { rows: 2 })}

              {renderParagraphField('Product Paragraph', 'productText', {
                rows: 2,
                hint: 'Starting with A. (capital letter + dot) prints as a hanging label.',
              })}

              {renderParagraphField('Notes', 'notesText', {
                rows: 3,
                placeholder: 'Enter one note per line (the PDF numbers them 1, 2, 3...)',
                hint: 'One note per line.',
              })}

              {renderParagraphField('Closing Paragraph', 'closingText', { rows: 2 })}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-1">
                <SearchableSelect
                  label="Signatory User"
                  options={signatoryOptions}
                  value={form.signatoryUserId}
                  disabled={!isEditable}
                  onChange={(e) => updateField('signatoryUserId', e.target.value)}
                />
                <Input
                  label="Signatory Display Name (Optional)"
                  maxLength={200}
                  disabled={!isEditable}
                  placeholder="Leave empty to use selected user's name"
                  value={form.signatoryName}
                  onChange={(e) => updateField('signatoryName', e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border">
          <CancelButton onClick={onClose} disabled={isSaving || isPreviewing}>
            Close
          </CancelButton>

          <Button
            variant="secondary"
            onClick={handlePreviewPdf}
            disabled={isLoading || isSaving || isPreviewing}
            icon={<IconFileText size={15} />}
          >
            {isPreviewing ? 'Opening Preview...' : 'Preview PDF'}
          </Button>

          {isEditable && (
            <>
              <Button
                variant="secondary"
                onClick={() => handleSave({ openPreviewAfter: false })}
                disabled={isLoading || isSaving || isPreviewing}
                icon={<IconCheck size={15} />}
              >
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
              <Button
                variant="primary"
                onClick={() => handleSave({ openPreviewAfter: true })}
                disabled={isLoading || isSaving || isPreviewing}
                icon={<IconFileText size={15} />}
              >
                {isSaving ? 'Saving...' : 'Save & Preview PDF'}
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
