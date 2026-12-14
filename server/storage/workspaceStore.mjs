import fs from 'node:fs';
import path from 'node:path';

const MAX_REVISIONS = 50;
const MAX_SHORTLISTS = 20;

export function createWorkspaceStore(filePath) {
  const dir = path.dirname(filePath);

  function readState() {
    try {
      if (!fs.existsSync(filePath)) {
        return { revisions: [], shortlists: [] };
      }
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return {
        revisions: Array.isArray(parsed?.revisions) ? parsed.revisions.slice(-MAX_REVISIONS) : [],
        shortlists: Array.isArray(parsed?.shortlists) ? parsed.shortlists.slice(-MAX_SHORTLISTS) : [],
      };
    } catch {
      return { revisions: [], shortlists: [] };
    }
  }

  function writeState(state) {
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  }

  return {
    getAll() {
      return readState();
    },

    addRevision(revision) {
      const state = readState();
      const next = {
        ...revision,
        id: revision.id || `rev-${Date.now()}`,
        versionLabel: revision.versionLabel || `v${state.revisions.length + 1}`,
      };
      state.revisions = [...state.revisions.slice(-(MAX_REVISIONS - 1)), next];
      writeState(state);
      return state.revisions;
    },

    clearRevisions() {
      const state = readState();
      state.revisions = [];
      writeState(state);
      return [];
    },

    saveShortlist(shortlist) {
      const state = readState();
      const entry = {
        id: shortlist.id || `shortlist-${Date.now()}`,
        name: shortlist.name || `Shortlist ${new Date().toLocaleDateString()}`,
        createdAt: new Date().toISOString(),
        trackId: shortlist.trackId || 'software_dev',
        ranked: Array.isArray(shortlist.ranked) ? shortlist.ranked.slice(0, 25) : [],
      };
      state.shortlists = [...state.shortlists.slice(-(MAX_SHORTLISTS - 1)), entry];
      writeState(state);
      return state.shortlists;
    },
  };
}
