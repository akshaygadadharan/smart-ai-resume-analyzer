import { STRONG_ACTION_VERBS, WEAK_PHRASES } from './taxonomies.mjs';

const METRIC_RE = /(\d+(?:\.\d+)?%|\$\s*\d[\d,.]*[kmbKMB]?|\b\d[\d,.]*\s*(?:x|ms|s|sec|seconds|mins|hours|days|users|customers|requests|req\/s|rps|gb|tb|mb|k|m|million|billion)\b)/i;

const VERB_UPGRADE_MAP = [
  { match: /^(?:responsible for|tasked with|duties included)\s+/i, replacements: ['Spearheaded', 'Architected', 'Owned'] },
  { match: /^(?:worked on|helped with|helped to|assisted in|assisted with|participated in|involved in)\s+/i, replacements: ['Engineered', 'Delivered', 'Collaborated to build'] },
  { match: /^(?:handled|dealt with|managed|maintained)\s+/i, replacements: ['Streamlined', 'Optimized', 'Orchestrated'] },
  { match: /^(?:added|made|did|created|wrote|built|used)\s+/i, replacements: ['Engineered', 'Designed', 'Implemented'] },
  { match: /^(?:improved|fixed|updated)\s+/i, replacements: ['Accelerated', 'Resolved', 'Modernized'] },
];

function stripWeakOpener(text) {
  let cleaned = text.trim();
  for (const { match } of VERB_UPGRADE_MAP) {
    cleaned = cleaned.replace(match, '');
  }
  cleaned = cleaned.replace(/^(?:to\s+|the\s+)/i, '').trim();
  if (cleaned.length > 1) {
    cleaned = cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
  }
  return cleaned;
}

function detectBulletDomain(text, trackId) {
  const lower = text.toLowerCase();
  if (/(ui|frontend|react|vue|angular|css|component|dashboard|page|dark mode|accessibility)/i.test(lower)) return 'frontend';
  if (/(api|backend|endpoint|microservice|database|sql|mongodb|postgres|redis|server|queue)/i.test(lower)) return 'backend';
  if (/(bug|fix|test|qa|regression|ci\/cd|deploy|pipeline|release|docker|kubernetes)/i.test(lower)) return 'reliability';
  if (/(security|siem|vulnerability|cve|owasp|iam|incident|audit|threat)/i.test(lower)) return 'security';
  if (/(data|etl|model|analytics|forecast|ab test|a\/b|tableau|power bi|pandas|sql)/i.test(lower)) return 'data';
  if (/(budget|dcf|valuation|ebitda|fp&a|forecast|margin|p&l|variance)/i.test(lower)) return 'finance';
  if (/(seo|campaign|roas|cac|funnel|crm|hubspot|conversion|acquisition)/i.test(lower)) return 'marketing';
  if (/(standup|stakeholder|roadmap|okr|sprint|mentor|cross-functional|team)/i.test(lower)) return 'leadership';
  return trackId === 'cybersecurity'
    ? 'security'
    : trackId === 'data_analytics'
      ? 'data'
      : trackId === 'finance_consulting'
        ? 'finance'
        : trackId === 'growth_marketing'
          ? 'marketing'
          : 'general';
}

function pickUpgradedVerb(text, domain, style) {
  const lower = text.toLowerCase();
  for (const { match, replacements } of VERB_UPGRADE_MAP) {
    if (match.test(lower)) {
      if (style === 'leadership') return replacements[0];
      if (style === 'ats') return replacements[1];
      return replacements[2] || replacements[0];
    }
  }
  const byDomain = {
    frontend: { metric: 'Engineered', leadership: 'Owned', ats: 'Developed' },
    backend: { metric: 'Architected', leadership: 'Scaled', ats: 'Implemented' },
    reliability: { metric: 'Resolved', leadership: 'Automated', ats: 'Hardened' },
    security: { metric: 'Mitigated', leadership: 'Secured', ats: 'Audited' },
    data: { metric: 'Modeled', leadership: 'Pioneered', ats: 'Automated' },
    finance: { metric: 'Forecasted', leadership: 'Directed', ats: 'Analyzed' },
    marketing: { metric: 'Accelerated', leadership: 'Championed', ats: 'Optimized' },
    leadership: { metric: 'Drove', leadership: 'Spearheaded', ats: 'Coordinated' },
    general: { metric: 'Delivered', leadership: 'Spearheaded', ats: 'Executed' },
  };
  return (byDomain[domain] || byDomain.general)[style] || 'Delivered';
}

function normalizeClauseAfterVerb(body) {
  let s = stripWeakOpener(body);
  s = s.replace(/^(building|creating|developing|managing|analyzing|designing|testing|deploying)\b/i, (m) => {
    const map = {
      building: 'end-to-end delivery of',
      creating: 'creation of',
      developing: 'development of',
      managing: 'execution of',
      analyzing: 'analysis of',
      designing: 'design of',
      testing: 'automated testing for',
      deploying: 'production deployment of',
    };
    return map[m.toLowerCase()] || m;
  });
  return s.replace(/[.]+$/, '');
}

const PLACEHOLDER_TOKEN_RE = /\[[^\]]+\]/g;
const METRIC_PLACEHOLDER_RE = /\[[^\]]*(?:%|x|n|\$|hrs|ms|k|m|9\d)[^\]]*\]/i;

export function scoreBullet(bulletText) {
  const trimmed = String(bulletText || '').trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const lower = trimmed.toLowerCase();
  const firstWord = lower.replace(/[^a-z-]/g, ' ').trim().split(/\s+/)[0];

  // Ignore unverified bracketed metric placeholders ([X%], [N+], [99%]) during baseline scoring
  const scrubbedForMetrics = trimmed.replace(PLACEHOLDER_TOKEN_RE, '');

  const hasStrongVerb = STRONG_ACTION_VERBS.has(firstWord);
  const hasWeakPhrase = WEAK_PHRASES.some((p) => lower.includes(p));
  const hasMetric = METRIC_RE.test(scrubbedForMetrics);
  const hasOutcomeClause = /\b(resulting in|reducing|increasing|improving|saving|cutting|boosting|achieving|enabling|slashing|lifting|uncovering|sustaining|scaling|for\s+\d|by\s+\d)\b/i.test(trimmed);
  const goodLength = words.length >= 10 && words.length <= 30;

  let score = 35;
  if (hasStrongVerb) score += 22;
  if (!hasWeakPhrase) score += 10;
  if (hasMetric) score += 23;
  if (hasOutcomeClause) score += 10;
  if (goodLength) score += 8;
  if (words.length < 7) score -= 14;
  if (words.length > 36) score -= 10;

  const finalScore = Math.max(15, Math.min(100, score));
  const issues = [];
  if (!hasStrongVerb || hasWeakPhrase) issues.push('Weak or passive opening verb');
  if (!hasMetric) issues.push('Missing quantifiable metric (%, $, latency, scale)');
  if (!hasOutcomeClause) issues.push('Unclear business or user outcome');
  if (words.length < 8) issues.push('Too vague — add technical context');
  if (words.length > 34) issues.push('Too wordy — trim to 1–2 crisp lines');

  return {
    score: finalScore,
    tier: finalScore >= 78 ? 'Strong' : finalScore >= 55 ? 'Moderate' : 'Weak',
    flags: { hasStrongVerb, hasWeakPhrase, hasMetric, hasOutcomeClause, goodLength },
    wordCount: words.length,
    issues,
  };
}

function deterministicVariantIndex(text, modulo) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash % modulo;
}

function buildOutcomeByDomain(domain, hasMetric, seedText = '') {
  if (hasMetric) return { metricTail: '', leadTail: '' };
  const variant = deterministicVariantIndex(seedText, 2);
  const tails = {
    frontend: [
      {
        metricTail: ', improving UI load speed by [X%] and boosting task completion across [N+] sessions',
        leadTail: ', standardizing reusable component contracts and cutting UI defects by [X%]',
      },
      {
        metricTail: ', lifting Core Web Vitals (LCP) by [X%] for [N+] monthly active users',
        leadTail: ', partnering with Design to streamline accessibility (WCAG) and cut regressions by [X%]',
      },
    ],
    backend: [
      {
        metricTail: ', cutting p95 API latency by [X%] while supporting [N+] concurrent requests',
        leadTail: ', enforcing strict API contracts and sustaining [99.9%] service availability',
      },
      {
        metricTail: ', reducing database query overhead by [X%] across [N+] daily transactions',
        leadTail: ', driving modular service boundaries that accelerated team feature velocity by [X%]',
      },
    ],
    reliability: [
      {
        metricTail: ', reducing production bug escape rate by [X%] and speeding up release cycles by [Y%]',
        leadTail: ', automating regression suites and saving [N hrs/wk] in manual QA',
      },
      {
        metricTail: ', slashing mean time to resolution (MTTR) by [X%] across [N] services',
        leadTail: ', instituting automated CI/CD quality gates with [99.9%] deployment reliability',
      },
    ],
    security: [
      {
        metricTail: ', reducing critical vulnerability exposure by [X%] and cutting triage time by [Y%]',
        leadTail: ', enforcing least-privilege controls across [N] production workloads',
      },
      {
        metricTail: ', automating threat detection to lower alert noise by [X%] across [N+] endpoints',
        leadTail: ', aligning engineering teams on OWASP remediation and SOC 2 compliance readiness',
      },
    ],
    data: [
      {
        metricTail: ', improving forecast accuracy by [X%] and automating [N hrs/wk] of manual reporting',
        leadTail: ', establishing automated data-quality SLAs across [N+] daily records',
      },
      {
        metricTail: ', uncovering [$Xk] in revenue lift through controlled experimentation across [N+] users',
        leadTail: ', unifying executive KPI definitions across [N] cross-functional product squads',
      },
    ],
    finance: [
      {
        metricTail: ', uncovering [$Xk] in margin optimization and cutting close cycle time by [X%]',
        leadTail: ', aligning executive leadership on quarterly variance and EBITDA targets',
      },
      {
        metricTail: ', improving forecast precision to [99%] across [$XM] in annual operating spend',
        leadTail: ', automating board reporting workflows and saving [N hrs/mo] of analyst capacity',
      },
    ],
    marketing: [
      {
        metricTail: ', lifting qualified funnel conversion by [X%] and improving ROAS by [Y%]',
        leadTail: ', partnering with Sales to expand qualified pipeline velocity by [X%]',
      },
      {
        metricTail: ', reducing customer acquisition cost (CAC) by [X%] across [N+] monthly leads',
        leadTail: ', scaling multi-channel attribution and lifecycle automation for [N+] accounts',
      },
    ],
    leadership: [
      {
        metricTail: ', lifting sprint predictability by [X%] across [N] cross-functional stakeholders',
        leadTail: ', unblocking delivery dependencies and accelerating milestone velocity by [X%]',
      },
      {
        metricTail: ', mentoring [N] team members and delivering [$XM] roadmap impact ahead of schedule',
        leadTail: ', establishing quarterly OKR alignment across Product, Design, and Engineering',
      },
    ],
    general: [
      {
        metricTail: ', reducing turnaround time by [X%] and delivering measurable outcomes for [N+] users',
        leadTail: ', owning end-to-end execution and lifting delivery throughput by [X%]',
      },
      {
        metricTail: ', cutting manual effort by [N hrs/wk] while maintaining [99%] quality compliance',
        leadTail: ', driving cross-team adoption and measurable operational efficiency by [X%]',
      },
    ],
  };
  const choices = tails[domain] || tails.general;
  return choices[variant];
}

export function generateBulletRewrites(bulletText, jdKeywords = [], trackId = 'software_dev') {
  const analysis = scoreBullet(bulletText);
  const domain = detectBulletDomain(bulletText, trackId);
  const coreBody = normalizeClauseAfterVerb(bulletText);
  const unusedKeywords = jdKeywords.filter((kw) => !bulletText.toLowerCase().includes(kw.toLowerCase()));
  const keywordHint = unusedKeywords.slice(0, 2).join(' and ');

  const metricVerb = pickUpgradedVerb(bulletText, domain, 'metric');
  const leadVerb = pickUpgradedVerb(bulletText, domain, 'leadership');
  const atsVerb = pickUpgradedVerb(bulletText, domain, 'ats');
  const { metricTail, leadTail } = buildOutcomeByDomain(domain, analysis.flags.hasMetric, bulletText);

  const metricDriven = `${metricVerb} ${coreBody}${metricTail}.`;
  const leadershipOwned = `${leadVerb} ${coreBody}${leadTail || ', mentoring peers and driving cross-team adoption'}.`;
  const atsBoosted = keywordHint
    ? `${atsVerb} ${coreBody} using ${keywordHint}${analysis.flags.hasMetric ? '' : ', reducing cycle time by [X%]'}.`
    : `${atsVerb} ${coreBody}${analysis.flags.hasMetric ? '' : ', automating core workflows to save [X hrs/wk]'}.`;

  const candidates = [
    { style: 'Metric-Driven', badge: 'High Impact', text: metricDriven },
    { style: 'Ownership & Leadership', badge: 'Senior Signal', text: leadershipOwned },
    { style: 'ATS Keyword-Aligned', badge: 'Role-Fit Boost', text: atsBoosted },
  ].map((rw) => {
    // Evaluate projectedScore consistently by resolving metric placeholder tokens ([X%], [99%], [N+]) uniformly
    const previewFilled = METRIC_PLACEHOLDER_RE.test(rw.text)
      ? rw.text.replace(PLACEHOLDER_TOKEN_RE, '25%')
      : rw.text;
    const projected = scoreBullet(previewFilled);
    return {
      ...rw,
      projectedScore: projected.score,
      scoreDelta: projected.score - analysis.score,
    };
  });

  return {
    original: bulletText,
    analysis,
    rewrites: candidates,
  };
}

export function analyzeAllBullets(parsed, matchResult) {
  const missingKeywords = (matchResult?.missingSkills || []).map((m) => m.skill);
  const matchedKeywords = (matchResult?.matchedSkills || []).map((m) => m.skill);
  const jdHints = [...missingKeywords.slice(0, 3), ...matchedKeywords.slice(0, 2)];
  const trackId = matchResult?.track?.id || 'software_dev';

  const items = parsed.allBullets.map((b) => {
    const result = generateBulletRewrites(b.text, jdHints, trackId);
    return {
      id: b.id,
      section: b.section,
      entryTitle: b.entryTitle,
      ...result,
    };
  });

  const avgScore = items.length
    ? Math.round(items.reduce((s, item) => s + item.analysis.score, 0) / items.length)
    : 0;
  const weakCount = items.filter((i) => i.analysis.tier === 'Weak').length;
  const strongCount = items.filter((i) => i.analysis.tier === 'Strong').length;

  return {
    averageBulletScore: avgScore,
    totalBullets: items.length,
    strongCount,
    weakCount,
    items,
  };
}
