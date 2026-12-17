function extractTargetRoleFromJd(jdText = '', trackLabel = 'Target Role') {
  const safeJd = typeof jdText === 'string' ? jdText : String(jdText ?? '');
  const firstLines = safeJd
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  for (const line of firstLines) {
    const cleaned = line.replace(/^(job\s*title|role|position)\s*:\s*/i, '').trim();
    if (cleaned.length >= 4 && cleaned.length <= 65 && !/about\s+us|overview|we\s+are/i.test(cleaned)) {
      return cleaned;
    }
  }
  return trackLabel;
}

function extractCompanyFromJd(jdText = '') {
  const safeJd = typeof jdText === 'string' ? jdText : String(jdText ?? '');
  const m = safeJd.match(/(?:at|join|company\s*:)\s+([A-Z][A-Za-z0-9&.\s]{1,28})(?=\s+(?:is|we|to|as)|[.,\n]|$)/);
  return m ? m[1].trim() : 'your engineering team';
}

export function generateSummariesAndCoverLetter(parsed, matchResult, jdText = '', tone = 'confident') {
  const candidateName = parsed.contact.name && parsed.contact.name !== 'Candidate'
    ? parsed.contact.name
    : 'Candidate';
  const trackLabel = matchResult.track.label;
  const targetRole = extractTargetRoleFromJd(jdText, trackLabel);
  const company = extractCompanyFromJd(jdText);
  const yrs = parsed.totalYearsExperience > 0 ? `${parsed.totalYearsExperience}+ years of` : 'hands-on';

  const topMatched = matchResult.matchedSkills.slice(0, 5).map((s) => s.skill);
  const topStrengthsText = topMatched.length
    ? topMatched.join(', ')
    : parsed.skills.slice(0, 5).join(', ') || trackLabel;

  const standoutBullet =
    parsed.allBullets.find((b) => /\d+%|\$\d|\d+x/i.test(b.text))?.text ||
    parsed.allBullets[0]?.text ||
    'delivering resilient, user-centric technical initiatives end to end';

  const gapToBridge = matchResult.missingSkills[0]?.skill;

  const summaries = [
    {
      id: 'concise-ats',
      title: 'ATS-Optimized Summary',
      text: `${trackLabel} specialist with ${yrs} experience in ${topStrengthsText}. Proven track record of ${standoutBullet.charAt(0).toLowerCase() + standoutBullet.slice(1).replace(/\.$/, '')}. Focused on driving measurable reliability, velocity, and business impact for ${targetRole} teams.`,
    },
    {
      id: 'impact-led',
      title: 'Impact-First Executive Summary',
      text: `Results-oriented ${targetRole} candidate combining deep expertise across ${topStrengthsText} with a bias for quantifiable outcomes. Recently distinguished by: "${standoutBullet.replace(/\.$/, '')}". Ready to scale core capabilities and collaborate cross-functionally at ${company}.`,
    },
    {
      id: 'growth-pivot',
      title: 'Adaptable / Growth-Oriented Summary',
      text: `Builder and problem-solver bringing ${yrs} applied background in ${topStrengthsText}. Demonstrated ability to ship production solutions quickly while rapidly ramping on emerging ecosystems${gapToBridge ? ` including ${gapToBridge}` : ''}.`,
    },
  ];

  const openerByTone = {
    confident: `I am writing to express my strong interest in the ${targetRole} opportunity at ${company}. With ${yrs} practical experience across ${topStrengthsText}, I bring a proven ability to turn ambiguous requirements into measurable production impact.`,
    collaborative: `I am excited to apply for the ${targetRole} role at ${company}. Throughout my work in ${trackLabel}, I have loved partnering across product, design, and engineering teams while building with ${topStrengthsText}.`,
    technical: `I am applying for the ${targetRole} position at ${company}, where my hands-on engineering depth in ${topStrengthsText} aligns directly with your technical roadmap and architectural priorities.`,
  };

  const recentRole = parsed.experience[0];
  const recentProject = parsed.projects[0];
  const contextLine = recentRole
    ? `Most recently as ${recentRole.title}${recentRole.organization ? ` at ${recentRole.organization}` : ''}, I ${standoutBullet.charAt(0).toLowerCase() + standoutBullet.slice(1).replace(/\.$/, '')}.`
    : recentProject
      ? `In my project "${recentProject.title}", I ${standoutBullet.charAt(0).toLowerCase() + standoutBullet.slice(1).replace(/\.$/, '')}.`
      : `In my recent technical work, I ${standoutBullet.charAt(0).toLowerCase() + standoutBullet.slice(1).replace(/\.$/, '')}.`;

  const secondBullet = parsed.allBullets[1]?.text;
  const secondSentence = secondBullet
    ? ` Additionally, I ${secondBullet.charAt(0).toLowerCase() + secondBullet.slice(1).replace(/\.$/, '')}.`
    : '';

  const bridgeParagraph = gapToBridge
    ? `Your job description emphasizes ${matchResult.missingSkills
        .slice(0, 3)
        .map((s) => s.skill)
        .join(', ')}. While my core production focus has centered on ${topMatched.slice(0, 3).join(', ') || topStrengthsText}, my strong architectural fundamentals allow me to ramp rapidly on ${gapToBridge} and contribute meaningfully within my first 30 days.`
    : `My background covers the core competencies outlined in your role specification—especially ${topStrengthsText}—enabling immediate contribution to your team's delivery goals.`;

  const coverLetter = [
    `Dear Hiring Team at ${company},`,
    '',
    openerByTone[tone] || openerByTone.confident,
    '',
    `${contextLine}${secondSentence}`,
    '',
    bridgeParagraph,
    '',
    `Thank you for considering my application. I welcome the opportunity to discuss how my background in ${topStrengthsText} can accelerate your roadmap as ${targetRole}.`,
    '',
    `Sincerely,`,
    candidateName,
    [parsed.contact.email, parsed.contact.phone, parsed.contact.linkedin].filter(Boolean).join(' | '),
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');

  return {
    targetRole,
    company,
    tone,
    summaries,
    coverLetter,
  };
}

export function generateInterviewQuestions(parsed, matchResult) {
  const questions = [];
  const trackLabel = matchResult.track.label;

  // 1. Project / Experience Deep-Dive Questions grounded in actual resume items
  const focusItems = [
    ...parsed.projects.slice(0, 2).map((p) => ({ kind: 'Project', title: p.title, bullet: p.bullets[0] || '' })),
    ...parsed.experience.slice(0, 2).map((e) => ({
      kind: 'Experience',
      title: e.organization ? `${e.title} at ${e.organization}` : e.title,
      bullet: e.bullets[0] || '',
    })),
  ].slice(0, 3);

  focusItems.forEach((item, idx) => {
    questions.push({
      id: `q-proj-${idx}`,
      category: 'Project Deep-Dive',
      difficulty: 'Medium-Hard',
      sourceAnchor: `${item.kind}: ${item.title}`,
      question: `Walk me through the architecture and key trade-offs you made in "${item.title}"${item.bullet ? `—specifically around: "${item.bullet.slice(0, 95)}${item.bullet.length > 95 ? '...' : ''}"` : ''}. What would you redesign at 10x scale?`,
      intent: 'Verifies authentic hands-on ownership, architectural judgment, and bottleneck awareness.',
      starFramework: [
        'Situation: State the baseline constraint, traffic/data scale, and business objective.',
        'Task: Clarify your specific architectural or technical ownership.',
        'Action: Explain 2–3 concrete design choices and why alternatives were rejected.',
        'Result: Cite measurable latency, reliability, cost, or accuracy gains—plus one 10x-scale improvement.',
      ],
      expectedKeywords: matchResult.matchedSkills.slice(0, 4).map((s) => s.skill),
    });
  });

  // 2. Skill-Gap Probe Questions derived from highest-priority missing skills
  matchResult.missingSkills.slice(0, 3).forEach((gap, idx) => {
    questions.push({
      id: `q-gap-${idx}`,
      category: 'Skill-Gap Probe',
      difficulty: gap.priority === 'High' ? 'Hard' : 'Medium',
      sourceAnchor: `Missing ${gap.priority}-Priority Skill: ${gap.skill}`,
      question: `This ${trackLabel} role relies heavily on ${gap.skill}. How do your existing foundations transfer to ${gap.skill}, and how would you approach debugging or designing a production workflow using it?`,
      intent: `Assesses whether the candidate can bridge the ${gap.skill} gap quickly via adjacent principles.`,
      starFramework: [
        `Bridge from Strength: Connect ${matchResult.matchedSkills[0]?.skill || 'your core stack'} concepts directly to ${gap.skill}.`,
        'Mental Model: Explain core primitives, failure modes, and observability/security checks.',
        'Ramp Plan: Describe a concrete 2-week learning or prototyping milestone.',
      ],
      expectedKeywords: [gap.skill, ...(matchResult.matchedSkills.slice(0, 2).map((s) => s.skill))],
    });
  });

  // 3. Track-Specific Behavioral & Systems Questions
  const trackQuestions = {
    software_dev: {
      question: 'Tell me about a time a production deployment degraded performance or caused an outage. How did you isolate root cause, communicate impact, and prevent recurrence?',
      keywords: ['root cause', 'rollback', 'monitoring', 'latency', 'postmortem'],
    },
    cybersecurity: {
      question: 'Describe how you triage a suspected security incident across noisy telemetry. How do you balance containment speed against evidence preservation and business continuity?',
      keywords: ['triage', 'containment', 'siem', 'iam', 'remediation'],
    },
    data_analytics: {
      question: 'Tell me about a time stakeholders disagreed with your data analysis or model recommendation. How did you validate data quality and align the team on a decision?',
      keywords: ['baseline', 'validation', 'stakeholder', 'bias', 'metric'],
    },
    management: {
      question: 'Describe a situation where you had to cut scope or re-sequence a high-visibility roadmap under tight deadlines. How did you align engineering and executive stakeholders?',
      keywords: ['trade-off', 'roadmap', 'okr', 'stakeholder', 'velocity'],
    },
    cloud_devops: {
      question: 'Walk through how you design zero-downtime CI/CD and infrastructure-as-code rollouts with automated rollback triggers and SLO alerting.',
      keywords: ['canary', 'rollback', 'terraform', 'slo', 'observability'],
    },
    finance_consulting: {
      question: 'Describe a financial model or strategic recommendation you built where leadership challenged your core assumptions. How did you stress-test sensitivities and drive alignment?',
      keywords: ['sensitivity', 'margin', 'forecast', 'stakeholder', 'ebitda'],
    },
    growth_marketing: {
      question: 'Tell me about a growth campaign or funnel experiment that underperformed initially. How did you diagnose CAC/conversion bottlenecks and turn around ROI?',
      keywords: ['cac', 'ltv', 'conversion', 'experiment', 'attribution'],
    },
  };

  const trackPrompt = trackQuestions[matchResult.track.id] || trackQuestions.software_dev;
  questions.push({
    id: 'q-behavioral-track',
    category: 'Behavioral (STAR)',
    difficulty: 'Medium',
    sourceAnchor: `${trackLabel} Competency`,
    question: trackPrompt.question,
    intent: 'Evaluates incident ownership, stakeholder communication, and decision-making under pressure.',
    starFramework: [
      'Situation: Set context concisely (1–2 sentences).',
      'Task: Define the stakes and your accountability.',
      'Action: Detail concrete steps you took personally (avoid "we did everything").',
      'Result: Close with quantified impact and systemic process improvements.',
    ],
    expectedKeywords: trackPrompt.keywords,
  });

  return questions;
}

export function evaluatePracticeAnswer(questionObj, answerText = '') {
  const trimmed = String(answerText || '').trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const lower = trimmed.toLowerCase();

  const hasMetric = /(\d+%|\$\d|\b\d+\s*(?:ms|s|x|users|hrs|hours|days|k|m)\b)/i.test(trimmed);
  const hasSituation = /\b(when|during|at|in my|last|project|team|baseline|problem)\b/i.test(lower);
  const hasAction = /\b(i\s+(?:built|designed|led|implemented|migrated|analyzed|created|fixed|isolated|tested)|architected|implemented|resolved)\b/i.test(lower);
  const hasResult = /\b(result|reduced|increased|improved|saved|achieved|outcome|prevented|impact)\b/i.test(lower);

  const expected = questionObj?.expectedKeywords || [];
  const matchedKeywords = expected.filter((k) => lower.includes(k.toLowerCase()));

  let score = 20;
  if (words.length >= 45) score += 20;
  else if (words.length >= 20) score += 10;
  if (hasSituation) score += 12;
  if (hasAction) score += 18;
  if (hasResult) score += 15;
  if (hasMetric) score += 15;
  if (expected.length > 0) {
    score += Math.round((matchedKeywords.length / expected.length) * 15);
  }

  const finalScore = Math.min(100, score);
  const feedback = [];
  if (words.length < 40) feedback.push('Expand your answer with concrete technical steps (aim for 75–180 words).');
  if (!hasAction) feedback.push('Highlight personal ownership using active first-person verbs ("I designed...", "I isolated...").');
  if (!hasMetric) feedback.push('Add at least one quantified outcome (%, latency, scale, or time saved).');
  if (!hasResult) feedback.push('End with the measurable result and lesson learned.');
  if (expected.length > 0 && matchedKeywords.length < expected.length) {
    const missed = expected.filter((k) => !matchedKeywords.includes(k));
    feedback.push(`Consider weaving in key concepts: ${missed.join(', ')}.`);
  }

  return {
    score: finalScore,
    wordCount: words.length,
    starCoverage: { situation: hasSituation, action: hasAction, result: hasResult, metric: hasMetric },
    matchedKeywords,
    feedback: feedback.length ? feedback : ['Strong, well-structured STAR response with concrete evidence!'],
  };
}

export function generateRampUpPlan(parsed, matchResult) {
  const trackLabel = matchResult.track.label;
  const strengths = matchResult.matchedSkills.slice(0, 3).map((s) => s.skill);
  const topGaps = matchResult.missingSkills.slice(0, 3).map((g) => g.skill);
  const strengthText = strengths.length ? strengths.join(', ') : `${trackLabel} fundamentals`;

  return [
    {
      phase: 'Days 1–30',
      focus: 'Discovery, Quick Wins & Priority Gap Ramp',
      goals: [
        `Map existing systems, stakeholders, and delivery KPIs using core strengths in ${strengthText}.`,
        topGaps[0]
          ? `Close priority skill gap (${topGaps[0]}) via targeted sandbox prototype and team documentation review.`
          : `Ship one low-risk, high-visibility improvement to validate end-to-end deployment & review workflows.`,
        `Establish baseline observability/quality benchmarks aligned with ${trackLabel} standards.`,
      ],
    },
    {
      phase: 'Days 31–60',
      focus: 'Independent Ownership & Cross-Team Delivery',
      goals: [
        `Own a full feature, model, audit, or roadmap deliverable from spec to measurable production outcome.`,
        topGaps[1]
          ? `Apply ${topGaps[1]} directly inside a production sprint with peer architecture review.`
          : `Lead cross-functional refinement with partner squads to remove recurring delivery bottlenecks.`,
        `Document runbooks, test coverage, and repeatable metrics tied to core JD objectives.`,
      ],
    },
    {
      phase: 'Days 61–90',
      focus: 'Scale, Optimization & Multiplier Impact',
      goals: [
        `Drive measurable ROI improvements (latency, cost, conversion, risk reduction, or forecast accuracy).`,
        topGaps[2]
          ? `Standardize best practices around ${topGaps[2]} and present findings to engineering/business leadership.`
          : `Mentor teammates on ${strengths[0] || trackLabel} patterns and co-own next-quarter roadmap planning.`,
        `Deliver a 90-day impact retrospective comparing Day-1 baselines against shipped results.`,
      ],
    },
  ];
}
