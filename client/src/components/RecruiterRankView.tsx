import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Columns, Download, EyeOff, ShieldAlert, ShieldCheck, Trophy, Upload, Users } from 'lucide-react';
import type { CareerTrack, RankedCandidate, SampleJobDescription, SampleResume } from '../types/resume';
import { fetchWorkspaceState, persistWorkspaceShortlist, rankResumesBatch, type SavedShortlist } from '../api/client';
import { buildRankingsCsv, downloadTextFile } from '../utils/exportReport';

interface RecruiterRankViewProps {
  jdText: string;
  trackId: string;
  tracks: CareerTrack[];
  sampleResumes: SampleResume[];
  sampleJds?: SampleJobDescription[];
}

export function RecruiterRankView({
  jdText,
  trackId,
  tracks,
  sampleResumes,
  sampleJds = [],
}: RecruiterRankViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [includeSamples, setIncludeSamples] = useState(true);
  const [blindMode, setBlindMode] = useState(false);
  const [localJd, setLocalJd] = useState(jdText);
  const [localTrack, setLocalTrack] = useState(trackId);
  const [jdDirty, setJdDirty] = useState(false);
  const [ranked, setRanked] = useState<RankedCandidate[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [shortlists, setShortlists] = useState<SavedShortlist[]>([]);
  const [shortlistStatus, setShortlistStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!jdDirty) {
      setLocalJd(jdText);
      setLocalTrack(trackId);
    }
  }, [jdText, trackId, jdDirty]);

  useEffect(() => {
    let active = true;
    void fetchWorkspaceState().then((ws) => {
      if (active && ws?.shortlists) setShortlists(ws.shortlists);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveShortlist = async () => {
    if (ranked.length === 0) return;
    const trackLabel = tracks.find((t) => t.id === localTrack)?.label || localTrack;
    const name = `${trackLabel} (${ranked.length} candidates)`;
    const updated = await persistWorkspaceShortlist({ name, trackId: localTrack, ranked });
    if (updated) {
      setShortlists(updated);
      setShortlistStatus('Saved to server workspace');
    } else {
      setShortlists((prev) => [
        ...prev,
        { id: `local-${Date.now()}`, name, createdAt: new Date().toISOString(), trackId: localTrack, ranked },
      ]);
      setShortlistStatus('Saved for this session');
    }
    setTimeout(() => setShortlistStatus(''), 2500);
  };

  const handleRunRanking = async () => {
    setError('');
    setLoading(true);
    try {
      const textCandidates = includeSamples
        ? sampleResumes.map((s) => ({ id: s.id, fileName: s.fileName, rawText: s.text }))
        : [];
      if (files.length === 0 && textCandidates.length === 0) {
        setError('Upload resume files or enable sample candidate pool to compare.');
        return;
      }
      const res = await rankResumesBatch({
        files,
        textCandidates,
        jdText: localJd,
        trackId: localTrack,
        blindMode,
      });
      setRanked(res.ranked);
      if (res.ranked.length >= 2) {
        setCompareIds([res.ranked[0].id, res.ranked[1].id]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ranking failed');
    } finally {
      setLoading(false);
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const compared = compareIds
    .map((id) => ranked.find((r) => r.id === id))
    .filter((x): x is RankedCandidate => Boolean(x));

  return (
    <div className="stack-md">
      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <Users size={18} color="var(--accent)" />
              Candidate–Recruiter Multi-Resume Ranking
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
              Upload multiple PDF/DOCX/TXT resumes or compare the built-in candidate cohort side-by-side against one Job Description.
            </p>
          </div>
          <div className="row-gap">
            <select
              aria-label="Ranking Career Track"
              className="select"
              style={{ width: 'auto' }}
              value={localTrack}
              onChange={(e) => setLocalTrack(e.target.value)}
            >
              {tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={handleRunRanking}
            >
              <Trophy size={15} />
              {loading ? 'Ranking...' : 'Rank Candidates'}
            </button>
          </div>
        </div>

        <div className="grid-2">
          <div className="stack-sm">
            <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              Batch Upload Resumes (PDF, DOCX, TXT, MD):
            </label>
            <div className="row-gap">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const list = Array.from(e.target.files || []);
                  setFiles((prev) => [...prev, ...list]);
                  e.target.value = '';
                }}
              />
              <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} /> Add Resume Files ({files.length} selected)
              </button>
              {files.length > 0 && (
                <button type="button" className="btn btn-sm" onClick={() => setFiles([])}>
                  Clear Files
                </button>
              )}
              <label className="row-gap" style={{ fontSize: '0.82rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeSamples}
                  onChange={(e) => setIncludeSamples(e.target.checked)}
                />
                Include {sampleResumes.length} sample candidates
              </label>
              <label className="row-gap" style={{ fontSize: '0.82rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={blindMode}
                  onChange={(e) => setBlindMode(e.target.checked)}
                />
                <EyeOff size={13} /> Blind Hiring Mode (Redact PII)
              </label>
            </div>
            {files.length > 0 && (
              <div className="chip-wrap">
                {files.map((f, i) => (
                  <span key={`${f.name}-${i}`} className="pill pill-accent">
                    {f.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="stack-sm">
            <div className="row-between">
              <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Target Job Description for Batch Shortlisting:
              </label>
              <div className="row-gap">
                {sampleJds.length > 0 && (
                  <select
                    aria-label="Load Sample JD for Ranking"
                    className="select"
                    style={{ width: 'auto', maxWidth: 220, padding: '4px 8px', fontSize: '0.76rem' }}
                    value={sampleJds.find((j) => j.text === localJd)?.id || ''}
                    onChange={(e) => {
                      const picked = sampleJds.find((j) => j.id === e.target.value);
                      if (picked) {
                        setLocalJd(picked.text);
                        setLocalTrack(picked.track);
                        setJdDirty(true);
                      }
                    }}
                  >
                    <option value="">Sample JD...</option>
                    {sampleJds.map((jd) => (
                      <option key={jd.id} value={jd.id}>
                        {jd.label}
                      </option>
                    ))}
                  </select>
                )}
                {jdDirty && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setLocalJd(jdText);
                      setLocalTrack(trackId);
                      setJdDirty(false);
                    }}
                  >
                    Sync Intake JD
                  </button>
                )}
              </div>
            </div>
            <textarea
              aria-label="Recruiter JD"
              className="textarea"
              style={{ minHeight: 110 }}
              value={localJd}
              onChange={(e) => {
                setLocalJd(e.target.value);
                setJdDirty(true);
              }}
              placeholder="Paste target job description here, or pick a Sample JD above..."
            />
            {!localJd.trim() && (
              <div className="dim" style={{ fontSize: '0.76rem' }}>
                Note: JD is currently empty — ranking will benchmark candidates against selected Career Track core skills.
              </div>
            )}
          </div>
        </div>

        {error && <div className="banner-error">{error}</div>}
        {shortlists.length > 0 && (
          <div className="chip-wrap" style={{ marginTop: 4 }}>
            <span className="dim" style={{ fontSize: '0.78rem', alignSelf: 'center' }}>Saved Shortlists:</span>
            {shortlists.map((sl) => (
              <button
                key={sl.id}
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setRanked(sl.ranked);
                  setLocalTrack(sl.trackId);
                  if (sl.ranked.length >= 2) setCompareIds([sl.ranked[0].id, sl.ranked[1].id]);
                }}
              >
                {sl.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {ranked.length > 0 && (
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              Shortlist Leaderboard ({ranked.length} Candidates)
            </h3>
            <div className="row-gap">
              {shortlistStatus && <span className="pill pill-green">{shortlistStatus}</span>}
              <button type="button" className="btn btn-sm btn-teal" onClick={handleSaveShortlist}>
                <BookmarkPlus size={14} /> Save Shortlist
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => downloadTextFile('candidate-rankings.csv', buildRankingsCsv(ranked), 'text/csv;charset=utf-8')}
              >
                <Download size={14} /> Export CSV
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Candidate</th>
                  <th>Tier</th>
                  <th>Overall Fit</th>
                  <th>ATS</th>
                  <th>Skill Match</th>
                  <th>Impact</th>
                  <th>Security</th>
                  <th>Top High-Priority Gaps</th>
                  <th>Compare</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((r) => (
                  <tr key={r.id}>
                    <td><strong>#{r.rank}</strong></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.candidateName}</div>
                      <div className="dim" style={{ fontSize: '0.75rem' }}>
                        {r.yearsExperience} yrs · {r.fileName}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`pill ${
                          r.tier === 'Strong Shortlist'
                            ? 'pill-green'
                            : r.tier === 'Review'
                              ? 'pill-amber'
                              : 'pill-red'
                        }`}
                      >
                        {r.tier}
                      </span>
                    </td>
                    <td><strong>{r.overallFitScore}</strong></td>
                    <td>{r.atsScore}</td>
                    <td>{r.skillCoverageScore}%</td>
                    <td>{r.impactScore}</td>
                    <td>
                      <span className={`pill ${r.securityStatus === 'clean' ? 'pill-green' : 'pill-red'}`}>
                        {r.securityStatus === 'clean' ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
                        {r.securityStatus === 'clean' ? 'Clean' : `${r.securityRisk} Risk`}
                      </span>
                    </td>
                    <td style={{ maxWidth: 240 }}>
                      {r.missingHighPriority.length ? (
                        <span className="muted" style={{ fontSize: '0.8rem' }}>
                          {r.missingHighPriority.slice(0, 4).join(', ')}
                        </span>
                      ) : (
                        <span className="pill pill-green">No high-priority gaps</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${compareIds.includes(r.id) ? 'btn-primary' : ''}`}
                        onClick={() => toggleCompare(r.id)}
                      >
                        {compareIds.includes(r.id) ? 'Selected' : 'Compare'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {compared.length === 2 && (
        <div className="card stack-sm">
          <h3 className="card-title">
            <Columns size={17} color="var(--teal)" />
            Side-by-Side Candidate Comparison
          </h3>
          <div className="grid-2">
            {compared.map((c) => (
              <div
                key={c.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: 14,
                  background: 'var(--bg-elevated)',
                }}
              >
                <div className="row-between" style={{ marginBottom: 8 }}>
                  <strong>#{c.rank} {c.candidateName}</strong>
                  <span className="pill pill-accent">Fit: {c.overallFitScore}/100</span>
                </div>
                <div className="muted" style={{ fontSize: '0.82rem', marginBottom: 8 }}>
                  ATS: {c.atsScore} · Semantic: {c.semanticScore} · Skills: {c.skillCoverageScore}% · Impact: {c.impactScore} · Exp: {c.yearsExperience} yrs
                </div>
                <div style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                  <strong>Matched Skills ({c.matchedSkills.length}):</strong>{' '}
                  {c.matchedSkills.slice(0, 8).join(', ') || 'None'}
                </div>
                <div style={{ fontSize: '0.8rem', marginBottom: 6 }}>
                  <strong>Missing Gaps ({c.missingAll.length}):</strong>{' '}
                  {c.missingAll.slice(0, 6).join(', ') || 'None'}
                </div>
                {c.topBullet && (
                  <div className="dim" style={{ fontSize: '0.78rem' }}>
                    <strong>Standout Bullet:</strong> {c.topBullet}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
