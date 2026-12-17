const SECTION_PATTERNS = [
  { key: 'summary', regex: /^(professional\s+summary|executive\s+summary|summary|profile|objective|about\s+me|career\s+summary)$/i },
  { key: 'skills', regex: /^(technical\s+skills|core\s+competencies|skills|skills\s*&\s*tools|technologies|tech\s+stack|competencies)$/i },
  { key: 'experience', regex: /^(work\s+experience|professional\s+experience|experience|employment\s+history|career\s+history|relevant\s+experience)$/i },
  { key: 'projects', regex: /^(projects|selected\s+projects|key\s+projects|personal\s+projects|academic\s+projects)$/i },
  { key: 'education', regex: /^(education|academic\s+background|qualifications|degrees)$/i },
  { key: 'certifications', regex: /^(certifications|licenses\s*&\s*certifications|certificates|credentials|training)$/i },
  { key: 'awards', regex: /^(awards|honors|publications|achievements|leadership)$/i },
];

const BULLET_PREFIX_RE = /^(?:[•●▪▫◦‣⁃*]|[-–—]\s+|\d+[.)]\s+)/;
const DATE_RANGE_RE = /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19\d{2}|20\d{2})\s*(?:[-–—to]+)\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(present|current|now|19\d{2}|20\d{2})/gi;

export function normalizeResumeText(raw = '') {
  return String(raw)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detectSectionHeader(line) {
  const cleaned = line
    .replace(/^#+\s*/, '')
    .replace(/[:\-–—_]+$/, '')
    .trim();
  if (!cleaned || cleaned.length > 52) return null;
  for (const { key, regex } of SECTION_PATTERNS) {
    if (regex.test(cleaned)) return key;
  }
  return null;
}

function extractContact(lines, fullText) {
  const emailMatch = fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = fullText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]?\d{5})/);
  const linkedinMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = fullText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  const portfolioMatch = fullText.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s)]*)?/i);

  const topLines = lines.slice(0, 6);
  let name = '';
  for (const line of topLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (detectSectionHeader(trimmed)) break;
    if (/@|http|linkedin|github|\d{3}[-.\s]\d{3}|\d{5}[-.\s]\d{5}/i.test(trimmed)) continue;
    const words = trimmed.split(/\s+/);
    const isSingleWordName =
      words.length === 1 &&
      /^[A-Za-z][A-Za-z.'-]{1,30}$/.test(trimmed) &&
      !/^(resume|cv|curriculum|confidential|remote)$/i.test(trimmed);
    if ((isSingleWordName || (words.length >= 2 && words.length <= 5)) && trimmed.length <= 48 && !BULLET_PREFIX_RE.test(trimmed)) {
      name = trimmed.replace(/[|,]+$/, '').trim();
      break;
    }
  }

  let location = '';
  const locRegex = /\b([A-Z][a-zA-Z.\s]{2,20},\s*(?:[A-Z]{2}|USA|UK|Canada|India|Germany|Remote|Kerala|Karnataka|Tamil Nadu|Telangana|Maharashtra|Andhra Pradesh))\b/;
  for (const line of topLines) {
    const m = line.match(locRegex);
    if (m) {
      location = m[1].trim();
      break;
    }
  }

  return {
    name: name || 'Candidate',
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    linkedin: linkedinMatch ? linkedinMatch[0] : '',
    github: githubMatch ? githubMatch[0] : '',
    portfolio: portfolioMatch ? portfolioMatch[0] : '',
    location,
  };
}

function parseEntries(sectionLines, sectionName) {
  const entries = [];
  let current = null;

  for (const rawLine of sectionLines) {
    const line = rawLine.trim();
    if (!line) continue;

    const isBullet = BULLET_PREFIX_RE.test(line);
    const cleanBullet = line.replace(BULLET_PREFIX_RE, '').trim();

    if (isBullet) {
      if (!current) {
        current = { title: `${sectionName} Item`, organization: '', dateRange: '', bullets: [] };
        entries.push(current);
      }
      if (cleanBullet) current.bullets.push(cleanBullet);
      continue;
    }

    const hasDate = DATE_RANGE_RE.test(line);
    DATE_RANGE_RE.lastIndex = 0;
    const looksLikeHeading =
      hasDate ||
      /\s[|•–—]\s/.test(line) ||
      (current && current.bullets.length > 0) ||
      !current;

    if (looksLikeHeading && (!current || current.bullets.length > 0 || hasDate || line.length < 95)) {
      let title = line;
      let organization = '';
      let dateRange = '';

      const dateMatch = line.match(DATE_RANGE_RE);
      if (dateMatch) {
        dateRange = dateMatch[0];
        title = line.replace(dateMatch[0], '').replace(/[|•,\s]+$/, '').trim();
      }

      const parts = title.split(/\s*[|•@]\s*|\s+at\s+/i);
      if (parts.length >= 2) {
        title = parts[0].trim();
        organization = parts.slice(1).join(' · ').trim();
      }

      current = { title: title || line, organization, dateRange, bullets: [] };
      entries.push(current);
    } else if (current) {
      current.bullets.push(line);
    }
  }

  return entries;
}

function parseSkillsList(skillLines) {
  const joined = skillLines
    .map((l) => l.replace(/^[A-Za-z\s/&]+:\s*/, '').replace(BULLET_PREFIX_RE, ''))
    .join(', ');
  const rawTokens = joined
    .split(/[,|•;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 45);
  return [...new Set(rawTokens)];
}

function estimateYearsExperience(text, experienceEntries) {
  const targetText =
    experienceEntries.map((e) => `${e.title} ${e.dateRange}`).join('\n') || text;
  const intervals = [];
  let match;
  const currentYear = 2026;
  DATE_RANGE_RE.lastIndex = 0;

  while ((match = DATE_RANGE_RE.exec(targetText)) !== null) {
    const startYear = Number.parseInt(match[1], 10);
    const endRaw = match[2].toLowerCase();
    const endYear = /present|current|now/.test(endRaw) ? currentYear : Number.parseInt(endRaw, 10);
    if (startYear >= 1985 && endYear >= startYear && endYear <= currentYear + 1) {
      intervals.push([startYear, Math.max(startYear + 0.5, endYear)]);
    }
  }

  if (intervals.length === 0) {
    const explicitMatch = text.match(/(\d{1,2})\+?\s*years?\s+of\s+(?:[a-z]+\s+){0,3}experience/i);
    return explicitMatch ? Number.parseInt(explicitMatch[1], 10) : 0;
  }

  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [intervals[0]];
  for (let i = 1; i < intervals.length; i += 1) {
    const prev = merged[merged.length - 1];
    const curr = intervals[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  const total = merged.reduce((sum, [start, end]) => sum + (end - start), 0);
  return Math.round(total * 10) / 10;
}

function detectLayoutHazards(rawText, sections) {
  const hazards = [];
  const lines = rawText.split('\n');
  const multiColumnLines = lines.filter((l) => /\S\s{5,}\S/.test(l) || /\t/.test(l)).length;
  if (multiColumnLines >= 4) {
    hazards.push({
      severity: 'warn',
      title: 'Possible Multi-Column / Tabular Alignment',
      detail: `Detected ${multiColumnLines} lines with wide mid-line spacing or tabs that older ATS parsers may scramble.`,
    });
  }

  const nonAsciiSymbols = (rawText.match(/[^\x00-\x7F•●▪▫◦‣⁃–—’‘“”]/g) || []).length;
  if (nonAsciiSymbols > 18) {
    hazards.push({
      severity: 'warn',
      title: 'High Decorative Glyph / Icon Density',
      detail: `Found ${nonAsciiSymbols} special symbols/icons that may render as garbled characters in legacy ATS engines.`,
    });
  }

  const detectedSectionCount = Object.keys(sections).filter((k) => sections[k]?.length > 0).length;
  if (detectedSectionCount < 3) {
    hazards.push({
      severity: 'fail',
      title: 'Weak Section Header Hierarchy',
      detail: 'Fewer than 3 standard ATS section headings (Summary, Skills, Experience, Education) were recognized.',
    });
  }

  return hazards;
}

export function parseResumeText(rawInput, meta = {}) {
  const normalized = normalizeResumeText(rawInput);
  const lines = normalized.split('\n');

  const sectionBuckets = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    awards: [],
  };

  let activeSection = 'header';
  const detectedOrder = [];

  for (const line of lines) {
    const headerKey = detectSectionHeader(line);
    if (headerKey) {
      activeSection = headerKey;
      if (!detectedOrder.includes(headerKey)) detectedOrder.push(headerKey);
      continue;
    }
    sectionBuckets[activeSection].push(line);
  }

  const contact = extractContact(lines, normalized);
  const summary = sectionBuckets.summary.join(' ').replace(/\s+/g, ' ').trim();
  const skills = parseSkillsList(sectionBuckets.skills);
  const experience = parseEntries(sectionBuckets.experience, 'Experience');
  const projects = parseEntries(sectionBuckets.projects, 'Project');
  const education = sectionBuckets.education.map((l) => l.trim()).filter(Boolean);
  const certifications = sectionBuckets.certifications
    .map((l) => l.replace(BULLET_PREFIX_RE, '').trim())
    .filter(Boolean);
  const awards = sectionBuckets.awards
    .map((l) => l.replace(BULLET_PREFIX_RE, '').trim())
    .filter(Boolean);

  const allBullets = [];
  experience.forEach((exp, idx) => {
    exp.bullets.forEach((text, bIdx) => {
      allBullets.push({
        id: `exp-${idx}-${bIdx}`,
        section: 'Experience',
        entryTitle: exp.organization ? `${exp.title} @ ${exp.organization}` : exp.title,
        text,
      });
    });
  });
  projects.forEach((proj, idx) => {
    proj.bullets.forEach((text, bIdx) => {
      allBullets.push({
        id: `proj-${idx}-${bIdx}`,
        section: 'Projects',
        entryTitle: proj.title,
        text,
      });
    });
  });

  if (allBullets.length === 0) {
    lines.forEach((rawLine, i) => {
      const trimmed = rawLine.trim();
      if (BULLET_PREFIX_RE.test(trimmed)) {
        const clean = trimmed.replace(BULLET_PREFIX_RE, '').trim();
        if (clean.length > 15) {
          allBullets.push({
            id: `misc-${i}`,
            section: 'General',
            entryTitle: 'Resume Bullet',
            text: clean,
          });
        }
      }
    });
  }

  const wordCount = normalized ? normalized.split(/\s+/).filter(Boolean).length : 0;
  const totalYearsExperience = estimateYearsExperience(normalized, experience);
  const layoutHazards = detectLayoutHazards(normalized, sectionBuckets);

  return {
    format: meta.format || 'text',
    fileName: meta.fileName || 'Pasted Resume',
    pageCount: meta.pageCount || Math.max(1, Math.ceil(wordCount / 480)),
    wordCount,
    charCount: normalized.length,
    rawText: normalized,
    atsPlainText: lines.map((l) => l.replace(/\s{3,}/g, ' | ').trim()).filter(Boolean).join('\n'),
    detectedSectionOrder: detectedOrder,
    contact,
    summary,
    skills,
    experience,
    projects,
    education,
    certifications,
    awards,
    allBullets,
    totalYearsExperience,
    layoutHazards,
  };
}
