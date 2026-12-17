import { createRequire } from 'node:module';
import path from 'node:path';
import mammoth from 'mammoth';
import { normalizeResumeText, parseResumeText } from './textParser.mjs';

const require = createRequire(import.meta.url);
// Import internal pdf-parse entry directly to skip its package self-test lookup on import.
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

export { normalizeResumeText, parseResumeText };

function itemsToLines(items) {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 2.5) return b.y - a.y;
    return a.x - b.x;
  });

  const lines = [];
  let currentY = sorted[0].y;
  let currentLine = [];

  for (const item of sorted) {
    if (Math.abs(item.y - currentY) <= 2.5) {
      currentLine.push(item);
    } else {
      currentLine.sort((a, b) => a.x - b.x);
      lines.push(joinLineItems(currentLine));
      currentLine = [item];
      currentY = item.y;
    }
  }
  if (currentLine.length > 0) {
    currentLine.sort((a, b) => a.x - b.x);
    lines.push(joinLineItems(currentLine));
  }
  return lines.filter((l) => l.trim().length > 0);
}

function joinLineItems(lineItems) {
  let out = '';
  let prevEnd = null;
  for (const item of lineItems) {
    if (prevEnd !== null) {
      const gap = item.x - prevEnd;
      if (gap > 2.5 && !out.endsWith(' ') && !item.str.startsWith(' ')) {
        out += ' ';
      }
    }
    out += item.str;
    prevEnd = item.x + (item.w || item.str.length * 4.5);
  }
  return out.trim();
}

function detectTwoColumnSplit(items) {
  if (items.length < 16) return null;
  const xs = items.map((i) => i.x);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  if (maxX - minX < 240) return null;

  // Test candidate gutters across mid-page (35% to 62% of page span)
  let bestGutter = null;
  let bestBalance = 0;

  for (let frac = 0.35; frac <= 0.62; frac += 0.03) {
    const gutter = minX + (maxX - minX) * frac;
    let leftCount = 0;
    let rightCount = 0;
    let crossingCount = 0;

    for (const item of items) {
      const endX = item.x + (item.w || 0);
      if (endX < gutter - 8) leftCount += 1;
      else if (item.x > gutter + 8) rightCount += 1;
      else crossingCount += 1;
    }

    const minSide = Math.min(leftCount, rightCount);
    if (
      minSide >= Math.max(5, items.length * 0.22) &&
      crossingCount <= items.length * 0.08 &&
      minSide > bestBalance
    ) {
      bestBalance = minSide;
      bestGutter = gutter;
    }
  }
  return bestGutter;
}

export async function columnAwarePageRender(pageData) {
  const textContent = await pageData.getTextContent({
    normalizeWhitespace: false,
    disableCombineTextItems: false,
  });

  const items = (textContent?.items || [])
    .filter((it) => typeof it.str === 'string' && it.str.trim().length > 0 && Array.isArray(it.transform))
    .map((it) => ({
      str: it.str,
      x: it.transform[4] || 0,
      y: it.transform[5] || 0,
      w: it.width || 0,
    }));

  if (items.length === 0) return '';

  const splitX = detectTwoColumnSplit(items);
  if (splitX !== null) {
    const leftItems = items.filter((i) => i.x + (i.w || 0) * 0.5 <= splitX);
    const rightItems = items.filter((i) => i.x + (i.w || 0) * 0.5 > splitX);
    const leftLines = itemsToLines(leftItems);
    const rightLines = itemsToLines(rightItems);
    return [...leftLines, '', ...rightLines].join('\n');
  }

  return itemsToLines(items).join('\n');
}

function createCodedError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

export const ALLOWED_UPLOAD_EXTENSIONS = new Set(['.pdf', '.docx', '.txt', '.md']);
export const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/x-markdown',
  'application/octet-stream',
  '',
]);

export function validateUploadMagicBytes(buffer, originalName = '', mimeType = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createCodedError('UPLOAD_EMPTY', 'Uploaded file is empty.');
  }
  const safeName = path.basename(String(originalName || 'resume')).replace(/[^\w.\-\s()]/g, '_');
  const lowerName = safeName.toLowerCase();
  const ext = path.extname(lowerName);
  const normalizedMime = String(mimeType || '').split(';')[0].trim().toLowerCase();

  if (ext && !ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
    throw createCodedError(
      'UPLOAD_INVALID_EXTENSION',
      `Unsupported file extension "${ext}". Allowed: PDF, DOCX, TXT, or MD.`,
    );
  }
  if (!ALLOWED_UPLOAD_MIMES.has(normalizedMime)) {
    throw createCodedError(
      'UPLOAD_INVALID_MIME',
      `Unsupported MIME type "${normalizedMime}". Allowed: PDF, DOCX, TXT, or MD.`,
    );
  }

  const isPdf = lowerName.endsWith('.pdf') || normalizedMime === 'application/pdf';
  const isDocx =
    lowerName.endsWith('.docx') ||
    normalizedMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (isPdf) {
    const sig = buffer.subarray(0, 5).toString('ascii');
    if (sig !== '%PDF-') {
      throw createCodedError(
        'UPLOAD_INVALID_SIGNATURE',
        'Invalid PDF signature: file header does not match %PDF-.',
      );
    }
    return { kind: 'pdf', safeName };
  }

  if (isDocx) {
    if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b || buffer[2] !== 0x03 || buffer[3] !== 0x04) {
      throw createCodedError(
        'UPLOAD_INVALID_SIGNATURE',
        'Invalid DOCX signature: file is not a valid OOXML ZIP archive.',
      );
    }
    return { kind: 'docx', safeName };
  }

  // Plain text / markdown must not contain binary NUL bytes
  const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
  if (sample.includes(0x00)) {
    throw createCodedError(
      'UPLOAD_UNSUPPORTED_BINARY',
      'Unsupported binary file: please upload a valid PDF, DOCX, TXT, or MD resume.',
    );
  }
  return { kind: lowerName.endsWith('.md') ? 'md' : 'txt', safeName };
}

export async function extractTextFromFile(buffer, originalName = '', mimeType = '') {
  const { kind, safeName } = validateUploadMagicBytes(buffer, originalName, mimeType);

  if (kind === 'pdf') {
    // Pass a standalone Uint8Array copy so pdf.js v1.10 never reads past a pooled Node Buffer slice.
    const parsed = await pdfParse(new Uint8Array(buffer), { pagerender: columnAwarePageRender });
    return {
      format: 'pdf',
      safeName,
      rawText: normalizeResumeText(parsed?.text || ''),
      pageCount: parsed?.numpages || 1,
    };
  }

  if (kind === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return {
      format: 'docx',
      safeName,
      rawText: normalizeResumeText(result?.value || ''),
      pageCount: Math.max(1, Math.ceil((result?.value?.length || 1) / 3000)),
    };
  }

  return {
    format: kind,
    safeName,
    rawText: normalizeResumeText(buffer.toString('utf8')),
    pageCount: Math.max(1, Math.ceil(buffer.length / 3000)),
  };
}
