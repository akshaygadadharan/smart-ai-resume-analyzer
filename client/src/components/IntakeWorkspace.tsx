import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  Sparkles,
  Upload,
} from 'lucide-react';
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

const TRACK_SHORT_TAGS: Record<string, string> = {
  software_dev: 'Full-Stack',
  cybersecurity: 'Security',
  data_analytics: 'Data & ML',
  management: 'Management',
  cloud_devops: 'Cloud & SRE',
  finance_consulting: 'Finance',
  growth_marketing: 'Growth',
};

function parseSampleCardMeta(sr: SampleResume): { name: string; role: string; tag: string } {
  const parts = sr.label.split(/\s+—\s+/);
  const name = parts[0]?.trim() || sr.id;
  const rawRole = parts.slice(1).join(' — ').trim();
  const parenMatch = rawRole.match(/\(([^)]+)\)\s*$/);
  const cleanRole = parenMatch ? rawRole.replace(/\s*\([^)]+\)\s*$/, '').trim() : rawRole;

  let tag = TRACK_SHORT_TAGS[sr.track] || 'Sample';
  if (sr.id === 'sample-swe') tag = 'Strong Fit';
  else if (sr.id === 'sample-swe-junior') tag = 'Needs Polish';
  else if (parenMatch?.[1] && parenMatch[1].length <= 16) tag = parenMatch[1];

  return { name, role: cleanRole || 'Candidate Profile', tag };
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
  const samplesRef = useRef<HTMLElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const selectedSampleJdId = sampleJds.find((j) => j.text === jdText)?.id || '';
  const selectedTrack = tracks.find((t) => t.id === trackId);
  const wordCount = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await onFileUpload(file);
  };

  const handleTrySample = () => {
    samplesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (sampleResumes.length > 0 && resumeText.trim().length < 20) {
      const first = sampleResumes[0];
      const matchingJd = sampleJds.find((j) => j.track === first.track)?.id;
      onLoadSamplePair(first.id, matchingJd);
    }
  };

  return (
    <div className="intake-flow">
      {/* Editorial Motion-Rich Hero */}
      <section className="intake-hero" aria-label="Introduction">
        <div className="intake-hero-glow" aria-hidden="true" />
        <div className="intake-hero-inner">
          <h2 className="intake-hero-title">See your resume the way an ATS does</h2>
          <p className="intake-hero-sub">
            Semantic role-fit scoring, gap detection, and instant bullet rewrites tuned for modern hiring.
          </p>
          <div className="intake-hero-actions">
            <button
              type="button"
              className="btn btn-cta-gradient"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} />
              Upload resume
            </button>
            <button
              type="button"
              className="btn btn-hero-glass"
              onClick={handleTrySample}
            >
              <Sparkles size={15} />
              Try a sample
            </button>
          </div>
        </div>
      </section>

      {/* 1. Resume Upload First */}
      <section className="card intake-step-card stack-sm" aria-label="Resume Upload">
        <div className="row-between">
          <div>
            <h3 className="intake-section-heading">
              <FileText size={19} color="var(--teal)" />
              1. Resume Upload
            </h3>
            <p className="muted intake-section-hint">Active file: {fileName}</p>
          </div>
          <span className="pill pill-muted">{wordCount > 0 ? `${wordCount} words` : 'Empty'}</span>
        </div>

        <div
          className={`dropzone intake-dropzone ${dragging ? 'dragging' : ''}`}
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
            className="visually-hidden-input"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await onFileUpload(f);
              e.target.value = '';
            }}
          />
          <div className="dropzone-icon-ring">
            <Upload size={22} color="var(--accent)" />
          </div>
          <div className="dropzone-title">Drop PDF, DOCX, TXT, or MD resume here</div>
          <div className="dim dropzone-sub">
            Extracts contact details, education, skills, projects &amp; certifications cleanly
          </div>
          <button
            type="button"
            className="btn btn-sm btn-hero-glass"
            onClick={() => fileInputRef.current?.click()}
          >
            Browse Resume File
          </button>
        </div>

        <label htmlFor="resume-text-area" className="muted modal-label">
          Or paste / edit resume text directly:
        </label>
        <textarea
          id="resume-text-area"
          aria-label="Resume Text"
          className="textarea intake-textarea"
          rows={9}
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          placeholder="Paste resume content here..."
        />
      </section>

      {/* 2. Target Job Description */}
      <section className="card intake-step-card stack-sm" aria-label="Job Description">
        <div className="row-between">
          <div>
            <h3 className="intake-section-heading">
              <Briefcase size={19} color="var(--accent)" />
              2. Job Description
            </h3>
            <p className="muted intake-section-hint">
              {jdText.trim().length === 0
                ? 'Optional: uses Career Track benchmarks if left empty.'
                : `${jdText.trim().split(/\s+/).length} words ready for semantic alignment.`}
            </p>
          </div>
          <div className="row-gap">
            <select
              aria-label="Load Sample Job Description"
              className="select intake-jd-select"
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
          className="textarea intake-jd-textarea"
          rows={7}
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="Paste target job description here for contextual semantic matching, skill gap priority ranking, cover letter synthesis, and tailored interview questions..."
        />

        {jdDirty && onReanalyzeJd && (
          <div className="row-between">
            <span className="dim intake-dirty-note">JD or track changed since last run</span>
            <button
              type="button"
              className="btn btn-sm btn-cta-gradient"
              disabled={isLoading || resumeText.trim().length < 20}
              onClick={() => {
                void onReanalyzeJd();
              }}
            >
              <Sparkles size={13} />
              {isLoading ? 'Updating...' : 'Apply JD & Update Scores'}
            </button>
          </div>
        )}
      </section>

      {/* 3. Career Track */}
      <section className="card intake-step-card stack-sm" aria-label="Career Track">
        <div className="row-between">
          <div>
            <h3 className="intake-section-heading">
              <Compass size={19} color="var(--teal)" />
              3. Career Track
            </h3>
            <p className="muted intake-section-hint">
              {selectedTrack?.description || 'Tailors rubric weights and top-10% benchmark radar.'}
            </p>
          </div>
        </div>

        <select
          aria-label="Target Career Track"
          className="select intake-track-select"
          value={trackId}
          onChange={(e) => setTrackId(e.target.value)}
        >
          {tracks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </section>

      {/* 4. Swipeable Sample Cards */}
      <section
        id="sample-cards-section"
        ref={samplesRef}
        className="intake-samples-block"
        aria-label="Sample Profiles"
      >
        <div className="row-between intake-samples-header">
          <div>
            <h3 className="intake-section-heading">Try a Sample Profile</h3>
            <p className="muted intake-section-hint">
              Swipe to explore realistic resumes paired with matching JDs
            </p>
          </div>
        </div>

        <div className="sample-cards-rail" role="list">
          {sampleResumes.map((sr) => {
            const meta = parseSampleCardMeta(sr);
            const active = fileName === sr.fileName;
            return (
              <button
                key={sr.id}
                type="button"
                role="listitem"
                className={`sample-profile-card ${active ? 'is-selected' : ''}`}
                onClick={() => {
                  const matchingJd = sampleJds.find((j) => j.track === sr.track)?.id;
                  onLoadSamplePair(sr.id, matchingJd);
                }}
              >
                <div className="sample-card-top">
                  <span className="sample-card-name">{meta.name}</span>
                  <span className="sample-card-tag">{meta.tag}</span>
                </div>
                <div className="sample-card-role">{meta.role}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Extracted Parser Preview */}
      {parsedPreview && (
        <section className="card intake-step-card stack-sm" aria-label="Structured Parser Snapshot">
          <div className="row-between">
            <h3 className="intake-section-heading">
              <CheckCircle2 size={18} color="var(--green)" />
              Structured Parser Snapshot — What ATS Extracted
            </h3>
            <div className="row-gap">
              <span className="pill pill-accent">Format: {parsedPreview.format.toUpperCase()}</span>
              <span className="pill pill-muted">{parsedPreview.totalYearsExperience} yrs</span>
              <span className="pill pill-muted">{parsedPreview.allBullets.length} bullets</span>
            </div>
          </div>

          <div className="grid-4">
            <div className="kpi-card">
              <div className="kpi-label">Candidate</div>
              <div className="snapshot-val">{parsedPreview.contact.name}</div>
              <div className="dim snapshot-sub">
                {parsedPreview.contact.email || 'No email detected'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Sections Found</div>
              <div className="snapshot-val">
                {parsedPreview.detectedSectionOrder.length || 0} standard
              </div>
              <div className="dim snapshot-sub">
                {parsedPreview.detectedSectionOrder.join(', ') || 'None'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Parsed Entries</div>
              <div className="snapshot-val">
                {parsedPreview.experience.length} roles · {parsedPreview.projects.length} projects
              </div>
              <div className="dim snapshot-sub">
                {parsedPreview.education.length} edu · {parsedPreview.certifications.length} certs
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Layout Hygiene</div>
              <div className="snapshot-val">
                {parsedPreview.layoutHazards.length === 0 ? (
                  <span className="text-clean">Clean Parse</span>
                ) : (
                  <span className="text-warn">
                    {parsedPreview.layoutHazards.length} Warning(s)
                  </span>
                )}
              </div>
              <div className="dim snapshot-sub">
                {parsedPreview.wordCount} words · ~{parsedPreview.pageCount} page(s)
              </div>
            </div>
          </div>

          {parsedPreview.layoutHazards.length > 0 && (
            <div className="stack-sm">
              {parsedPreview.layoutHazards.map((h, i) => (
                <div key={i} className="row-gap hazard-banner">
                  <AlertTriangle size={15} color="var(--amber)" />
                  <strong>{h.title}:</strong>
                  <span>{h.detail}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid-2">
            <div className="kpi-card">
              <div className="kpi-label snapshot-label-gap">
                Extracted Education &amp; Certifications
              </div>
              <div className="snapshot-detail">
                <strong>Education:</strong>{' '}
                {parsedPreview.education.length ? parsedPreview.education.join(' · ') : 'None detected'}
              </div>
              <div className="snapshot-detail snapshot-detail-gap">
                <strong>Certifications:</strong>{' '}
                {parsedPreview.certifications.length
                  ? parsedPreview.certifications.join(', ')
                  : 'None detected'}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label snapshot-label-gap">
                Extracted Projects &amp; Core Skills
              </div>
              <div className="snapshot-detail">
                <strong>Projects:</strong>{' '}
                {parsedPreview.projects.length
                  ? parsedPreview.projects.map((p) => p.title).join(', ')
                  : 'None detected'}
              </div>
              <div className="snapshot-detail snapshot-detail-gap">
                <strong>Skills ({parsedPreview.skills.length}):</strong>{' '}
                {parsedPreview.skills.slice(0, 12).join(', ') || 'None detected'}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Sticky Bottom Run Diagnostics Bar */}
      <div className="sticky-analyze-dock">
        <div className="sticky-analyze-inner">
          <div className="sticky-analyze-meta">
            <span className="sticky-analyze-file">{fileName}</span>
            <span className="dim sticky-analyze-hint">
              {wordCount > 0 ? `${wordCount} words` : 'Paste or upload resume'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-cta-gradient sticky-analyze-btn"
            disabled={isLoading || resumeText.trim().length < 20}
            onClick={onAnalyze}
          >
            <Sparkles size={16} />
            {isLoading ? 'Analyzing...' : 'Run Full AI Diagnostics'}
          </button>
        </div>
      </div>
    </div>
  );
}
