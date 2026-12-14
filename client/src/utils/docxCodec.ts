// Zero-dependency pure-JS ZIP + OOXML DOCX reader/writer (3 templates) and ToUnicode-aware PDF stream reader.
// Runs identically in modern browsers (including file://) and Node.js.

export type DocxTemplateId = 'classic' | 'modern' | 'compact';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

async function inflateBytes(bytes: Uint8Array, format: 'deflate-raw' | 'deflate'): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser DecompressionStream API is unavailable in this environment.');
  }
  const stream = new Blob([bytes.slice()]).stream().pipeThrough(new DecompressionStream(format));
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

export async function extractTextFromDocxBytes(bytes: Uint8Array): Promise<string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid DOCX archive (missing ZIP EOCD record).');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const xmlParts: string[] = [];

  for (let idx = 0; idx < totalEntries && cdOffset + 46 <= bytes.length; idx += 1) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const fileName = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (fileName === 'word/document.xml' || /^word\/header\d*\.xml$/i.test(fileName)) {
      if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;
      const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
      const compBytes = bytes.subarray(dataStart, dataStart + compSize);

      let rawBytes: Uint8Array;
      if (method === 0) {
        rawBytes = compBytes;
      } else if (method === 8) {
        rawBytes = await inflateBytes(compBytes, 'deflate-raw');
      } else {
        continue;
      }

      const xmlText = decoder.decode(rawBytes);
      const paragraphs = xmlText
        .replace(/<\/w:p>/g, '\n')
        .replace(/<w:tab[^>]*\/>/g, ' ')
        .replace(/<w:br[^>]*\/>/g, '\n')
        .replace(/<[^>]+>/g, '');
      xmlParts.push(decodeXmlEntities(paragraphs));
    }
  }

  return xmlParts.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function parseToUnicodeCMap(streams: string[]): Map<string, string> {
  const map = new Map<string, string>();
  const hexToUtf16 = (hex: string) => {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    let out = '';
    for (let i = 0; i + 3 < clean.length; i += 4) {
      out += String.fromCharCode(Number.parseInt(clean.slice(i, i + 4), 16));
    }
    if (!out && clean.length === 2) {
      out = String.fromCharCode(Number.parseInt(clean, 16));
    }
    return out;
  };

  for (const s of streams) {
    if (!s.includes('beginbfchar') && !s.includes('beginbfrange')) continue;

    const bfCharBlocks = s.match(/beginbfchar([\s\S]*?)endbfchar/g) || [];
    for (const block of bfCharBlocks) {
      const pairs = [...block.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)];
      for (const [, src, dst] of pairs) {
        map.set(src.toUpperCase(), hexToUtf16(dst));
      }
    }

    const bfRangeBlocks = s.match(/beginbfrange([\s\S]*?)endbfrange/g) || [];
    for (const block of bfRangeBlocks) {
      const ranges = [...block.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)];
      for (const [, startHex, endHex, dstHex] of ranges) {
        const start = Number.parseInt(startHex, 16);
        const end = Number.parseInt(endHex, 16);
        let dstCode = Number.parseInt(dstHex, 16);
        const padLen = startHex.length;
        for (let code = start; code <= end && code - start < 512; code += 1) {
          const key = code.toString(16).toUpperCase().padStart(padLen, '0');
          map.set(key, String.fromCharCode(dstCode));
          dstCode += 1;
        }
      }
    }
  }
  return map;
}

function decodePdfHexString(hex: string, cmap: Map<string, string>): string {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  if (cmap.size > 0) {
    // Try 4-hex-digit (2-byte CID) then 2-hex-digit lookups
    let out4 = '';
    let hits4 = 0;
    for (let i = 0; i + 3 < clean.length; i += 4) {
      const key = clean.slice(i, i + 4);
      if (cmap.has(key)) {
        out4 += cmap.get(key);
        hits4 += 1;
      } else {
        out4 += String.fromCharCode(Number.parseInt(key, 16));
      }
    }
    if (hits4 > 0) return out4;

    let out2 = '';
    let hits2 = 0;
    for (let i = 0; i + 1 < clean.length; i += 2) {
      const key = clean.slice(i, i + 2);
      if (cmap.has(key)) {
        out2 += cmap.get(key);
        hits2 += 1;
      } else {
        out2 += String.fromCharCode(Number.parseInt(key, 16));
      }
    }
    if (hits2 > 0) return out2;
  }

  let ascii = '';
  const step = clean.length >= 4 && clean.slice(0, 2) === '00' ? 4 : 2;
  for (let i = 0; i + step - 1 < clean.length; i += step) {
    const code = Number.parseInt(clean.slice(i, i + step), 16);
    if (code >= 32 && code <= 126) ascii += String.fromCharCode(code);
  }
  return ascii;
}

export async function extractBasicTextFromPdfBytes(bytes: Uint8Array): Promise<string> {
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const decodedStreams: string[] = [];
  const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRe.exec(latin1)) !== null) {
    const headerSlice = latin1.slice(Math.max(0, match.index - 260), match.index);
    const startOffset = match.index + match[0].indexOf(match[1]);
    const rawSlice = bytes.subarray(startOffset, startOffset + match[1].length);

    if (/\/FlateDecode/i.test(headerSlice)) {
      try {
        const inflated = await inflateBytes(rawSlice, 'deflate');
        decodedStreams.push(new TextDecoder('latin1').decode(inflated));
      } catch {
        continue;
      }
    } else {
      decodedStreams.push(match[1]);
    }
  }

  const cmap = parseToUnicodeCMap(decodedStreams);
  const extractedChunks: string[] = [];

  for (const textStream of decodedStreams) {
    if (textStream.includes('beginbfchar') || textStream.includes('beginbfrange')) continue;

    // Extract literal strings (...) Tj and hex strings <...> Tj
    const tjLitMatches = textStream.match(/\((?:\\.|[^\\()])*\)\s*Tj/g) || [];
    for (const tj of tjLitMatches) {
      const inner = tj.replace(/^\(/, '').replace(/\)\s*Tj$/, '').replace(/\\([()\\])/g, '$1');
      if (inner.trim()) extractedChunks.push(inner);
    }

    const tjHexMatches = textStream.match(/<[0-9a-fA-F\s]+>\s*Tj/g) || [];
    for (const hj of tjHexMatches) {
      const inner = hj.replace(/^</, '').replace(/>\s*Tj$/, '');
      const decoded = decodePdfHexString(inner, cmap);
      if (decoded.trim()) extractedChunks.push(decoded);
    }

    // Extract array operators [(...) -15 <0041>] TJ
    const tjArrayMatches = textStream.match(/\[[^\]]*\]\s*TJ/g) || [];
    for (const arr of tjArrayMatches) {
      const tokenMatches = [...arr.matchAll(/\((?:\\.|[^\\()])*\)|<([0-9a-fA-F\s]+)>/g)];
      const joined = tokenMatches
        .map((m) => {
          if (m[1]) return decodePdfHexString(m[1], cmap);
          return m[0].slice(1, -1).replace(/\\([()\\])/g, '$1');
        })
        .join('');
      if (joined.trim()) extractedChunks.push(joined);
    }
  }

  return extractedChunks.join('\n').trim();
}

function buildStoredZip(entries: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of [...localParts, ...centralParts, eocd]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

const SECTION_HEADING_RE =
  /^(professional summary|executive summary|summary|technical skills|core competencies|skills|work experience|professional experience|experience|projects|selected projects|education|certifications|awards)$/i;

const TEMPLATE_STYLES: Record<
  DocxTemplateId,
  {
    font: string;
    accentColor: string;
    nameSize: number;
    headingSize: number;
    bodySize: number;
    marginTwips: number;
    afterTwips: number;
    borderStyle: string;
  }
> = {
  classic: {
    font: 'Georgia',
    accentColor: '1E3A8A',
    nameSize: 32,
    headingSize: 22,
    bodySize: 20,
    marginTwips: 1080,
    afterTwips: 60,
    borderStyle: 'single',
  },
  modern: {
    font: 'Calibri',
    accentColor: '0F766E',
    nameSize: 34,
    headingSize: 23,
    bodySize: 20,
    marginTwips: 960,
    afterTwips: 70,
    borderStyle: 'thick',
  },
  compact: {
    font: 'Arial',
    accentColor: '334155',
    nameSize: 28,
    headingSize: 20,
    bodySize: 19,
    marginTwips: 760,
    afterTwips: 40,
    borderStyle: 'single',
  },
};

export function buildResumeDocxBytes(
  resumeText: string,
  templateId: DocxTemplateId = 'classic',
): Uint8Array {
  const tpl = TEMPLATE_STYLES[templateId] || TEMPLATE_STYLES.classic;
  const encoder = new TextEncoder();
  const lines = String(resumeText || '').replace(/\r\n/g, '\n').split('\n');
  const rFont = `<w:rFonts w:ascii="${tpl.font}" w:hAnsi="${tpl.font}"/>`;

  const paragraphsXml = lines
    .map((rawLine, idx) => {
      const line = rawLine.trim();
      if (!line) {
        return `<w:p><w:pPr><w:spacing w:after="${Math.round(tpl.afterTwips * 0.7)}"/></w:pPr></w:p>`;
      }

      const isNameHeader = idx === 0 && !line.includes('@') && line.length <= 50;
      const isSectionHeading =
        SECTION_HEADING_RE.test(line.replace(/[:\-]+$/, '').trim()) ||
        (/^[A-Z][A-Z\s&/]{3,35}$/.test(line) && !line.includes('@'));
      const isBullet = /^[•\-*]\s+/.test(line);
      const cleanText = isBullet ? `• ${line.replace(/^[•\-*]\s+/, '')}` : line;

      if (isNameHeader) {
        return `<w:p><w:pPr><w:spacing w:after="80"/></w:pPr><w:r><w:rPr>${rFont}<w:b/><w:sz w:val="${tpl.nameSize}"/><w:color w:val="${tpl.accentColor}"/></w:rPr><w:t>${escapeXml(cleanText)}</w:t></w:r></w:p>`;
      }
      if (isSectionHeading) {
        return `<w:p><w:pPr><w:spacing w:before="160" w:after="${tpl.afterTwips}"/><w:pBdr><w:bottom w:val="${tpl.borderStyle}" w:sz="6" w:space="2" w:color="${tpl.accentColor}"/></w:pBdr></w:pPr><w:r><w:rPr>${rFont}<w:b/><w:sz w:val="${tpl.headingSize}"/><w:color w:val="${tpl.accentColor}"/></w:rPr><w:t>${escapeXml(cleanText)}</w:t></w:r></w:p>`;
      }
      if (isBullet) {
        return `<w:p><w:pPr><w:ind w:left="340" w:hanging="170"/><w:spacing w:after="${tpl.afterTwips}"/></w:pPr><w:r><w:rPr>${rFont}<w:sz w:val="${tpl.bodySize}"/></w:rPr><w:t>${escapeXml(cleanText)}</w:t></w:r></w:p>`;
      }
      return `<w:p><w:pPr><w:spacing w:after="${tpl.afterTwips}"/></w:pPr><w:r><w:rPr>${rFont}<w:sz w:val="${tpl.bodySize}"/></w:rPr><w:t>${escapeXml(cleanText)}</w:t></w:r></w:p>`;
    })
    .join('');

  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '</Types>';

  const rels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>';

  const documentXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    `<w:body>${paragraphsXml}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="${tpl.marginTwips}" w:right="${tpl.marginTwips}" w:bottom="${tpl.marginTwips}" w:left="${tpl.marginTwips}"/></w:sectPr></w:body>` +
    '</w:document>';

  return buildStoredZip([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypes) },
    { name: '_rels/.rels', data: encoder.encode(rels) },
    { name: 'word/document.xml', data: encoder.encode(documentXml) },
  ]);
}
