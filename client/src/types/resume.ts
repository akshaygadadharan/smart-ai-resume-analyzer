export interface CareerTrack {
  id: string;
  label: string;
  description: string;
  weights: Record<string, number>;
  benchmarkRadar: Record<string, number>;
  priorityCategories: string[];
  recommendedCerts: string[];
  trackSignals: string[];
}

export interface SampleResume {
  id: string;
  label: string;
  track: string;
  fileName: string;
  text: string;
}

export interface SampleJobDescription {
  id: string;
  label: string;
  track: string;
  text: string;
}

export interface ParsedEntry {
  title: string;
  organization: string;
  dateRange: string;
  bullets: string[];
}

export interface ParsedBullet {
  id: string;
  section: string;
  entryTitle: string;
  text: string;
}

export interface LayoutHazard {
  severity: 'warn' | 'fail';
  title: string;
  detail: string;
}

export interface ParsedResume {
  format: string;
  fileName: string;
  pageCount: number;
  wordCount: number;
  charCount: number;
  rawText: string;
  atsPlainText: string;
  detectedSectionOrder: string[];
  contact: {
    name: string;
    email: string;
    phone: string;
    linkedin: string;
    github: string;
    portfolio: string;
    location: string;
  };
  summary: string;
  skills: string[];
  experience: ParsedEntry[];
  projects: ParsedEntry[];
  education: string[];
  certifications: string[];
  awards: string[];
  allBullets: ParsedBullet[];
  totalYearsExperience: number;
  layoutHazards: LayoutHazard[];
}

export interface AtsCheck {
  id: string;
  category: string;
  score: number;
  weight: number;
  status: 'pass' | 'warn' | 'fail';
  summary: string;
}

export interface FixChecklistItem {
  id: string;
  priority: 'High' | 'Medium' | 'Low';
  impactPoints: number;
  title: string;
  section: string;
  instruction: string;
}

export interface AtsAudit {
  atsScore: number;
  checks: AtsCheck[];
  readability: { score: number; avgWordsPerLine: number; label: string };
  metrics: {
    wordCount: number;
    bulletCount: number;
    strongVerbCount: number;
    strongVerbPct: number;
    metricBulletCount: number;
    metricPct: number;
    weakPhraseCount: number;
    longBulletCount: number;
    detectedCliches: string[];
    pronounCount: number;
  };
  layoutHazards: LayoutHazard[];
  fixChecklist: FixChecklistItem[];
}

export interface SkillEval {
  skill: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  weight: number;
  label: string;
  matched: boolean;
  inExperience?: boolean;
  inSkillsSection?: boolean;
  suggestion?: string;
}

export interface EvidenceHighlight {
  jdRequirement: string;
  matchedSection: string | null;
  matchedSnippet: string | null;
  matchStrength: 'Strong' | 'Partial' | 'Gap';
  confidence: number;
}

export interface MatchResult {
  track: CareerTrack;
  hasJd: boolean;
  overallFitScore: number;
  semanticScore: number;
  skillCoverageScore: number;
  experienceScore: number;
  experienceAlignmentNote: string;
  requiredYears: number | null;
  matchedSkills: SkillEval[];
  missingSkills: SkillEval[];
  bonusSkills: { skill: string; category: string; kind?: 'technical' | 'non_technical' }[];
  allResumeSkills: {
    canonical: string;
    category: string;
    kind: 'technical' | 'non_technical';
    matchedAlias: string;
  }[];
  technicalSkills: {
    canonical: string;
    category: string;
    kind: 'technical' | 'non_technical';
    matchedAlias: string;
  }[];
  nonTechnicalSkills: {
    canonical: string;
    category: string;
    kind: 'technical' | 'non_technical';
    matchedAlias: string;
  }[];
  skillHeatmap?: {
    skill: string;
    status: 'matched' | 'missing' | 'bonus';
    summaryHits: number;
    skillsHits: number;
    experienceHits: number;
    projectsHits: number;
    totalHits: number;
  }[];
  candidateRadar: Record<string, number>;
  benchmarkRadar: Record<string, number>;
  evidenceHighlights: EvidenceHighlight[];
}

export interface BulletRewriteOption {
  style: string;
  badge: string;
  text: string;
  projectedScore?: number;
  scoreDelta?: number;
}

export interface BulletAnalysisItem {
  id: string;
  section: string;
  entryTitle: string;
  original: string;
  analysis: {
    score: number;
    tier: 'Strong' | 'Moderate' | 'Weak';
    flags: {
      hasStrongVerb: boolean;
      hasWeakPhrase: boolean;
      hasMetric: boolean;
      hasOutcomeClause: boolean;
      goodLength: boolean;
    };
    wordCount: number;
    issues: string[];
  };
  rewrites: BulletRewriteOption[];
}

export interface BulletSummary {
  averageBulletScore: number;
  totalBullets: number;
  strongCount: number;
  weakCount: number;
  items: BulletAnalysisItem[];
}

export interface SummaryVariant {
  id: string;
  title: string;
  text: string;
}

export interface CareerStudioData {
  targetRole: string;
  company: string;
  tone: string;
  summaries: SummaryVariant[];
  coverLetter: string;
  aiEnhanced?: boolean;
}

export interface InterviewQuestion {
  id: string;
  category: string;
  difficulty: string;
  sourceAnchor: string;
  question: string;
  intent: string;
  starFramework: string[];
  expectedKeywords: string[];
}

export interface AnswerEvaluation {
  score: number;
  wordCount: number;
  starCoverage: {
    situation: boolean;
    action: boolean;
    result: boolean;
    metric: boolean;
  };
  matchedKeywords: string[];
  feedback: string[];
}

export interface SecurityFinding {
  type: string;
  severity: 'High' | 'Medium' | 'Low';
  snippet: string;
  explanation: string;
}

export interface SecurityReport {
  status: 'clean' | 'flagged';
  riskLevel: 'Low' | 'Medium' | 'High';
  invisibleCharCount: number;
  findings: SecurityFinding[];
}

export interface PrivacyRedaction {
  redactedCount: number;
  redactedFields: string[];
  redactedText: string;
}

export interface RampUpPhase {
  phase: string;
  focus: string;
  goals: string[];
}

export interface RecommendedRole {
  roleId: string;
  title: string;
  trackId: string;
  fitScore: number;
  levelLabel: string;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  reason: string;
}

export interface CourseRecommendation {
  skill: string;
  priority: string;
  category: string;
  title: string;
  provider: string;
  level: string;
  duration: string;
  cost: string;
  url: string;
}

export interface CompensationEstimate {
  trackLabel: string;
  readinessTier: string;
  minUsd: number;
  medianUsd: number;
  maxUsd: number;
  upsideWithGapClosureUsd: number;
  note: string;
}

export interface FullAnalysisReport {
  analyzedAt: string;
  aiEnhanced?: boolean;
  redactPii?: boolean;
  security: SecurityReport;
  privacy: PrivacyRedaction;
  parsed: ParsedResume;
  atsAudit: AtsAudit;
  match: MatchResult;
  bullets: BulletSummary;
  studio: CareerStudioData;
  interviewQuestions: InterviewQuestion[];
  rampUpPlan: RampUpPhase[];
  recommendedRoles: RecommendedRole[];
  recommendedCourses: CourseRecommendation[];
  compensationEstimate?: CompensationEstimate;
}

export interface RankedCandidate {
  rank: number;
  tier: 'Strong Shortlist' | 'Review' | 'Low Fit';
  id: string;
  fileName: string;
  candidateName: string;
  email: string;
  yearsExperience: number;
  wordCount: number;
  overallFitScore: number;
  atsScore: number;
  semanticScore: number;
  skillCoverageScore: number;
  impactScore: number;
  experienceScore: number;
  matchedSkills: string[];
  missingHighPriority: string[];
  missingAll: string[];
  bonusSkills: string[];
  topBullet: string;
  hazardCount: number;
  summary: string;
  securityStatus: 'clean' | 'flagged';
  securityRisk: 'Low' | 'Medium' | 'High';
  securityFindings: SecurityFinding[];
}

export interface ResumeRevision {
  id: string;
  versionLabel: string;
  createdAt: string;
  note: string;
  trackLabel: string;
  overallFitScore: number;
  atsScore: number;
  semanticScore: number;
  skillCoverageScore: number;
  impactScore: number;
  wordCount: number;
  resumeText: string;
}

export interface LlmConfig {
  provider: 'openai' | 'gemini' | 'ollama' | 'custom';
  apiKey: string;
  model: string;
  baseUrl?: string;
}
