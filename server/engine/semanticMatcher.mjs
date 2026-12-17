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

// Compute BM25-saturated TF cosine similarity across precomputed token frequency maps.
function computeCosineFromFreq(freqA, freqB) {
  if (!freqA || !freqB || freqA.size === 0 || freqB.size === 0) return 0;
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

function computeCosineSimilarity(textA, textB) {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  return computeCosineFromFreq(termFrequencies(tokensA), termFrequencies(tokensB));
}

export function extractSkillMentions(text) {
  const found = [];
  const rawText = String(text || '');
  for (const cluster of COMPILED_SKILL_CLUSTERS) {
    let matchedAlias = null;
    for (let i = 0; i < cluster.matchers.length; i += 1) {
      if (cluster.matchers[i].test(rawText)) {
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
  const safeJd = typeof jdText === 'string' ? jdText : String(jdText ?? '');
  const lines = safeJd.split(/\n+/);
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

export function parseRequiredYearsFromJd(jdText) {
  const safeJd = typeof jdText === 'string' ? jdText : String(jdText ?? '');
  const patterns = [
    /(\d{1,2})\+?\s*(?:(?:-|–|—|to)\s*\d{1,2}\+?\s*)?(?:years?|yrs?)\s+(?:of\s+)?(?:[a-z-]+\s+){0,2}?experience\b/gi,
    /\b(?:minimum|at\s+least)\s+(?:of\s+)?(\d{1,2})\+?\s*(?:years?|yrs?)\b/gi,
    /(\d{1,2})\+\s*(?:years?|yrs?)\s+(?:in|with|building|leading|developing|working)\b/gi,
  ];
  const nums = [];
  for (const re of patterns) {
    for (const m of safeJd.matchAll(re)) {
      const n = Number.parseInt(m[1], 10);
      if (n >= 0 && n <= 25) nums.push(n);
    }
  }
  return nums.length ? Math.min(...nums) : null;
}

function buildEvidenceHighlights(parsed, jdText) {
  const safeJd = typeof jdText === 'string' ? jdText : String(jdText ?? '');
  let jdLines = safeJd
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*\d.)\s]+/, '').trim())
    .filter(Boolean);

  // If JD is a single paragraph (or dense semicolon block), split into clauses/sentences
  if (jdLines.length <= 2 && jdLines.some((l) => l.length > 110)) {
    jdLines = jdLines.flatMap((l) =>
      l.length > 110 ? l.split(/(?<=[.;])\s+/).map((s) => s.trim()) : [l],
    );
  }

  jdLines = jdLines.filter((l) => l.length >= 8 || extractSkillMentions(l).length > 0);

  // Precompute bullet/summary token frequencies and skills once before iterating JD clauses
  const rawUnits = [
    ...(parsed.summary ? [{ section: 'Summary', text: parsed.summary }] : []),
    ...parsed.allBullets.map((b) => ({ section: `${b.section} (${b.entryTitle})`, text: b.text })),
  ];
  const precomputedUnits = rawUnits.map((unit) => ({
    section: unit.section,
    text: unit.text,
    freq: termFrequencies(tokenize(unit.text)),
    skills: new Set(extractSkillMentions(unit.text).map((s) => s.canonical)),
  }));

  const evidence = [];
  for (const jdLine of jdLines.slice(0, 12)) {
    let bestMatch = null;
    let bestScore = 0;
    const jdFreq = termFrequencies(tokenize(jdLine));
    const jdSkills = extractSkillMentions(jdLine).map((s) => s.canonical);

    for (const unit of precomputedUnits) {
      const cos = computeCosineFromFreq(jdFreq, unit.freq);
      let skillOverlap = 0;
      for (const s of jdSkills) {
        if (unit.skills.has(s)) skillOverlap += 1;
      }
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
  const safeJdText = typeof jdText === 'string' ? jdText : String(jdText ?? '');
  const trimmedJd = safeJdText.trim();
  const track = CAREER_TRACKS[trackId] || CAREER_TRACKS.software_dev;
  const jdExtractedMentions = trimmedJd ? extractSkillMentions(trimmedJd) : [];
  const hasJd = trimmedJd.length >= 12 || jdExtractedMentions.length > 0;

  const resumeSkills = extractSkillMentions(parsed.rawText);
  const resumeSkillSet = new Set(resumeSkills.map((s) => s.canonical));

  const jdSkills = hasJd
    ? jdExtractedMentions
    : track.priorityCategories
        .flatMap((cat) => COMPILED_SKILL_CLUSTERS.filter((c) => c.category === cat).slice(0, 3))
        .map((c) => ({ canonical: c.canonical, category: c.category, matchedAlias: c.aliases[0] }));

  // Deduplicate JD skills and attach hiring priority + section evidence.
  const jdSkillMap = new Map();
  for (const s of jdSkills) {
    if (jdSkillMap.has(s.canonical)) continue;
    const cluster = COMPILED_SKILL_CLUSTERS.find((c) => c.canonical === s.canonical);
    const priorityInfo = hasJd && cluster
      ? inferJdSkillPriority(safeJdText, cluster)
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
    : hasJd
      ? Math.min(82, Math.max(15, Math.round(computeCosineSimilarity(parsed.rawText, trimmedJd) * 165)))
      : Math.min(90, resumeSkills.length * 9);

  // Contextual semantic similarity (weighted sections)
  let semanticScore = 72;
  if (hasJd) {
    const expText = parsed.allBullets.map((b) => b.text).join(' ');
    const expSim = computeCosineSimilarity(expText || parsed.rawText, safeJdText);
    const fullSim = computeCosineSimilarity(parsed.rawText, safeJdText);
    const summarySim = computeCosineSimilarity(parsed.summary, safeJdText);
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
  const requiredYears = hasJd ? parseRequiredYearsFromJd(safeJdText) : null;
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

  const evidenceHighlights = hasJd ? buildEvidenceHighlights(parsed, safeJdText) : [];

  // Extra resume skills not explicitly in JD (value-add differentiators)
  const bonusSkills = resumeSkills
    .filter((s) => !jdSkillMap.has(s.canonical))
    .map((s) => ({ skill: s.canonical, category: s.category, kind: s.kind }));

  const technicalSkills = resumeSkills.filter((s) => s.kind === 'technical');
  const nonTechnicalSkills = resumeSkills.filter((s) => s.kind === 'non_technical');

  // Section-by-section skill density heatmap (Summary, Skills, Experience, Projects)
  const expTextAll = parsed.experience.map((e) => `${e.title} ${e.bullets.join(' ')}`).join(' ');
  const projTextAll = parsed.projects.map((p) => `${p.title} ${p.bullets.join(' ')}`).join(' ');
  const summaryText = parsed.summary || '';
  const skillsText = parsed.skills.join(', ');

  const countClusterHits = (text, cluster) => {
    if (!text || !cluster) return 0;
    const matchers = cluster.globalMatchers || cluster.matchers;
    const seenOffsets = new Set();
    for (const rawRe of matchers) {
      const re = rawRe.global
        ? new RegExp(rawRe.source, rawRe.flags)
        : new RegExp(rawRe.source, `${rawRe.flags}g`);
      for (const m of text.matchAll(re)) {
        if (typeof m.index === 'number') seenOffsets.add(m.index);
      }
    }
    return seenOffsets.size;
  };

  const heatmapCandidates = [
    ...matchedSkills.slice(0, 8).map((s) => ({ skill: s.skill, status: 'matched' })),
    ...missingSkills.slice(0, 4).map((s) => ({ skill: s.skill, status: 'missing' })),
    ...bonusSkills.slice(0, 3).map((s) => ({ skill: s.skill, status: 'bonus' })),
  ];

  const skillHeatmap = heatmapCandidates.map((item) => {
    const cluster = COMPILED_SKILL_CLUSTERS.find((c) => c.canonical === item.skill);
    const summaryHits = countClusterHits(summaryText, cluster);
    const skillsHits = countClusterHits(skillsText, cluster);
    const experienceHits = countClusterHits(expTextAll, cluster);
    const projectsHits = countClusterHits(projTextAll, cluster);
    return {
      skill: item.skill,
      status: item.status,
      summaryHits,
      skillsHits,
      experienceHits,
      projectsHits,
      totalHits: summaryHits + skillsHits + experienceHits + projectsHits,
    };
  });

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
    skillHeatmap,
    candidateRadar,
    benchmarkRadar: track.benchmarkRadar,
    evidenceHighlights,
  };
}
