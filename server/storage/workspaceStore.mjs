import fs from 'node:fs';
import path from 'node:path';

const MAX_REVISIONS = 50;
const MAX_SHORTLISTS = 20;

function createValidationError(message) {
  const err = new Error(message);
  err.code = 'INVALID_WORKSPACE_PAYLOAD';
  err.status = 400;
  return err;
}

function clampScore(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function sanitizeString(val, fallback = '', maxLen = 500) {
  if (val === undefined || val === null) return fallback;
  return String(val).slice(0, maxLen);
}

export function sanitizeRevision(raw, fallbackIndex = 1) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw createValidationError('Revision must be a JSON object.');
  }
  const hasFit = Number.isFinite(Number(raw.overallFitScore));
  const hasAts = Number.isFinite(Number(raw.atsScore));
  if (!hasFit && !hasAts) {
    throw createValidationError('Revision requires numeric overallFitScore or atsScore.');
  }

  const createdAtRaw = sanitizeString(raw.createdAt, '', 64);
  const createdAt = createdAtRaw && !Number.isNaN(Date.parse(createdAtRaw))
    ? createdAtRaw
    : new Date().toISOString();

  return {
    id: sanitizeString(raw.id, `rev-${Date.now()}`, 80),
    versionLabel: sanitizeString(raw.versionLabel, `v${fallbackIndex}`, 32),
    createdAt,
    note: sanitizeString(raw.note, 'Saved revision', 240),
    trackLabel: sanitizeString(raw.trackLabel, 'General', 80),
    overallFitScore: clampScore(raw.overallFitScore, 0),
    atsScore: clampScore(raw.atsScore, 0),
    semanticScore: clampScore(raw.semanticScore, 0),
    skillCoverageScore: clampScore(raw.skillCoverageScore, 0),
    impactScore: clampScore(raw.impactScore, 0),
    wordCount: Math.max(0, Math.min(50000, Math.round(Number(raw.wordCount) || 0))),
    resumeText: sanitizeString(raw.resumeText, '', 100000),
  };
}

function sanitizeRankedCandidate(c, idx) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  return {
    rank: Math.max(1, Math.min(100, Math.round(Number(c.rank) || idx + 1))),
    tier: sanitizeString(c.tier, 'Review', 40),
    id: sanitizeString(c.id, `cand-${idx + 1}`, 80),
    fileName: sanitizeString(c.fileName, `Candidate_${idx + 1}`, 160),
    candidateName: sanitizeString(c.candidateName, `Candidate ${idx + 1}`, 120),
    email: sanitizeString(c.email, '', 160),
    yearsExperience: Math.max(0, Math.min(60, Number(c.yearsExperience) || 0)),
    wordCount: Math.max(0, Math.min(50000, Math.round(Number(c.wordCount) || 0))),
    overallFitScore: clampScore(c.overallFitScore, 0),
    atsScore: clampScore(c.atsScore, 0),
    semanticScore: clampScore(c.semanticScore, 0),
    skillCoverageScore: clampScore(c.skillCoverageScore, 0),
    impactScore: clampScore(c.impactScore, 0),
    experienceScore: clampScore(c.experienceScore, 0),
    matchedSkills: Array.isArray(c.matchedSkills) ? c.matchedSkills.slice(0, 40).map((s) => sanitizeString(s, '', 60)) : [],
    missingHighPriority: Array.isArray(c.missingHighPriority) ? c.missingHighPriority.slice(0, 40).map((s) => sanitizeString(s, '', 60)) : [],
    missingAll: Array.isArray(c.missingAll) ? c.missingAll.slice(0, 40).map((s) => sanitizeString(s, '', 60)) : [],
    bonusSkills: Array.isArray(c.bonusSkills) ? c.bonusSkills.slice(0, 20).map((s) => sanitizeString(s, '', 60)) : [],
    topBullet: sanitizeString(c.topBullet, '', 500),
    hazardCount: Math.max(0, Math.min(100, Math.round(Number(c.hazardCount) || 0))),
    summary: sanitizeString(c.summary, '', 1000),
    securityStatus: sanitizeString(c.securityStatus, 'clean', 24),
    securityRisk: sanitizeString(c.securityRisk, 'Low', 24),
  };
}

export function sanitizeShortlist(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.ranked)) {
    throw createValidationError('Shortlist requires a ranked array.');
  }
  const ranked = raw.ranked
    .slice(0, 15)
    .map((c, idx) => sanitizeRankedCandidate(c, idx))
    .filter(Boolean);

  return {
    id: sanitizeString(raw.id, `shortlist-${Date.now()}`, 80),
    name: sanitizeString(raw.name, `Shortlist ${new Date().toLocaleDateString()}`, 140),
    createdAt: new Date().toISOString(),
    trackId: sanitizeString(raw.trackId, 'software_dev', 60),
    ranked,
  };
}

export function createWorkspaceStore(filePath) {
  const dir = path.dirname(filePath);
  let writeChain = Promise.resolve();

  function readState() {
    try {
      if (!fs.existsSync(filePath)) {
        return { revisions: [], shortlists: [] };
      }
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const rawRevs = Array.isArray(parsed?.revisions) ? parsed.revisions.slice(-MAX_REVISIONS) : [];
      const rawShortlists = Array.isArray(parsed?.shortlists) ? parsed.shortlists.slice(-MAX_SHORTLISTS) : [];

      const revisions = [];
      for (let i = 0; i < rawRevs.length; i += 1) {
        try {
          revisions.push(sanitizeRevision(rawRevs[i], i + 1));
        } catch {
          // Drop malformed persisted records safely
        }
      }

      const shortlists = [];
      for (const s of rawShortlists) {
        try {
          shortlists.push(sanitizeShortlist(s));
        } catch {
          // Drop malformed persisted records safely
        }
      }

      return { revisions, shortlists };
    } catch {
      return { revisions: [], shortlists: [] };
    }
  }

  function makeTmpPath() {
    const uniqueSuffix = `${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
    return `${filePath}.${uniqueSuffix}.tmp`;
  }

  function writeStateSync(state) {
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = makeTmpPath();
    try {
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmpPath, filePath);
    } finally {
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }

  async function writeStateAsync(state) {
    await fs.promises.mkdir(dir, { recursive: true });
    const tmpPath = makeTmpPath();
    const retryableCodes = new Set(['EPERM', 'EBUSY', 'EACCES']);
    try {
      await fs.promises.writeFile(tmpPath, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
      const delays = [15, 35, 75];
      for (let attempt = 0; ; attempt += 1) {
        try {
          await fs.promises.rename(tmpPath, filePath);
          break;
        } catch (err) {
          if (attempt >= delays.length || !retryableCodes.has(err?.code)) {
            throw err;
          }
          await new Promise((r) => setTimeout(r, delays[attempt]));
        }
      }
    } finally {
      try {
        await fs.promises.unlink(tmpPath);
      } catch {
        // Ignore if already renamed or removed
      }
    }
  }

  function enqueueMutation(fn) {
    const next = writeChain.then(fn, fn);
    writeChain = next.catch(() => {});
    return next;
  }

  return {
    getAll() {
      return readState();
    },

    addRevision(revision) {
      const state = readState();
      const sanitized = sanitizeRevision(revision, state.revisions.length + 1);
      state.revisions = [...state.revisions.slice(-(MAX_REVISIONS - 1)), sanitized];
      writeStateSync(state);
      return state.revisions;
    },

    addRevisionAsync(revision) {
      return enqueueMutation(async () => {
        const state = readState();
        const sanitized = sanitizeRevision(revision, state.revisions.length + 1);
        state.revisions = [...state.revisions.slice(-(MAX_REVISIONS - 1)), sanitized];
        await writeStateAsync(state);
        return state.revisions;
      });
    },

    clearRevisions() {
      const state = readState();
      state.revisions = [];
      writeStateSync(state);
      return [];
    },

    clearRevisionsAsync() {
      return enqueueMutation(async () => {
        const state = readState();
        state.revisions = [];
        await writeStateAsync(state);
        return [];
      });
    },

    saveShortlist(shortlist) {
      const state = readState();
      const entry = sanitizeShortlist(shortlist);
      state.shortlists = [...state.shortlists.slice(-(MAX_SHORTLISTS - 1)), entry];
      writeStateSync(state);
      return state.shortlists;
    },

    saveShortlistAsync(shortlist) {
      return enqueueMutation(async () => {
        const state = readState();
        const entry = sanitizeShortlist(shortlist);
        state.shortlists = [...state.shortlists.slice(-(MAX_SHORTLISTS - 1)), entry];
        await writeStateAsync(state);
        return state.shortlists;
      });
    },
  };
}
