import { Modal, Badge, Button, DetailField, FormattedHtmlBlock } from '../ui';
import { isHtmlMarkup } from '../../utils/htmlUtils';
import { formatDateTime } from '../../utils/dateUtils';

export default function MailLogViewModal({ isOpen, onClose, log, showRevision = false }) {
  if (!log) return null;

  const isSuccess = log.isSuccess !== undefined ? Boolean(log.isSuccess) : log.result === 'Success';
  const resultLabel = log.result || (isSuccess ? 'Success' : 'Failed');
  const errorText = log.errorMessage || log.error || '';
  const bodyText = log.body || '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Email Log Details"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isSuccess ? 'success' : 'danger'} size="sm">
            {resultLabel}
          </Badge>
          {showRevision && log.revisionNo !== undefined && log.revisionNo !== null && (
            <Badge variant="info" size="sm">
              Rev {log.revisionNo}
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-surface rounded-xl border border-border">
          <DetailField label="From" value={log.fromAddress || '—'} />
          <DetailField label="To" value={log.to || log.toAddress || '—'} />
          <DetailField label="Cc" value={log.cc || log.ccAddress || '—'} />
          <DetailField label="Sent By" value={log.sentByName || '—'} />
          <DetailField
            label="Sent On"
            value={formatDateTime(log.sentOn || log.sentAt)}
            mono
          />
          <DetailField label="Subject" value={log.subject || '—'} />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Message Body
          </p>
          <div className="p-3.5 bg-surface rounded-xl border border-border text-sm text-heading max-h-72 overflow-y-auto">
            {!bodyText ? (
              <span className="text-text-muted italic">No message body recorded.</span>
            ) : isHtmlMarkup(bodyText) ? (
              <FormattedHtmlBlock content={bodyText} />
            ) : (
              <div className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed">
                {bodyText}
              </div>
            )}
          </div>
        </div>

        {errorText && (
          <div className="p-3 rounded-xl border border-danger/30 bg-danger/5 text-xs text-danger">
            <span className="font-semibold">Error: </span>
            {errorText}
          </div>
        )}

        <div className="flex justify-end pt-3 border-t border-border">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
