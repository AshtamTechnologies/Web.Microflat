/**
 * emailTemplateUtils.js — Shared helpers for applying Configuration email templates
 * in plain-text email modals.
 */

const HTML_ENTITY_MAP = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&middot;': '·',
};

/**
 * Converts an HTML email template body into readable plain text for a <Textarea>.
 * Preserves existing newlines if the input is already plain text.
 *
 * @param {string} html
 * @returns {string}
 */
export function htmlToPlainText(html) {
  if (!html) return '';

  let text = String(html);

  // Normalize line breaks and block boundaries before stripping tags
  text = text
    .replace(/\r\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/(p|div|h[1-6]|li|blockquote|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  // Decode common HTML entities
  text = text.replace(
    /&(nbsp|amp|lt|gt|quot|#39|apos|middot);/gi,
    (match) => HTML_ENTITY_MAP[match.toLowerCase()] ?? match
  );

  // Clean up per-line whitespace and collapse 3+ consecutive newlines to 2
  text = text
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

/**
 * Replaces {{Placeholder}} tokens using the provided values map (case-insensitive key match).
 * Unmatched placeholders are left intact.
 *
 * @param {string} text
 * @param {Record<string, string | number | null | undefined>} values
 * @returns {string}
 */
export function substituteTemplatePlaceholders(text, values = {}) {
  if (!text) return '';

  const lookup = new Map(
    Object.entries(values).map(([k, v]) => [k.toLowerCase(), v == null ? '' : String(v)])
  );

  return String(text).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    const normalized = key.toLowerCase();
    return lookup.has(normalized) ? lookup.get(normalized) : match;
  });
}

/**
 * Extracts unique {{Placeholder}} token names from one or more strings, preserving order.
 *
 * @param {...(string|null|undefined)} texts
 * @returns {string[]}
 */
export function extractTemplatePlaceholders(...texts) {
  const seen = new Set();
  const result = [];

  for (const text of texts) {
    if (!text) continue;
    const matches = String(text).matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g);
    for (const match of matches) {
      const key = match[1];
      const normalized = key.toLowerCase();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        result.push(key);
      }
    }
  }

  return result;
}

/**
 * Formats a placeholder key (e.g. "Quotation_No" or "ContactPerson") as a readable field label.
 *
 * @param {string} key
 * @returns {string}
 */
export function formatPlaceholderLabel(key) {
  return String(key || '')
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Substitutes non-empty user-provided placeholder values into raw template text.
 * Empty values leave {{Placeholder}} intact so the user can see what is still unfilled.
 *
 * @param {string} text
 * @param {Record<string, string>} customValues
 * @returns {string}
 */
export function applyCustomPlaceholderValues(text, customValues = {}) {
  if (!text) return '';

  const nonEmpty = {};
  for (const [key, val] of Object.entries(customValues)) {
    if (val != null && String(val).trim() !== '') {
      nonEmpty[key] = String(val);
    }
  }

  return substituteTemplatePlaceholders(text, nonEmpty);
}

/**
 * Converts plain text (with newlines) into simple paragraph/line-break HTML for RichTextEditor.
 *
 * @param {string} text
 * @returns {string}
 */
export function plainTextToHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`)
    .join('');
}

async function resolveEmailFromTemplateInternal(template, values, previewFn, { plainText = true } = {}) {
  let sourceSubject = template?.subject || '';
  let sourceBody = template?.body || '';
  let apiMissing = null;

  if (previewFn && template?.id) {
    try {
      const preview = await previewFn(template.id, values);
      if (preview?.subject) sourceSubject = preview.subject;
      if (preview?.body) sourceBody = preview.body;
      if (Array.isArray(preview?.missingPlaceholders)) {
        apiMissing = preview.missingPlaceholders.filter(Boolean);
      }
    } catch {
      // Fall back to local placeholder substitution below
    }
  }

  const rawSubject = substituteTemplatePlaceholders(sourceSubject, values).trim();
  const substitutedBody = substituteTemplatePlaceholders(sourceBody, values);
  const rawBody = plainText
    ? htmlToPlainText(substitutedBody)
    : /<[a-z][\s\S]*>/i.test(substitutedBody)
      ? substitutedBody
      : plainTextToHtml(substitutedBody);

  const missingPlaceholders =
    apiMissing !== null
      ? Array.from(new Set(apiMissing))
      : extractTemplatePlaceholders(rawSubject, rawBody);

  return {
    subject: rawSubject,
    body: rawBody,
    rawSubject,
    rawBody,
    missingPlaceholders,
  };
}

/**
 * Resolves a template's subject, plain-text body, and any missing placeholders
 * using previewTemplate (with local fallback).
 *
 * @param {object} template
 * @param {Record<string, string | number | null | undefined>} values
 * @param {(id: number|string, values: object) => Promise<{ subject?: string, body?: string, missingPlaceholders?: string[] }>} previewFn
 * @returns {Promise<{ subject: string, body: string, rawSubject: string, rawBody: string, missingPlaceholders: string[] }>}
 */
export async function resolvePlainTextEmailFromTemplate(template, values, previewFn) {
  return resolveEmailFromTemplateInternal(template, values, previewFn, { plainText: true });
}

/**
 * Resolves a template's subject, rich HTML body, and any missing placeholders
 * using previewTemplate (with local fallback).
 *
 * @param {object} template
 * @param {Record<string, string | number | null | undefined>} values
 * @param {(id: number|string, values: object) => Promise<{ subject?: string, body?: string, missingPlaceholders?: string[] }>} previewFn
 * @returns {Promise<{ subject: string, body: string, rawSubject: string, rawBody: string, missingPlaceholders: string[] }>}
 */
export async function resolveHtmlEmailFromTemplate(template, values, previewFn) {
  return resolveEmailFromTemplateInternal(template, values, previewFn, { plainText: false });
}
