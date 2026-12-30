// Zero-dependency pure-JS A4 PDF resume generator (%PDF-1.4 with Type1 Helvetica & Helvetica-Bold).
// Produces clean, multi-page ATS-readable binary PDF files in browsers and Node.js.

const SECTION_HEADINGS = new Set([
  'PROFESSIONAL SUMMARY',
  'EXECUTIVE SUMMARY',
  'SUMMARY',
  'PROFILE',
  'TECHNICAL SKILLS',
  'CORE COMPETENCIES',
  'SKILLS',
  'WORK EXPERIENCE',
  'PROFESSIONAL EXPERIENCE',
  'EXPERIENCE',
  'PROJECTS',
  'SELECTED PROJECTS',
  'KEY PROJECTS',
  'EDUCATION',
  'CERTIFICATIONS',
  'AWARDS',
  'HONORS',
]);

function toPdfAscii(str: string): string {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[•●▪▫◦‣⁃]/g, '*')
    .replace(/→/g, '->')
    .replace(/·/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function escapePdfString(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface PdfLineSpec {
  text: string;
  font: 'F1' | 'F2'; // F1 = Helvetica, F2 = Helvetica-Bold
  size: number;
  x: number;
  spaceBefore: number;
  spaceAfter: number;
  ruleBelow?: boolean;
}

function buildLayoutLines(resumeText: string): PdfLineSpec[] {
  const rawLines = toPdfAscii(resumeText).replace(/\r\n/g, '\n').split('\n');
  const specs: PdfLineSpec[] = [];
  let sawHeaderTitle = false;

  for (let i = 0; i < rawLines.length; i += 1) {
    const trimmed = rawLines[i].trim();
    if (!trimmed) {
      if (specs.length > 0 && specs[specs.length - 1].spaceAfter < 6) {
        specs[specs.length - 1].spaceAfter += 4;
      }
      continue;
    }

    const upper = trimmed.replace(/[:\-_]+$/, '').toUpperCase();
    const isHeading =
      SECTION_HEADINGS.has(upper) ||
      (/^[A-Z][A-Z\s&/]{3,34}$/.test(trimmed) && !trimmed.includes('@') && trimmed.split(/\s+/).length <= 5);

    if (!sawHeaderTitle && !isHeading) {
      sawHeaderTitle = true;
      for (const wrapped of wrapText(trimmed, 56)) {
        specs.push({
          text: wrapped,
          font: 'F2',
          size: 16,
          x: 48,
          spaceBefore: 0,
          spaceAfter: 5,
        });
      }
      continue;
    }

    if (isHeading) {
      specs.push({
        text: trimmed.toUpperCase(),
        font: 'F2',
        size: 11,
        x: 48,
        spaceBefore: 8,
        spaceAfter: 4,
        ruleBelow: true,
      });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const body = trimmed.replace(/^[-*]\s+/, '').trim();
      const wrapped = wrapText(body, 84);
      wrapped.forEach((part, idx) => {
        specs.push({
          text: idx === 0 ? `- ${part}` : `  ${part}`,
          font: 'F1',
          size: 10,
          x: idx === 0 ? 54 : 60,
          spaceBefore: 0,
          spaceAfter: idx === wrapped.length - 1 ? 3 : 2,
        });
      });
      continue;
    }

    const wrapped = wrapText(trimmed, 88);
    wrapped.forEach((part, idx) => {
      const isRoleLine = idx === 0 && (part.includes('|') || /\b(19|20)\d{2}\b/.test(part)) && specs.length <= 3;
      specs.push({
        text: part,
        font: isRoleLine && specs.length <= 2 ? 'F1' : trimmed.includes('|') && !trimmed.includes('@') && idx === 0 ? 'F2' : 'F1',
        size: specs.length <= 2 ? 9.5 : 10,
        x: 48,
        spaceBefore: 0,
        spaceAfter: idx === wrapped.length - 1 ? 3 : 2,
      });
    });
  }

  return specs;
}

export function buildResumePdfBytes(resumeText: string): Uint8Array {
  const specs = buildLayoutLines(resumeText);
  const pageWidth = 595;
  const pageHeight = 842;
  const topY = 792;
  const bottomY = 52;

  const pageStreams: string[] = [];
  let cmds: string[] = [];
  let y = topY;

  const flushPage = () => {
    if (cmds.length > 0) {
      pageStreams.push(cmds.join('\n'));
      cmds = [];
    }
    y = topY;
  };

  for (const item of specs) {
    const lineHeight = item.size * 1.25;
    const needed = item.spaceBefore + lineHeight + item.spaceAfter;
    if (y - needed < bottomY) {
      flushPage();
    }
    y -= item.spaceBefore + lineHeight;
    cmds.push(
      `BT /${item.font} ${item.size} Tf ${item.x.toFixed(1)} ${y.toFixed(1)} Td (${escapePdfString(item.text)}) Tj ET`,
    );
    if (item.ruleBelow) {
      const ruleY = (y - 3).toFixed(1);
      cmds.push(`0.6 w 0.15 0.39 0.92 RG 48 ${ruleY} m ${pageWidth - 48} ${ruleY} l S 0 0 0 RG`);
    }
    y -= item.spaceAfter;
  }
  flushPage();
  if (pageStreams.length === 0) {
    pageStreams.push('BT /F1 11 Tf 48 780 Td (Resume Document) Tj ET');
  }

  // Assemble PDF objects with exact byte offsets in xref table
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  const fontRegularNum = 3;
  const fontBoldNum = 4;

  // Obj 1: Catalog, Obj 2: Pages (placeholder filled after collecting page object ids)
  objects.push(''); // 1
  objects.push(''); // 2
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4

  let nextObjNum = 5;
  for (const streamBody of pageStreams) {
    const contentNum = nextObjNum++;
    const pageNum = nextObjNum++;
    pageObjNums.push(pageNum);
    objects[contentNum - 1] = `<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream`;
    objects[pageNum - 1] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      `/Resources << /Font << /F1 ${fontRegularNum} 0 R /F2 ${fontBoldNum} 0 R >> >> ` +
      `/Contents ${contentNum} 0 R >>`;
  }

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>`;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteOffset = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushStr('%PDF-1.4\n%ATS\n');

  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(byteOffset);
    pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefStart = byteOffset;
  pushStr(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= objects.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  const result = new Uint8Array(byteOffset);
  let cursor = 0;
  for (const chunk of chunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  return result;
}
