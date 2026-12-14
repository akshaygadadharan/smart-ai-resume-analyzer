import { STRONG_ACTION_VERBS, WEAK_PHRASES, CLICHE_WORDS } from './taxonomies.mjs';

const METRIC_RE = /(\d+(?:\.\d+)?%|\$\s*\d[\d,.]*[kmbKMB]?|\b\d[\d,.]*\s*(?:x|ms|s|sec|seconds|mins|hours|days|users|customers|requests|req\/s|rps|gb|tb|mb|k|m|million|billion)\b)/i;
const PERSONAL_PRONOUN_RE = /\b(i|me|my|myself|we|our|ours)\b/gi;

function countWords(text) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length;
}

function computeReadability(text) {
  const words = countWords(text);
  const sentences = Math.max(1, (text.match(/[.!?\n]+/g) || []).length);
  const avgWordsPerLine = Math.round((words / sentences) * 10) / 10;
  // Estimate syllable ratio simply by vowel groups for Flesch-like clarity score.
  const vowelGroups = (text.toLowerCase().match(/[aeiouy]+/g) || []).length;
  const syllablesPerWord = words > 0 ? vowelGroups / words : 1.5;
  const rawScore = 206.835 - 1.015 * avgWordsPerLine - 84.6 * syllablesPerWord;
  const clamped = Math.max(15, Math.min(95, Math.round(rawScore)));
  return {
    score: clamped,
    avgWordsPerLine,
    label: clamped >= 55 ? 'Crisp & Scannable' : clamped >= 38 ? 'Moderate Density' : 'Dense / Wordy',
  };
}

export function auditAtsCompatibility(parsed) {
  const checks = [];
  const fixChecklist = [];

  // 1. Contact Completeness (15 pts)
  const contactItems = [
    { key: 'name', ok: parsed.contact.name && parsed.contact.name !== 'Candidate', label: 'Full name' },
    { key: 'email', ok: Boolean(parsed.contact.email), label: 'Email address' },
    { key: 'phone', ok: Boolean(parsed.contact.phone), label: 'Phone number' },
    { key: 'links', ok: Boolean(parsed.contact.linkedin || parsed.contact.github || parsed.contact.portfolio), label: 'LinkedIn / GitHub / Portfolio URL' },
  ];
  const contactPassed = contactItems.filter((c) => c.ok).length;
  const contactScore = Math.round((contactPassed / contactItems.length) * 100);
  const missingContact = contactItems.filter((c) => !c.ok).map((c) => c.label);
  checks.push({
    id: 'contact',
    category: 'Contact Completeness',
    score: contactScore,
    weight: 15,
    status: contactPassed === 4 ? 'pass' : contactPassed >= 2 ? 'warn' : 'fail',
    summary: missingContact.length === 0
      ? 'All essential recruiter contact fields detected.'
      : `Missing: ${missingContact.join(', ')}.`,
  });
  if (missingContact.length > 0) {
    fixChecklist.push({
      id: 'fix-contact',
      priority: 'High',
      impactPoints: Math.min(8, missingContact.length * 3),
      title: `Add missing contact details (${missingContact.join(', ')})`,
      section: 'Header',
      instruction: 'Place your name, email, phone, and clickable LinkedIn/GitHub URL cleanly at the top of the document body (avoid PDF headers/footers).',
    });
  }

  // 2. Section Hierarchy (20 pts)
  const coreSections = ['summary', 'skills', 'experience', 'education'];
  const presentCore = coreSections.filter((s) =>
    s === 'summary' ? Boolean(parsed.summary) : (parsed[s]?.length || 0) > 0,
  );
  const missingCore = coreSections.filter((s) => !presentCore.includes(s));
  const hierarchyScore = Math.round(
    (presentCore.length / coreSections.length) * 85 +
      (parsed.projects.length > 0 || parsed.certifications.length > 0 ? 15 : 0),
  );
  checks.push({
    id: 'hierarchy',
    category: 'Section Hierarchy',
    score: Math.min(100, hierarchyScore),
    weight: 20,
    status: missingCore.length === 0 ? 'pass' : missingCore.length === 1 ? 'warn' : 'fail',
    summary: missingCore.length === 0
      ? `Standard ATS headings detected (${parsed.detectedSectionOrder.join(' → ') || 'all core sections'}).`
      : `Missing standard section heading(s): ${missingCore.join(', ')}.`,
  });
  if (missingCore.length > 0) {
    fixChecklist.push({
      id: 'fix-sections',
      priority: 'High',
      impactPoints: Math.min(10, missingCore.length * 4),
      title: `Add standard ATS heading(s): ${missingCore.map((s) => s.toUpperCase()).join(', ')}`,
      section: 'Structure',
      instruction: 'Use conventional section titles ("Professional Summary", "Technical Skills", "Experience", "Education") so ATS parsers map every field accurately.',
    });
  }

  // 3. Length & Density Balance (15 pts)
  const words = parsed.wordCount;
  let lengthScore = 100;
  let lengthStatus = 'pass';
  let lengthSummary = `Optimal length (${words} words, ~${parsed.pageCount} page${parsed.pageCount > 1 ? 's' : ''}).`;
  if (words < 220) {
    lengthScore = Math.max(30, Math.round((words / 220) * 80));
    lengthStatus = 'fail';
    lengthSummary = `Too brief (${words} words). Aim for 400–750 words to give ATS and hiring managers sufficient signal.`;
    fixChecklist.push({
      id: 'fix-length-short',
      priority: 'High',
      impactPoints: 7,
      title: 'Expand experience & project details (currently under 220 words)',
      section: 'Experience & Projects',
      instruction: 'Add 3–5 concrete, metric-backed bullets per recent role or capstone project.',
    });
  } else if (words > 950) {
    lengthScore = Math.max(45, Math.round(100 - (words - 950) / 22));
    lengthStatus = 'warn';
    lengthSummary = `Verbose (${words} words). Consider tightening older roles to stay within 1–2 concise pages.`;
    fixChecklist.push({
      id: 'fix-length-long',
      priority: 'Medium',
      impactPoints: 4,
      title: `Trim resume length from ${words} words toward ~650–800 words`,
      section: 'Overall',
      instruction: 'Condense bullets exceeding 2 lines and summarize experience older than 8–10 years.',
    });
  }
  checks.push({
    id: 'length',
    category: 'Length Balance',
    score: lengthScore,
    weight: 15,
    status: lengthStatus,
    summary: lengthSummary,
  });

  // 4. Action-Verb & Quantified Impact Density (25 pts)
  const bullets = parsed.allBullets;
  let strongVerbBullets = 0;
  let metricBullets = 0;
  let weakPhraseCount = 0;
  const longBullets = [];

  for (const b of bullets) {
    const lower = b.text.toLowerCase().trim();
    const firstWord = lower.replace(/[^a-z-]/g, ' ').trim().split(/\s+/)[0];
    if (STRONG_ACTION_VERBS.has(firstWord)) strongVerbBullets += 1;
    if (METRIC_RE.test(b.text)) metricBullets += 1;
    if (WEAK_PHRASES.some((wp) => lower.includes(wp))) weakPhraseCount += 1;
    if (countWords(b.text) > 34) longBullets.push(b.id);
  }

  const verbRatio = bullets.length ? strongVerbBullets / bullets.length : 0;
  const metricRatio = bullets.length ? metricBullets / bullets.length : 0;
  const verbImpactScore = bullets.length
    ? Math.max(
        20,
        Math.min(
          100,
          Math.round(verbRatio * 55 + Math.min(1, metricRatio / 0.55) * 45 - weakPhraseCount * 4),
        ),
      )
    : 30;

  checks.push({
    id: 'impact',
    category: 'Action Verbs & Metrics',
    score: verbImpactScore,
    weight: 25,
    status: verbImpactScore >= 75 ? 'pass' : verbImpactScore >= 52 ? 'warn' : 'fail',
    summary: bullets.length
      ? `${strongVerbBullets}/${bullets.length} bullets open with strong action verbs; ${metricBullets}/${bullets.length} contain measurable metrics.`
      : 'No structured bullet points detected in Experience/Projects.',
  });

  if (bullets.length > 0 && metricRatio < 0.45) {
    fixChecklist.push({
      id: 'fix-metrics',
      priority: 'High',
      impactPoints: 9,
      title: `Quantify outcomes in more bullets (${metricBullets}/${bullets.length} currently have metrics)`,
      section: 'Experience & Projects',
      instruction: 'Add %, $, latency reduction, user scale, or time saved to your top accomplishments (target ≥ 50% of bullets).',
    });
  }
  if (weakPhraseCount > 0) {
    fixChecklist.push({
      id: 'fix-weak-verbs',
      priority: 'Medium',
      impactPoints: 6,
      title: `Replace ${weakPhraseCount} passive phrase(s) ("Responsible for", "Worked on", etc.)`,
      section: 'Bullet Coach',
      instruction: 'Use the Bullet Impact Analyzer & AI Rewriter tab to swap passive phrasing for high-ownership action verbs.',
    });
  }

  // 5. Readability, Clichés & Pronouns (10 pts)
  const readability = computeReadability(parsed.rawText);
  const lowerAll = parsed.rawText.toLowerCase();
  const detectedCliches = CLICHE_WORDS.filter((w) => lowerAll.includes(w));
  const pronounMatches = parsed.rawText.match(PERSONAL_PRONOUN_RE) || [];
  const styleDeductions = detectedCliches.length * 6 + Math.min(18, pronounMatches.length * 4) + longBullets.length * 3;
  const styleScore = Math.max(25, Math.min(100, Math.round(readability.score * 0.4 + 60 - styleDeductions)));

  checks.push({
    id: 'readability',
    category: 'Readability & Tone',
    score: styleScore,
    weight: 10,
    status: styleScore >= 75 ? 'pass' : styleScore >= 55 ? 'warn' : 'fail',
    summary: `${readability.label} (${readability.avgWordsPerLine} words/line). ${
      detectedCliches.length ? `Clichés: ${detectedCliches.join(', ')}. ` : ''
    }${pronounMatches.length ? `Found ${pronounMatches.length} first-person pronoun(s).` : 'Clean third-person implied resume voice.'}`,
  });

  if (pronounMatches.length > 0 || detectedCliches.length > 0) {
    fixChecklist.push({
      id: 'fix-tone',
      priority: 'Low',
      impactPoints: 3,
      title: 'Remove first-person pronouns and generic buzzwords',
      section: 'Summary & Experience',
      instruction: `Replace ${pronounMatches.length ? 'first-person pronouns ("I", "my") ' : ''}${detectedCliches.length ? `clichés (${detectedCliches.slice(0, 3).join(', ')})` : ''} with concrete deliverables.`,
    });
  }

  // 6. Layout & Parser Hygiene (15 pts)
  const hazardPenalty = parsed.layoutHazards.reduce(
    (sum, h) => sum + (h.severity === 'fail' ? 28 : 14),
    0,
  );
  const layoutScore = Math.max(25, 100 - hazardPenalty);
  checks.push({
    id: 'layout',
    category: 'Layout & Parse Hygiene',
    score: layoutScore,
    weight: 15,
    status: layoutScore >= 85 ? 'pass' : layoutScore >= 65 ? 'warn' : 'fail',
    summary:
      parsed.layoutHazards.length === 0
        ? 'Clean single-column linear reading order with no parsing hazards.'
        : parsed.layoutHazards.map((h) => h.title).join('; '),
  });

  if (parsed.layoutHazards.length > 0) {
    fixChecklist.push({
      id: 'fix-layout',
      priority: 'Medium',
      impactPoints: 5,
      title: 'Flatten multi-column / table formatting for clean ATS ingestion',
      section: 'Formatting',
      instruction: 'Check the "What ATS Sees" plain-text preview and convert multi-column tables or icon headers into clean single-column sections.',
    });
  }

  const totalWeight = checks.reduce((s, c) => s + c.weight, 0);
  const atsScore = Math.round(
    checks.reduce((s, c) => s + c.score * c.weight, 0) / totalWeight,
  );

  fixChecklist.sort((a, b) => b.impactPoints - a.impactPoints);

  return {
    atsScore,
    checks,
    readability,
    metrics: {
      wordCount: words,
      bulletCount: bullets.length,
      strongVerbCount: strongVerbBullets,
      strongVerbPct: bullets.length ? Math.round(verbRatio * 100) : 0,
      metricBulletCount: metricBullets,
      metricPct: bullets.length ? Math.round(metricRatio * 100) : 0,
      weakPhraseCount,
      longBulletCount: longBullets.length,
      detectedCliches,
      pronounCount: pronounMatches.length,
    },
    layoutHazards: parsed.layoutHazards,
    fixChecklist,
  };
}
