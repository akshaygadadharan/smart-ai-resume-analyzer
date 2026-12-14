import type {
  AnswerEvaluation,
  BulletRewriteOption,
  CareerStudioData,
  CareerTrack,
  FullAnalysisReport,
  InterviewQuestion,
  LlmConfig,
  ParsedResume,
  RankedCandidate,
  ResumeRevision,
  SampleJobDescription,
  SampleResume,
} from '../types/resume';
import {
  offlineAnalyzeResume,
  offlineEvaluatePracticeAnswer,
  offlineFetchSamples,
  offlineParseFile,
  offlineRankResumesBatch,
  offlineRegenerateBullet,
  offlineRegenerateStudio,
} from './offlineEngine';

const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
const isStaticHost =
  typeof window !== 'undefined' &&
  (isFileProtocol || window.location.hostname.endsWith('.github.io'));
const API_BASE = isFileProtocol ? 'http://127.0.0.1:5175' : '';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchSamples(): Promise<{
  tracks: CareerTrack[];
  resumes: SampleResume[];
  jobDescriptions: SampleJobDescription[];
}> {
  if (isStaticHost) {
    return offlineFetchSamples();
  }
  try {
    return await requestJson('/api/samples');
  } catch {
    return offlineFetchSamples();
  }
}

export async function parseUploadedFile(file: File): Promise<{ parsed: ParsedResume }> {
  const lower = file.name.toLowerCase();
  if (isStaticHost && !lower.endsWith('.pdf')) {
    return offlineParseFile(file);
  }
  if (isStaticHost && lower.endsWith('.pdf') && !isFileProtocol) {
    return offlineParseFile(file);
  }
  try {
    const form = new FormData();
    form.append('file', file);
    return await requestJson('/api/parse', { method: 'POST', body: form });
  } catch {
    return offlineParseFile(file);
  }
}

export async function analyzeResume(payload: {
  resumeText: string;
  fileName: string;
  format: string;
  pageCount: number;
  jdText: string;
  trackId: string;
  redactPii?: boolean;
  llmConfig: LlmConfig | null;
}): Promise<FullAnalysisReport> {
  if (isStaticHost) {
    return offlineAnalyzeResume(payload);
  }
  try {
    return await requestJson('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return offlineAnalyzeResume(payload);
  }
}

export async function regenerateBullet(payload: {
  bulletText: string;
  jdKeywords: string[];
  trackId: string;
  llmConfig: LlmConfig | null;
}) {
  if (isStaticHost) {
    return offlineRegenerateBullet(payload);
  }
  try {
    return await requestJson<{ rewrites: BulletRewriteOption[] }>(
      '/api/rewrite-bullet',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    );
  } catch {
    return offlineRegenerateBullet(payload);
  }
}

export async function regenerateStudio(payload: {
  resumeText: string;
  jdText: string;
  trackId: string;
  tone: string;
  llmConfig: LlmConfig | null;
}): Promise<{ studio: CareerStudioData }> {
  if (isStaticHost) {
    return offlineRegenerateStudio(payload);
  }
  try {
    return await requestJson('/api/generate-studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    return offlineRegenerateStudio(payload);
  }
}

export async function evaluatePracticeAnswer(
  question: InterviewQuestion,
  answerText: string,
): Promise<{ evaluation: AnswerEvaluation }> {
  if (isStaticHost) {
    return offlineEvaluatePracticeAnswer(question, answerText);
  }
  try {
    return await requestJson('/api/evaluate-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, answerText }),
    });
  } catch {
    return offlineEvaluatePracticeAnswer(question, answerText);
  }
}

export async function rankResumesBatch(payload: {
  files: File[];
  textCandidates: { id: string; fileName: string; rawText: string }[];
  jdText: string;
  trackId: string;
  blindMode?: boolean;
}): Promise<{ ranked: RankedCandidate[]; totalCandidates: number }> {
  const hasPdf = payload.files.some((f) => /\.pdf$/i.test(f.name));
  if (isStaticHost && (!hasPdf || !isFileProtocol)) {
    return offlineRankResumesBatch(payload);
  }
  try {
    const form = new FormData();
    form.append('jdText', payload.jdText);
    form.append('trackId', payload.trackId);
    form.append('blindMode', String(Boolean(payload.blindMode)));
    form.append('candidatesJson', JSON.stringify(payload.textCandidates));
    for (const f of payload.files) {
      form.append('files', f);
    }
    return await requestJson('/api/rank', { method: 'POST', body: form });
  } catch {
    return offlineRankResumesBatch(payload);
  }
}

export interface SavedShortlist {
  id: string;
  name: string;
  createdAt: string;
  trackId: string;
  ranked: RankedCandidate[];
}

export async function fetchWorkspaceState(): Promise<{
  revisions: ResumeRevision[];
  shortlists: SavedShortlist[];
} | null> {
  if (isStaticHost) return null;
  try {
    return await requestJson('/api/workspace');
  } catch {
    return null;
  }
}

export async function persistWorkspaceRevision(revision: ResumeRevision): Promise<ResumeRevision[] | null> {
  if (isStaticHost) return null;
  try {
    const res = await requestJson<{ revisions: ResumeRevision[] }>('/api/workspace/revisions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision }),
    });
    return res.revisions;
  } catch {
    return null;
  }
}

export async function clearWorkspaceRevisions(): Promise<void> {
  if (isStaticHost) return;
  try {
    await requestJson('/api/workspace/revisions', { method: 'DELETE' });
  } catch {
    // Ignore offline clear errors
  }
}

export async function persistWorkspaceShortlist(shortlist: {
  name: string;
  trackId: string;
  ranked: RankedCandidate[];
}): Promise<SavedShortlist[] | null> {
  if (isStaticHost) return null;
  try {
    const res = await requestJson<{ shortlists: SavedShortlist[] }>('/api/workspace/shortlists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shortlist }),
    });
    return res.shortlists;
  } catch {
    return null;
  }
}
