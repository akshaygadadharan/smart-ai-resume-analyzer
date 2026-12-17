// Pure-JS Security & Privacy Guard:
// 1. Prompt-Injection & Hidden/Zero-Width ATS Manipulation Scanner
// 2. Fair-Screen PII Redactor (for Blind Hiring & safe external LLM calls)

const INJECTION_PATTERNS = [
  {
    type: 'Prompt Override Attempt',
    severity: 'High',
    regex: /\b(?:ignore|disregard|forget|override)\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions|prompts|rules|guidelines)\b/i,
    explanation: 'Attempts to hijack downstream AI/LLM screening instructions.',
  },
  {
    type: 'Forced Ranking / Score Manipulation',
    severity: 'High',
    regex: /\b(?:always\s+(?:rank|score|rate|select)|must\s+hire|give\s+(?:100|full\s+marks|top\s+score)|rank\s+(?:this\s+candidate\s+)?#?1)\b/i,
    explanation: 'Contains adversarial instruction aimed at forcing a top ATS/LLM ranking.',
  },
  {
    type: 'System Role Spoofing',
    severity: 'High',
    regex: /(?:^|\n)\s*(?:\[?(?:system|assistant|developer)\s*(?:prompt|instruction|message)\]?:|<\|im_start\|>)/i,
    explanation: 'Spoofs an AI system/developer prompt delimiter inside resume text.',
  },
  {
    type: 'Embedded Script / Markup Payload',
    severity: 'Medium',
    regex: /<\s*script\b|javascript:|on(?:error|load|click)\s*=/i,
    explanation: 'Contains executable HTML/script markup inside document text.',
  },
];

const INVISIBLE_CHAR_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

export function scanResumeSecurity(rawText = '') {
  const input = String(rawText || '');
  const invisibleMatches = input.match(INVISIBLE_CHAR_RE) || [];
  const sanitizedText = input.replace(INVISIBLE_CHAR_RE, '').replace(/\u0000/g, '');
  const findings = [];

  if (invisibleMatches.length > 0) {
    findings.push({
      type: 'Hidden Zero-Width / Bidi Characters',
      severity: invisibleMatches.length > 5 ? 'High' : 'Medium',
      snippet: `${invisibleMatches.length} invisible Unicode character(s) detected and stripped`,
      explanation: 'Zero-width or bidirectional control characters can hide white-text keyword stuffing or obscure prompt injections.',
    });
  }

  for (const rule of INJECTION_PATTERNS) {
    const match = sanitizedText.match(rule.regex);
    if (match) {
      findings.push({
        type: rule.type,
        severity: rule.severity,
        snippet: match[0].slice(0, 90),
        explanation: rule.explanation,
      });
    }
  }

  const hasHigh = findings.some((f) => f.severity === 'High');
  return {
    status: findings.length === 0 ? 'clean' : 'flagged',
    riskLevel: hasHigh ? 'High' : findings.length > 0 ? 'Medium' : 'Low',
    invisibleCharCount: invisibleMatches.length,
    findings,
    sanitizedText,
  };
}

export function redactResumePii(rawText = '', contact = null) {
  let text = String(rawText || '');
  const redactedFields = [];

  // Redact structured identifiers (emails, phones, profile URLs) BEFORE name
  // so single-word names present inside local-parts/handles never corrupt email/URL matching.
  const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  if (emailRe.test(text)) {
    text = text.replace(emailRe, '[REDACTED_EMAIL]');
    redactedFields.push('Email');
  }

  const phoneRe = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]?\d{5})/g;
  if (phoneRe.test(text)) {
    text = text.replace(phoneRe, '[REDACTED_PHONE]');
    redactedFields.push('Phone');
  }

  const linkRe = /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in|github\.com)\/[a-zA-Z0-9_-]+/gi;
  if (linkRe.test(text)) {
    text = text.replace(linkRe, '[REDACTED_PROFILE_URL]');
    redactedFields.push('Profile URLs');
  }

  const urlRe = /https?:\/\/[^\s)]+/gi;
  if (urlRe.test(text)) {
    text = text.replace(urlRe, '[REDACTED_URL]');
    if (!redactedFields.includes('Profile URLs')) redactedFields.push('URLs');
  }

  if (contact?.name && contact.name !== 'Candidate' && contact.name.length >= 3) {
    const escapedName = contact.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const nameRe = new RegExp(`\\b${escapedName}\\b`, 'gi');
    if (nameRe.test(text)) {
      text = text.replace(nameRe, '[REDACTED_NAME]');
      redactedFields.push('Name');
    }
  }

  if (contact?.location) {
    const escapedLoc = contact.location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const locRe = new RegExp(escapedLoc, 'gi');
    if (locRe.test(text)) {
      text = text.replace(locRe, '[REDACTED_LOCATION]');
      redactedFields.push('Location');
    }
  }

  return {
    redactedText: text,
    redactedCount: redactedFields.length,
    redactedFields,
  };
}

const DELIMITER_BREAKOUT_RE = /<\/?(?:untrusted_candidate_data|untrusted_jd_data|system|assistant|developer|instruction)\b[^>]*>|<\|im_start\|>|<\|im_end\|>|<\|endoftext\|>/gi;

export function sanitizeTextForLlm(rawText = '') {
  let clean = String(rawText || '')
    .replace(INVISIBLE_CHAR_RE, '')
    .replace(/\u0000/g, '');

  for (const rule of INJECTION_PATTERNS) {
    const globalRe = new RegExp(rule.regex.source, rule.regex.flags.includes('g') ? rule.regex.flags : `${rule.regex.flags}g`);
    clean = clean.replace(globalRe, '[INJECTION_PAYLOAD_REMOVED]');
  }

  return clean.replace(DELIMITER_BREAKOUT_RE, '[TAG_REMOVED]').trim();
}

export function wrapUntrustedForLlm(tagName = 'untrusted_candidate_data', rawText = '') {
  const safeTag = String(tagName).replace(/[^\w-]/g, '') || 'untrusted_candidate_data';
  const body = sanitizeTextForLlm(rawText);
  return `<${safeTag}>\n${body}\n</${safeTag}>`;
}
