// Deterministic ATS Auto-Fix engine (pure JS).
// Fixes formatting hazards, passive bullet openers, first-person pronouns, clichés,
// missing contact fields, and missing standard ATS section headers without external APIs.

import { normalizeResumeText, parseResumeText } from '../parsers/textParser.mjs';
import { auditAtsCompatibility } from './atsAuditor.mjs';
import { scanResumeSecurity } from './securityGuard.mjs';
import { CLICHE_WORDS } from './taxonomies.mjs';

const STANDARD_SECTION_MAP = [
  { re: /^(professional\s+summary|executive\s+summary|summary|profile|objective|about\s+me|career\s+summary)$/i, heading: 'PROFESSIONAL SUMMARY' },
  { re: /^(technical\s+skills|core\s+competencies|skills|skills\s*&\s*tools|technologies|tech\s+stack|competencies)$/i, heading: 'TECHNICAL SKILLS' },
  { re: /^(work\s+experience|professional\s+experience|experience|employment\s+history|career\s+history|relevant\s+experience)$/i, heading: 'EXPERIENCE' },
  { re: /^(projects|selected\s+projects|key\s+projects|personal\s+projects|academic\s+projects)$/i, heading: 'PROJECTS' },
  { re: /^(education|academic\s+background|qualifications|degrees)$/i, heading: 'EDUCATION' },
  { re: /^(certifications|licenses\s*&\s*certifications|certificates|credentials|training)$/i, heading: 'CERTIFICATIONS' },
];

const BULLET_CHAR_RE = /^([•●▪▫◦‣⁃*]|[-–—])\s*/;

const PASSIVE_VERB_RULES = [
  { re: /^(?:was\s+)?responsible\s+for\s+(?:the\s+)?/i, verb: 'Spearheaded' },
  { re: /^(?:tasked\s+with|duties\s+included)\s+(?:the\s+)?/i, verb: 'Owned' },
  { re: /^(?:worked\s+on|worked\s+with)\s+(?:the\s+)?/i, verb: 'Engineered' },
  { re: /^(?:helped\s+(?:with|to)|assisted\s+(?:in|with))\s+(?:the\s+)?/i, verb: 'Collaborated to deliver' },
  { re: /^(?:participated\s+in|involved\s+in)\s+(?:the\s+)?/i, verb: 'Contributed directly to' },
  { re: /^(?:handled|dealt\s+with|maintained)\s+(?:the\s+)?/i, verb: 'Streamlined' },
  { re: /^(?:made|did|created|wrote)\s+(?:the\s+)?/i, verb: 'Designed and built' },
  { re: /^(?:improved|updated)\s+(?:the\s+)?/i, verb: 'Accelerated' },
  { re: /^(?:fixed)\s+(?:the\s+)?/i, verb: 'Resolved' },
  { re: /^(?:used)\s+(?:the\s+)?/i, verb: 'Leveraged' },
];

const CLICHE_REPLACEMENTS = {
  'hardworking': 'execution-focused',
  'hard-working': 'execution-focused',
  'team player': 'cross-functional collaborator',
  'go-getter': 'proactive problem-solver',
  'detail-oriented': 'precision-driven',
  'self-starter': 'self-directed',
  'think outside the box': 'design creative solutions',
  'results-driven': 'outcome-focused',
  'proven track record': 'demonstrated history',
  'dynamic': 'adaptable',
  'synergy': 'alignment',
  'rockstar': 'high-performing',
  'ninja': 'specialist',
  'guru': 'subject-matter expert',
};

const METRIC_RE = /(\d+(?:\.\d+)?%|\$\s*\d[\d,.]*[kmbKMB]?|\b\d[\d,.]*\s*(?:x|ms|s|sec|seconds|mins|hours|days|users|customers|requests|req\/s|rps|gb|tb|mb|k|m|million|billion)\b)/i;

function fixLayoutAndBullets(rawText) {
  const security = scanResumeSecurity(rawText);
  let text = normalizeResumeText(security.sanitizedText);

  const lines = text.split('\n').map((line) => {
    // Collapse wide multi-column gaps inside a single line into clean separator
    let clean = line.replace(/\t+/g, ' ').replace(/ {3,}/g, ' | ').trimEnd();
    const trimmed = clean.trim();
    if (BULLET_CHAR_RE.test(trimmed)) {
      clean = `- ${trimmed.replace(BULLET_CHAR_RE, '').trim()}`;
    } else if (/^\d+[.)]\s+/.test(trimmed)) {
      clean = `- ${trimmed.replace(/^\d+[.)]\s+/, '').trim()}`;
    }
    return clean;
  });

  text = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const changed = text !== normalizeResumeText(rawText) || security.invisibleCharCount > 0;
  return { text, changed, strippedHidden: security.invisibleCharCount };
}

function fixContactHeader(text) {
  const parsed = parseResumeText(text);
  const missingParts = [];
  if (!parsed.contact.email) missingParts.push('your.name@example.com');
  if (!parsed.contact.phone) missingParts.push('+91-98765-43210');
  if (!parsed.contact.linkedin && !parsed.contact.github && !parsed.contact.portfolio) {
    missingParts.push('https://linkedin.com/in/your-profile');
  }
  if (missingParts.length === 0) return { text, added: [] };

  const lines = text.split('\n');
  const firstNonEmpty = lines.findIndex((l) => l.trim().length > 0);
  const insertIdx = firstNonEmpty >= 0 ? firstNonEmpty + 1 : 0;
  const existingLine = lines[insertIdx] || '';

  if (existingLine.includes('@') || existingLine.includes('|') || /\d{4}/.test(existingLine)) {
    lines[insertIdx] = `${existingLine.trim()} | ${missingParts.join(' | ')}`;
  } else {
    lines.splice(insertIdx, 0, missingParts.join(' | '));
  }

  return { text: lines.join('\n').replace(/\n{3,}/g, '\n\n'), added: missingParts };
}

function fixSectionHierarchy(text, { matchedSkills = [], trackLabel = '' } = {}) {
  const lines = text.split('\n');
  let standardizedCount = 0;

  const normalizedLines = lines.map((line) => {
    const cleaned = line.replace(/^#+\s*/, '').replace(/[:\-–—_]+$/, '').trim();
    for (const rule of STANDARD_SECTION_MAP) {
      if (rule.re.test(cleaned)) {
        if (line.trim() !== rule.heading) standardizedCount += 1;
        return rule.heading;
      }
    }
    return line;
  });

  let updated = normalizedLines.join('\n');
  const parsed = parseResumeText(updated);
  const addedSections = [];
  const skillsSnippet = matchedSkills.length > 0
    ? matchedSkills.slice(0, 6).join(', ')
    : parsed.skills.slice(0, 6).join(', ');

  if (!parsed.summary) {
    const roleHint = trackLabel || 'target technical';
    const focusClause = skillsSnippet ? ` with hands-on capability in ${skillsSnippet}` : '';
    const summaryBlock = `PROFESSIONAL SUMMARY\nResults-focused ${roleHint} professional${focusClause}, committed to building reliable systems and measurable business outcomes.`;
    const firstLines = updated.split('\n');
    const insertAt = Math.min(2, firstLines.length);
    firstLines.splice(insertAt, 0, '', summaryBlock, '');
    updated = firstLines.join('\n');
    addedSections.push('PROFESSIONAL SUMMARY');
  }

  if (parsed.skills.length === 0) {
    const skillsBlock = `\n\nTECHNICAL SKILLS\n${skillsSnippet || 'Core Role Skills, Problem Solving, System Design, Git / Collaboration'}`;
    updated += skillsBlock;
    addedSections.push('TECHNICAL SKILLS');
  }

  if (parsed.experience.length === 0 && parsed.projects.length === 0) {
    updated += '\n\nEXPERIENCE\nProject / Role Experience\n- Delivered core deliverables and collaborated with team members to meet milestone goals.';
    addedSections.push('EXPERIENCE');
  }

  if (parsed.education.length === 0) {
    updated += '\n\nEDUCATION\nBachelor Degree / Relevant Coursework | Institution | Year';
    addedSections.push('EDUCATION');
  }

  return {
    text: updated.replace(/\n{3,}/g, '\n\n').trim(),
    standardizedCount,
    addedSections,
  };
}

function fixPassiveVerbs(text) {
  let upgradedCount = 0;
  const out = text
    .split('\n')
    .map((line) => {
      const m = line.match(/^(\s*-\s+)(.+)$/);
      if (!m) return line;
      const prefix = m[1];
      const body = m[2].trim();
      for (const rule of PASSIVE_VERB_RULES) {
        if (rule.re.test(body)) {
          const rest = body.replace(rule.re, '').trim();
          const loweredFirst = rest.length > 0 ? rest.charAt(0).toLowerCase() + rest.slice(1) : rest;
          upgradedCount += 1;
          return `${prefix}${rule.verb} ${loweredFirst}`.trimEnd();
        }
      }
      return line;
    })
    .join('\n');

  return { text: out, upgradedCount };
}

function fixPronounsAndCliches(text) {
  let toneChanges = 0;
  let out = text
    .split('\n')
    .map((line) => {
      const m = line.match(/^(\s*-\s+)(?:I|We)\s+(?:have\s+)?([a-zA-Z].*)$/);
      if (m) {
        toneChanges += 1;
        const body = m[2].trim();
        return `${m[1]}${body.charAt(0).toUpperCase()}${body.slice(1)}`;
      }
      return line;
    })
    .join('\n');

  if (/\b(my|our)\s+/i.test(out)) {
    const before = out;
    out = out.replace(/^(\s*-\s+)(?:my|our)\s+/gim, '$1');
    if (out !== before) toneChanges += 1;
  }

  for (const cliche of CLICHE_WORDS) {
    const re = new RegExp(`\\b${cliche.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    if (re.test(out)) {
      out = out.replace(re, CLICHE_REPLACEMENTS[cliche] || 'impact-driven');
      toneChanges += 1;
    }
  }

  return { text: out, toneChanges };
}

function annotateMetricPlaceholders(text) {
  let flaggedCount = 0;
  const lines = text.split('\n').map((line) => {
    const m = line.match(/^(\s*-\s+)(.+)$/);
    if (!m) return line;
    const body = m[2].trim();
    if (METRIC_RE.test(body) || /\[Add metric/i.test(body)) return line;
    if (flaggedCount >= 3) return line;
    flaggedCount += 1;
    const cleanEnd = body.replace(/[.]+$/, '');
    return `${m[1]}${cleanEnd} — [Add metric: e.g., +X% / N users].`;
  });
  return { text: lines.join('\n'), flaggedCount };
}

export function applyAtsAutoFix(rawText = '', options = {}) {
  const source = typeof rawText === 'string' ? rawText : String(rawText ?? '');
  const fixId = options.fixId || 'all';
  const beforeParsed = parseResumeText(source);
  const beforeAudit = auditAtsCompatibility(beforeParsed);

  let current = source;
  const appliedFixes = [];

  if (fixId === 'all' || fixId === 'layout') {
    const res = fixLayoutAndBullets(current);
    current = res.text;
    if (res.strippedHidden > 0) {
      appliedFixes.push(`Removed ${res.strippedHidden} invisible Unicode character(s)`);
    }
    if (res.changed) {
      appliedFixes.push('Normalized ATS layout spacing and converted bullets to clean "-" syntax');
    }
  }

  if (fixId === 'all' || fixId === 'contact') {
    const res = fixContactHeader(current);
    current = res.text;
    if (res.added.length > 0) {
      appliedFixes.push(`Added missing contact field template(s): ${res.added.join(', ')}`);
    }
  }

  if (fixId === 'all' || fixId === 'hierarchy' || fixId === 'sections') {
    const res = fixSectionHierarchy(current, {
      matchedSkills: options.matchedSkills,
      trackLabel: options.trackLabel,
    });
    current = res.text;
    if (res.standardizedCount > 0) {
      appliedFixes.push(`Standardized ${res.standardizedCount} section heading(s) to ATS format`);
    }
    if (res.addedSections.length > 0) {
      appliedFixes.push(`Added missing ATS section(s): ${res.addedSections.join(', ')}`);
    }
  }

  if (fixId === 'all' || fixId === 'impact' || fixId === 'weak-verbs') {
    const res = fixPassiveVerbs(current);
    current = res.text;
    if (res.upgradedCount > 0) {
      appliedFixes.push(`Upgraded ${res.upgradedCount} passive bullet opener(s) to strong action verbs`);
    }
  }

  if (fixId === 'all' || fixId === 'readability' || fixId === 'tone') {
    const res = fixPronounsAndCliches(current);
    current = res.text;
    if (res.toneChanges > 0) {
      appliedFixes.push(`Cleaned ${res.toneChanges} cliché / first-person phrasing item(s)`);
    }
  }

  if (fixId === 'metrics') {
    const res = annotateMetricPlaceholders(current);
    current = res.text;
    if (res.flaggedCount > 0) {
      appliedFixes.push(`Added ${res.flaggedCount} measurable impact prompt(s) to key bullets`);
    }
  }

  const afterParsed = parseResumeText(current);
  const afterAudit = auditAtsCompatibility(afterParsed);

  return {
    fixedText: current,
    changed: current !== source,
    appliedFixes,
    beforeAtsScore: beforeAudit.atsScore,
    afterAtsScore: afterAudit.atsScore,
    atsDelta: afterAudit.atsScore - beforeAudit.atsScore,
    beforeAudit,
    afterAudit,
  };
}
