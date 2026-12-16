import { COMPILED_SKILL_CLUSTERS, CAREER_TRACKS, STOP_WORDS, classifySkillKind } from './taxonomies.mjs';

function stemToken(token) {
  let s = token.toLowerCase();
  if (s.length <= 4) return s;
  s = s.replace(/(?:izations?|isation|izing|ising|ized|ised)$/i, 'iz');
  s = s.replace(/(?:ments?|ness|ities|ably|ibly|ally|ing|ied|ies|ed|ly|es|s)$/i, '');
  return s.length >= 3 ? s : token.toLowerCase();
}

function tokenize(text = '') {
  const words = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
    .map(stemToken);

  // Include adjacent bigrams to capture domain phrases ("zero trust", "data pipeline", "rest api")
  const withBigrams = [...words];
  for (let i = 0; i < words.length - 1; i += 1) {
    withBigrams.push(`${words[i]}_${words[i + 1]}`);
  }
  return withBigrams;
}

function termFrequencies(tokens) {
  const map = new Map();
  for (const t of tokens) {
    map.set(t, (map.get(t) || 0) + 1);
  }
  return map;
}

// Compute BM25-saturated TF cosine similarity across stemmed unigrams + phrase bigrams.
function computeCosineSimilarity(textA, textB) {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = termFrequencies(tokensA);
  const freqB = termFrequencies(tokensB);
  const vocab = new Set([...freqA.keys(), ...freqB.keys()]);

  const k1 = 1.4;
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const term of vocab) {
    const rawA = freqA.get(term) || 0;
    const rawB = freqB.get(term) || 0;
    const a = rawA > 0 ? (rawA * (k1 + 1)) / (rawA + k1) : 0;
    const b = rawB > 0 ? (rawB * (k1 + 1)) / (rawB + k1) : 0;
    const isBigram = term.includes('_');
    const specificity = isBigram ? 1.35 : term.length >= 6 ? 1.15 : 1.0;
    const wa = a * specificity;
    const wb = b * specificity;
    dot += wa * wb;
    magA += wa * wa;
    magB += wb * wb;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function extractSkillMentions(text) {
  const found = [];
  const lower = String(text || '').toLowerCase();
  for (const cluster of COMPILED_SKILL_CLUSTERS) {
    let matchedAlias = null;
    for (let i = 0; i < cluster.matchers.length; i += 1) {
      if (cluster.matchers[i].test(lower)) {
        matchedAlias = cluster.aliases[i];
        break;
      }
    }
    if (matchedAlias) {
      found.push({
        canonical: cluster.canonical,
        category: cluster.category,
        kind: classifySkillKind(cluster.category),
        matchedAlias,
      });
    }
  }
  return found;
}

function inferJdSkillPriority(jdText, cluster) {
  const lines = jdText.split(/\n+/);
  let score = 1;
  let explicitRequired = false;
  let explicitPreferred = false;

  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    const hits = cluster.matchers.some((re) => re.test(lowerLine));
    if (!hits) continue;

    score += 1;
    if (/\b(must|required|minimum|essential|core|strong|proven|expertise|proficient)\b/.test(lowerLine)) {
      explicitRequired = true;
      score += 2;
    }
    if (/\b(preferred|nice to have|bonus|plus|desirable|familiarity)\b/.test(lowerLine)) {
      explicitPreferred = true;
    }
  }

  if (explicitRequired || score >= 4) return { priority: 'High', weight: 3, label: 'Must-Have' };
  if (explicitPreferred && !explicitRequired && score <= 2) return { priority: 'Low', weight: 1, label: 'Nice-to-Have' };
  return { priority: 'Medium', weight: 2, label: 'Core' };
}

function parseRequiredYearsFromJd(jdText) {
  const matches = [...jdText.matchAll(/(\d{1,2})\+?\s*(?:-\s*\d{1,2}\s*)?years?\s+(?:of\s+)?(?:relevant\s+|industry\s+|professional\s+)?experience/gi)];
  if (matches.length === 0) return null;
  const nums = matches.map((m) => Number.parseInt(m[1], 10)).filter((n) => n >= 0 && n <= 25);
  return nums.length ? Math.min(...nums) : null;
}

function buildEvidenceHighlights(parsed, jdText) {
  const jdLines = jdText
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*\d.)\s]+/, '').trim())
    .filter((l) => l.length >= 22);

  const resumeUnits = [
    ...(parsed.summary ? [{ section: 'Summary', text: parsed.summary }] : []),
    ...parsed.allBullets.map((b) => ({ section: `${b.section} (${b.entryTitle})`, text: b.text })),
  ];

  const evidence = [];
  for (const jdLine of jdLines.slice(0, 12)) {
    let bestMatch = null;
    let bestScore = 0;
    const jdSkills = extractSkillMentions(jdLine).map((s) => s.canonical);

    for (const unit of resumeUnits) {
      const cos = computeCosineSimilarity(jdLine, unit.text);
      const unitSkills = extractSkillMentions(unit.text).map((s) => s.canonical);
      const skillOverlap = jdSkills.filter((s) => unitSkills.includes(s)).length;
      const combined = cos + skillOverlap * 0.16;
      if (combined > bestScore) {
        bestScore = combined;
        bestMatch = unit;
      }
    }

    evidence.push({
      jdRequirement: jdLine,
      matchedSection: bestScore >= 0.16 && bestMatch ? bestMatch.section : null,
      matchedSnippet: bestScore >= 0.16 && bestMatch ? bestMatch.text : null,
      matchStrength: bestScore >= 0.42 ? 'Strong' : bestScore >= 0.16 ? 'Partial' : 'Gap',
      confidence: Math.min(99, Math.round(bestScore * 145)),
    });
  }
  return evidence;
}

export function matchResumeToJd(parsed, jdText = '', trackId = 'software_dev', atsAudit) {
  const track = CAREER_TRACKS[trackId] || CAREER_TRACKS.software_dev;
  const hasJd = jdText.trim().length >= 30;

  const resumeSkills = extractSkillMentions(parsed.rawText);
  const resumeSkillSet = new Set(resumeSkills.map((s) => s.canonical));

  const jdSkills = hasJd
    ? extractSkillMentions(jdText)
    : track.priorityCategories
        .flatMap((cat) => COMPILED_SKILL_CLUSTERS.filter((c) => c.category === cat).slice(0, 3))
        .map((c) => ({ canonical: c.canonical, category: c.category, matchedAlias: c.aliases[0] }));

  // Deduplicate JD skills and attach hiring priority + section evidence.
  const jdSkillMap = new Map();
  for (const s of jdSkills) {
    if (jdSkillMap.has(s.canonical)) continue;
    const cluster = COMPILED_SKILL_CLUSTERS.find((c) => c.canonical === s.canonical);
    const priorityInfo = hasJd && cluster
      ? inferJdSkillPriority(jdText, cluster)
      : { priority: 'Medium', weight: 2, label: 'Track Core' };

    const inExperience = parsed.allBullets.some((b) =>
      cluster?.matchers.some((re) => re.test(b.text)),
    );
    const inSkillsSection = parsed.skills.some((sk) =>
      cluster?.matchers.some((re) => re.test(sk)),
    );

    jdSkillMap.set(s.canonical, {
      skill: s.canonical,
      category: s.category,
      ...priorityInfo,
      matched: resumeSkillSet.has(s.canonical),
      inExperience,
      inSkillsSection,
    });
  }

  const allEvaluatedSkills = [...jdSkillMap.values()];
  const priorityOrder = { High: 0, Medium: 1, Low: 2 };
  const matchedSkills = allEvaluatedSkills
    .filter((s) => s.matched)
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  const missingSkills = allEvaluatedSkills
    .filter((s) => !s.matched)
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .map((s) => ({
      ...s,
      suggestion: `If you have hands-on exposure to ${s.skill}, add it to your Technical Skills section and reference a concrete project or workflow where you applied it.`,
    }));

  // Weighted skill coverage
  const totalWeight = allEvaluatedSkills.reduce((sum, s) => sum + s.weight, 0);
  const matchedWeight = matchedSkills.reduce((sum, s) => sum + s.weight, 0);
  const skillCoverageScore = totalWeight > 0
    ? Math.round((matchedWeight / totalWeight) * 100)
    : Math.min(90, resumeSkills.length * 9);

  // Contextual semantic similarity (weighted sections)
  let semanticScore = 72;
  if (hasJd) {
    const expText = parsed.allBullets.map((b) => b.text).join(' ');
    const expSim = computeCosineSimilarity(expText || parsed.rawText, jdText);
    const fullSim = computeCosineSimilarity(parsed.rawText, jdText);
    const summarySim = computeCosineSimilarity(parsed.summary, jdText);
    const trackSignalHits = track.trackSignals.filter((sig) =>
      parsed.rawText.toLowerCase().includes(sig),
    ).length;
    const trackBonus = Math.min(14, trackSignalHits * 2.5);
    const rawSemantic = (expSim * 0.55 + fullSim * 0.35 + summarySim * 0.1) * 155 + trackBonus;
    semanticScore = Math.max(18, Math.min(98, Math.round(rawSemantic)));
  } else {
    const trackHits = track.trackSignals.filter((sig) =>
      parsed.rawText.toLowerCase().includes(sig),
    ).length;
    semanticScore = Math.min(94, Math.round(45 + trackHits * 7 + Math.min(20, resumeSkills.length * 2)));
  }

  // Experience years alignment
  const requiredYears = hasJd ? parseRequiredYearsFromJd(jdText) : null;
  let experienceScore = 82;
  let experienceAlignmentNote = `${parsed.totalYearsExperience || 0} yrs detected`;
  if (requiredYears !== null) {
    if (parsed.totalYearsExperience >= requiredYears) {
      experienceScore = 96;
      experienceAlignmentNote = `${parsed.totalYearsExperience} yrs meets ${requiredYears}+ yr target`;
    } else if (parsed.totalYearsExperience >= requiredYears * 0.7) {
      experienceScore = 78;
      experienceAlignmentNote = `${parsed.totalYearsExperience} yrs vs ${requiredYears}+ yr target (close fit via projects)`;
    } else {
      experienceScore = Math.max(42, Math.round((parsed.totalYearsExperience / Math.max(1, requiredYears)) * 85));
      experienceAlignmentNote = `${parsed.totalYearsExperience} yrs vs ${requiredYears}+ yr target (highlight scope & ownership)`;
    }
  } else if (parsed.experience.length === 0 && parsed.projects.length > 0) {
    experienceScore = 68;
    experienceAlignmentNote = 'Project-heavy / entry-level profile';
  }

  // Overall Role-Fit Score weighted by Career Track
  const atsScore = atsAudit?.atsScore ?? 75;
  const impactScore = atsAudit?.checks.find((c) => c.id === 'impact')?.score ?? 70;
  const w = track.weights;
  const overallFitScore = Math.round(
    atsScore * w.ats +
      semanticScore * w.semantic +
      skillCoverageScore * w.skills +
      impactScore * w.impact +
      experienceScore * w.experience,
  );

  // Career Track Radar comparison (Candidate vs Top-10% Track Benchmark)
  const candidateRadar = {
    'Technical Depth': Math.min(98, Math.round(skillCoverageScore * 0.65 + Math.min(35, resumeSkills.length * 2.8))),
    'Quantified Impact': impactScore,
    'ATS Structure': atsScore,
    'Domain Alignment': semanticScore,
    'Ownership & Scale': Math.min(96, Math.round(experienceScore * 0.5 + (atsAudit?.metrics?.strongVerbPct || 60) * 0.5)),
    'Clarity & Conciseness': atsAudit?.checks.find((c) => c.id === 'readability')?.score ?? 75,
  };

  const evidenceHighlights = hasJd ? buildEvidenceHighlights(parsed, jdText) : [];

  // Extra resume skills not explicitly in JD (value-add differentiators)
  const bonusSkills = resumeSkills
    .filter((s) => !jdSkillMap.has(s.canonical))
    .map((s) => ({ skill: s.canonical, category: s.category, kind: s.kind }));

  const technicalSkills = resumeSkills.filter((s) => s.kind === 'technical');
  const nonTechnicalSkills = resumeSkills.filter((s) => s.kind === 'non_technical');

  return {
    track,
    hasJd,
    overallFitScore,
    semanticScore,
    skillCoverageScore,
    experienceScore,
    experienceAlignmentNote,
    requiredYears,
    matchedSkills,
    missingSkills,
    bonusSkills,
    allResumeSkills: resumeSkills,
    technicalSkills,
    nonTechnicalSkills,
    candidateRadar,
    benchmarkRadar: track.benchmarkRadar,
    evidenceHighlights,
  };
}
