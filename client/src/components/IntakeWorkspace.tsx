import React, { useRef, useState } from 'react';
import { FileText, Sparkles, Upload, CheckCircle2, AlertTriangle, Briefcase } from 'lucide-react';
import type {
  CareerTrack,
  ParsedResume,
  SampleJobDescription,
  SampleResume,
} from '../types/resume';

interface IntakeWorkspaceProps {
  resumeText: string;
  setResumeText: (v: string) => void;
  fileName: string;
  jdText: string;
  setJdText: (v: string) => void;
  trackId: string;
  setTrackId: (v: string) => void;
  tracks: CareerTrack[];
  sampleResumes: SampleResume[];
  sampleJds: SampleJobDescription[];
  parsedPreview: ParsedResume | null;
  jdDirty?: boolean;
  isLoading: boolean;
  onFileUpload: (file: File) => Promise<void>;
  onAnalyze: () => Promise<void>;
  onReanalyzeJd?: () => Promise<void>;
  onLoadSamplePair: (resumeId: string, jdId?: string) => void;
}

export function IntakeWorkspace({
  resumeText,
  setResumeText,
  fileName,
  jdText,
  setJdText,
  trackId,
  setTrackId,
  tracks,
  sampleResumes,
  sampleJds,
  parsedPreview,
  jdDirty = false,
  isLoading,
  onFileUpload,
  onAnalyze,
  onReanalyzeJd,
  onLoadSamplePair,
}: IntakeWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const selectedSampleJdId = sampleJds.find((j) => j.text === jdText)?.id || '';

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await onFileUpload(file);
  };

  return (
    <div className="stack-md">
      <div className="card">
        <div className="row-between">
          <div>
            <h2 className="card-title">
              <Sparkles size={18} color="var(--accent)" />
              Career Track & Quick-Start Samples
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Select your target career track to tailor evaluation weights, or load a realistic sample profile &amp; JD pair.
            </p>
          </div>
          <div className="row-gap" style={{ width: '100%' }}>
            <select
              aria-label="Target Career Track"
              className="select"
              style={{ flex: '1 1 220px', maxWidth: 300 }}
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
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
              disabled={isLoading || resumeText.trim().length < 20}
              onClick={onAnalyze}
            >
              <Sparkles size={16} />
              {isLoading ? 'Analyzing...' : 'Run Full AI Diagnostics'}
            </button>
          </div>
        </div>

        <div className="chip-wrap" style={{ marginTop: 12 }}>
          {sampleResumes.map((sr) => (
            <button
              key={sr.id}
              type="button"
              className="btn btn-sm"
              onClick={() => {
                const matchingJd = sampleJds.find((j) => j.track === sr.track)?.id;
                onLoadSamplePair(sr.id, matchingJd);
              }}
            >
              Load: {sr.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <FileText size={17} color="var(--teal)" />
              1. Candidate Resume ({fileName})
            </h3>
            <span className="pill pill-muted">
              {resumeText.trim() ? `${resumeText.trim().split(/\s+/).length} words` : 'Empty'}
            </span>
          </div>

          <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) await onFileUpload(f);
                e.target.value = '';
              }}
            />
            <Upload size={22} color="var(--accent)" />
            <div style={{ fontWeight: 600, marginTop: 6 }}>
              Drop PDF, DOCX, TXT, or MD resume here
            </div>
            <div className="dim" style={{ fontSize: '0.8rem', marginBottom: 10 }}>
              Extracts structured contact, summary, skills, experience, projects &amp; certifications
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Resume File
            </button>
          </div>

          <label className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
            Or paste / edit resume text directly:
          </label>
          <textarea
            aria-label="Resume Text"
            className="textarea"
            rows={12}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste resume content here..."
          />
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Briefcase size={17} color="var(--accent)" />
              2. Target Job Description (JD)
            </h3>
            <div className="row-gap">
              <select
                aria-label="Load Sample Job Description"
                className="select"
                style={{ width: 'auto', maxWidth: 250, padding: '6px 10px', fontSize: '0.8rem' }}
                value={selectedSampleJdId}
                onChange={(e) => {
                  const picked = sampleJds.find((j) => j.id === e.target.value);
                  if (picked) {
                    setJdText(picked.text);
                    setTrackId(picked.track);
                  }
                }}
              >
                <option value="">Insert Sample JD...</option>
                {sampleJds.map((jd) => (
                  <option key={jd.id} value={jd.id}>
                    {jd.label}
                  </option>
                ))}
              </select>
              {jdText.trim().length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setJdText('')}
                  title="Clear Job Description and evaluate against Career Track core benchmarks"
                >
                  Clear JD
                </button>
              )}
            </div>
          </div>

          <textarea
            aria-label="Target Job Description"
            className="textarea"
            style={{ minHeight: 335 }}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste target job description here for contextual semantic matching, skill gap priority ranking, cover letter synthesis, and tailored interview questions..."
          />
          <div className="row-between" style={{ fontSize: '0.78rem' }}>
            <span className="dim">
              {jdText.trim().length === 0
                ? 'Optional: Without a JD, scoring uses Career Track core skills. Press Ctrl + Enter to run.'
                : `JD Ready (${jdText.trim().split(/\s+/).length} words) · Press Ctrl + Enter to run diagnostics.`}
            </span>
            {jdDirty && onReanalyzeJd && (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={isLoading || resumeText.trim().length < 20}
                onClick={() => {
                  void onReanalyzeJd();
                }}
              >
                <Sparkles size={13} />
                {isLoading ? 'Updating...' : 'Apply JD & Update Scores'}
              </button>
            )}
          </div>
        </div>
      </div>

      {parsedPreview && (
        <div className="card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <h3 className="card-title" style={{ margin: 0 }}>
              <CheckCircle2 size={17} color="var(--green)" />
              Structured Parser Snapshot — What ATS Extracted
            </h3>
            <div className="row-gap">
              <span className="pill pill-accent">Format: {parsedPreview.format.toUpperCase()}</span>
              <span className="pill pill-muted">{parsedPreview.totalYearsExperience} yrs detected</span>
              <span className="pill pill-muted">{parsedPreview.allBullets.length} bullets</span>
            </div>
          </div>

          <div className="grid-4" style={{ marginBottom: 12 }}>
            <div className="kpi-card">
              <div className="kpi-label">Candidate</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>{parsedPreview.contact.name}</div>
              <div className="dim" style={{ fontSize: '0.78rem' }}>
                {parsedPreview.contact.email || 'No email detected'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Sections Found</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>
                {parsedPreview.detectedSectionOrder.length || 0} standard
              </div>
              <div className="dim" style={{ fontSize: '0.78rem' }}>
                {parsedPreview.detectedSectionOrder.join(', ') || 'None'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Parsed Entries</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>
                {parsedPreview.experience.length} roles · {parsedPreview.projects.length} projects
              </div>
              <div className="dim" style={{ fontSize: '0.78rem' }}>
                {parsedPreview.education.length} edu · {parsedPreview.certifications.length} certs
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Layout Hygiene</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>
                {parsedPreview.layoutHazards.length === 0 ? (
                  <span style={{ color: 'var(--green)' }}>Clean Parse</span>
                ) : (
                  <span style={{ color: 'var(--amber)' }}>
                    {parsedPreview.layoutHazards.length} Warning(s)
                  </span>
                )}
              </div>
              <div className="dim" style={{ fontSize: '0.78rem' }}>
                {parsedPreview.wordCount} words · ~{parsedPreview.pageCount} page(s)
              </div>
            </div>
          </div>

          {parsedPreview.layoutHazards.length > 0 && (
            <div className="stack-sm" style={{ marginBottom: 12 }}>
              {parsedPreview.layoutHazards.map((h, i) => (
                <div
                  key={i}
                  className="row-gap"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'var(--amber-soft)',
                    fontSize: '0.83rem',
                  }}
                >
                  <AlertTriangle size={15} color="var(--amber)" />
                  <strong>{h.title}:</strong>
                  <span>{h.detail}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid-2" style={{ marginTop: 8 }}>
            <div className="kpi-card">
              <div className="kpi-label" style={{ marginBottom: 6 }}>Extracted Education &amp; Certifications</div>
              <div style={{ fontSize: '0.83rem' }}>
                <strong>Education:</strong>{' '}
                {parsedPreview.education.length ? parsedPreview.education.join(' · ') : 'None detected'}
              </div>
              <div style={{ fontSize: '0.83rem', marginTop: 4 }}>
                <strong>Certifications:</strong>{' '}
                {parsedPreview.certifications.length ? parsedPreview.certifications.join(', ') : 'None detected'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label" style={{ marginBottom: 6 }}>Extracted Projects &amp; Core Skills</div>
              <div style={{ fontSize: '0.83rem' }}>
                <strong>Projects:</strong>{' '}
                {parsedPreview.projects.length
                  ? parsedPreview.projects.map((p) => p.title).join(', ')
                  : 'None detected'}
              </div>
              <div style={{ fontSize: '0.83rem', marginTop: 4 }}>
                <strong>Skills ({parsedPreview.skills.length}):</strong>{' '}
                {parsedPreview.skills.slice(0, 12).join(', ') || 'None detected'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
