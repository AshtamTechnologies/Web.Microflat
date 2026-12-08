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
 * Resolves a template's subject and plain-text body using previewTemplate (with local fallback).
 *
 * @param {object} template
 * @param {Record<string, string | number | null | undefined>} values
 * @param {(id: number|string, values: object) => Promise<{ subject?: string, body?: string }>} previewFn
 * @returns {Promise<{ subject: string, body: string }>}
 */
export async function resolvePlainTextEmailFromTemplate(template, values, previewFn) {
  let rawSubject = template?.subject || '';
  let rawBody = template?.body || '';

  if (previewFn && template?.id) {
    try {
      const preview = await previewFn(template.id, values);
      if (preview?.subject) rawSubject = preview.subject;
      if (preview?.body) rawBody = preview.body;
    } catch {
      // Fall back to local placeholder substitution below
    }
  }

  const subject = substituteTemplatePlaceholders(rawSubject, values).trim();
  const body = htmlToPlainText(substituteTemplatePlaceholders(rawBody, values));

  return { subject, body };
}
