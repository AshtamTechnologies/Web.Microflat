import { Badge, Input } from '../ui';
import { formatPlaceholderLabel } from '../../utils/emailTemplateUtils';

/**
 * Renders dynamic input fields for any missing template placeholders returned
 * by /api/email-templates/{id}/preview so users can fill them directly in the email modal.
 */
export default function TemplatePlaceholdersFields({
  missingPlaceholders = [],
  values = {},
  onChange,
}) {
  if (!missingPlaceholders || missingPlaceholders.length === 0) return null;

  const remainingCount = missingPlaceholders.filter(
    (key) => !values[key] || String(values[key]).trim() === ''
  ).length;

  return (
    <div className="p-3 bg-surface rounded-xl border border-border space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-heading">
          Missing Template Fields
        </span>
        <Badge size="sm" variant={remainingCount > 0 ? 'warning' : 'success'}>
          {remainingCount > 0 ? `${remainingCount} missing` : 'All filled'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {missingPlaceholders.map((key) => (
          <Input
            key={key}
            label={formatPlaceholderLabel(key)}
            placeholder={`{{${key}}}`}
            value={values[key] ?? ''}
            onChange={(e) => onChange(key, e.target.value)}
          />
        ))}
      </div>
    </div>
  );
}
