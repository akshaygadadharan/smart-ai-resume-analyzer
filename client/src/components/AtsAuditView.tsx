import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { applyAtsAutoFix } from '../../../server/engine/atsAutoFix.mjs';
import type { FullAnalysisReport } from '../types/resume';
import type { DocxTemplateId } from '../utils/docxCodec';
import { downloadDocxResume, downloadPdfResume } from '../utils/exportReport';

interface AtsAuditViewProps {
  report: FullAnalysisReport;
  resumeText: string;
  docxTemplate: DocxTemplateId;
  isReanalyzing: boolean;
  onApplyAutoFix: (fixedText: string, note: string) => void;
}

export function AtsAuditView({
  report,
  resumeText,
  docxTemplate,
  isReanalyzing,
  onApplyAutoFix,
}: AtsAuditViewProps) {
  const { atsAudit, parsed, security, privacy, match } = report;
  const [previewMode, setPreviewMode] = useState<'plain' | 'redacted' | 'autofix'>(
    report.redactPii ? 'redacted' : 'plain',
  );
  const [copiedText, setCopiedText] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState('');
  const [scanStage, setScanStage] = useState<number>(3);
  const scanTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      scanTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const replaySixSecondScan = () => {
    scanTimersRef.current.forEach((id) => window.clearTimeout(id));
    scanTimersRef.current = [];
    setScanStage(1);
    const t1 = window.setTimeout(() => setScanStage(2), 1400);
    const t2 = window.setTimeout(() => setScanStage(3), 2800);
    scanTimersRef.current = [t1, t2];
  };

  const dualRubric = useMemo(() => {
    const corporateScore = atsAudit.atsScore;
    const projectBonus = parsed.projects.length > 0 ? 100 : 40;
    const eduBonus = parsed.education.length > 0 ? 100 : 40;
    const certBonus = parsed.certifications.length > 0 ? 100 : 60;
    const skillsBonus = parsed.skills.length >= 6 ? 95 : Math.min(90, parsed.skills.length * 14);
    const academicScore = Math.round(
      corporateScore * 0.45 + projectBonus * 0.2 + eduBonus * 0.15 + certBonus * 0.1 + skillsBonus * 0.1,
    );
    return { corporateScore, academicScore };
  }, [atsAudit.atsScore, parsed]);

  const dateMarksCount = (parsed.rawText.match(/\b(19|20)\d{2}\b/g) || []).length;

  const matchedSkills = useMemo(
    () => match.matchedSkills.map((s) => s.skill),
    [match.matchedSkills],
  );

  const autoFixPreview = useMemo(
    () =>
      applyAtsAutoFix(resumeText, {
        fixId: 'all',
        matchedSkills,
        trackLabel: match.track.label,
      }),
    [resumeText, matchedSkills, match.track.label],
  );

  const statusIcon = (status: 'pass' | 'warn' | 'fail') => {
    if (status === 'pass') return <CheckCircle2 size={16} color="var(--green)" />;
    if (status === 'warn') return <AlertTriangle size={16} color="var(--amber)" />;
    return <XCircle size={16} color="var(--red)" />;
  };

  const activePreviewText =
    previewMode === 'redacted'
      ? privacy.redactedText
      : previewMode === 'autofix'
        ? autoFixPreview.fixedText
        : parsed.atsPlainText;

  const safeCandidateFilePrefix = (parsed.contact.name || 'Candidate').replace(/[^A-Za-z0-9_-]+/g, '_');
  const exportReadyText = autoFixPreview.changed ? autoFixPreview.fixedText : resumeText;

  const handleCopyPreview = async () => {
    try {
      await navigator.clipboard.writeText(activePreviewText);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1400);
    } catch {
      // Ignore clipboard denials
    }
  };

  const handleApplyFix = (fixId: string, label: string) => {
    const res =
      fixId === 'all'
        ? autoFixPreview
        : applyAtsAutoFix(resumeText, {
            fixId,
            matchedSkills,
            trackLabel: match.track.label,
          });
    if (!res.changed) return;
    setPreviewMode('plain');
    setAppliedBanner(
      `${label}: ${res.beforeAtsScore} → ${res.afterAtsScore}/100 (${res.atsDelta >= 0 ? `+${res.atsDelta}` : res.atsDelta} pts).`,
    );
    onApplyAutoFix(res.fixedText, label);
  };

  return (
    <div className="stack-md">
      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">ATS Score</div>
          <div className="kpi-value">{atsAudit.atsScore}/100</div>
          <div className="dim" style={{ fontSize: '0.78rem' }}>Weighted structural &amp; content audit</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Action-Verb Ratio</div>
          <div className="kpi-value">{atsAudit.metrics.strongVerbPct}%</div>
          <div className="dim" style={{ fontSize: '0.78rem' }}>
            {atsAudit.metrics.strongVerbCount}/{atsAudit.metrics.bulletCount} bullets start strong
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Quantified Metrics</div>
          <div className="kpi-value">{atsAudit.metrics.metricPct}%</div>
          <div className="dim" style={{ fontSize: '0.78rem' }}>
            {atsAudit.metrics.metricBulletCount}/{atsAudit.metrics.bulletCount} bullets include numbers
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Security &amp; Injection Scan</div>
          <div className="kpi-value" style={{ fontSize: '1.4rem', marginTop: 4 }}>
            <span style={{ color: security.status === 'clean' ? 'var(--green)' : 'var(--red)' }}>
              {security.status === 'clean' ? 'Clean' : `Flagged (${security.riskLevel})`}
            </span>
          </div>
          <div className="dim" style={{ fontSize: '0.78rem' }}>
            {security.invisibleCharCount} hidden chars · {security.findings.length} alert(s)
          </div>
        </div>
      </div>

      {/* ATS Auto-Fix & Updated PDF Download Panel */}
      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <Wand2 size={18} color="var(--teal)" />
              ATS Auto-Fix &amp; Updated Resume Download
            </h3>
            <p className="muted kpi-subtext" style={{ margin: '4px 0 0' }}>
              Automatically repairs formatting hazards, missing sections, passive openers, pronouns/clichés, and exports an ATS-ready PDF or Word resume.
            </p>
          </div>
          <div className="row-gap">
            <span className={`pill ${autoFixPreview.atsDelta > 0 ? 'pill-green' : 'pill-teal-outline'}`}>
              <Sparkles size={12} />
              {autoFixPreview.changed
                ? `Auto-Fix Preview: ${autoFixPreview.beforeAtsScore} → ${autoFixPreview.afterAtsScore}/100 (+${Math.max(0, autoFixPreview.atsDelta)} pts)`
                : `ATS Optimized (${atsAudit.atsScore}/100)`}
            </span>
          </div>
        </div>

        {appliedBanner && (
          <div className="pill pill-green" style={{ width: 'fit-content' }}>
            <CheckCircle2 size={14} />
            {appliedBanner}
          </div>
        )}

        {autoFixPreview.appliedFixes.length > 0 && (
          <div className="chip-wrap">
            {(autoFixPreview.appliedFixes as string[]).map((summary: string, i: number) => (
              <span key={i} className="pill pill-muted">
                <Check size={12} color="var(--teal)" />
                {summary}
              </span>
            ))}
          </div>
        )}

        <div className="row-gap">
          <button
            type="button"
            className="btn btn-cta-gradient btn-sm"
            disabled={!autoFixPreview.changed || isReanalyzing}
            onClick={() => handleApplyFix('all', 'Applied ATS Auto-Fix')}
          >
            {isReanalyzing ? <RefreshCw size={14} /> : <Wand2 size={14} />}
            {isReanalyzing
              ? 'Applying & Re-Scoring...'
              : autoFixPreview.changed
                ? `Auto-Fix All ATS Issues (+${Math.max(0, autoFixPreview.atsDelta)} pts)`
                : 'All Auto-Fixable Issues Resolved'}
          </button>

          <button
            type="button"
            className="btn btn-teal btn-sm"
            onClick={() =>
              downloadPdfResume(`${safeCandidateFilePrefix}_ATS_Updated_Resume.pdf`, exportReadyText)
            }
          >
            <Download size={14} />
            Download Updated PDF (.PDF)
          </button>

          <button
            type="button"
            className="btn btn-hero-glass btn-sm"
            onClick={() =>
              downloadDocxResume(
                `${safeCandidateFilePrefix}_ATS_Updated_Resume.docx`,
                exportReadyText,
                docxTemplate,
              )
            }
          >
            <Download size={14} />
            Download Updated Word (.DOCX)
          </button>

          {autoFixPreview.changed && (
            <button
              type="button"
              className={`btn btn-sm ${previewMode === 'autofix' ? 'btn-primary' : ''}`}
              onClick={() => setPreviewMode((m) => (m === 'autofix' ? 'plain' : 'autofix'))}
            >
              <Eye size={14} />
              {previewMode === 'autofix' ? 'Showing Auto-Fixed Preview' : 'Preview Auto-Fixed Text'}
            </button>
          )}
        </div>
      </div>

      {/* 6-Second Recruiter Scan Simulator + Corporate vs Student/Academic CV Rubric */}
      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Clock size={17} color="var(--teal)" />
              6-Second Recruiter Eye-Scan Simulator
            </h3>
            <button type="button" className="btn btn-sm btn-hero-glass" onClick={replaySixSecondScan}>
              <Play size={13} /> Replay 6s Scan
            </button>
          </div>
          <p className="muted kpi-subtext" style={{ margin: 0 }}>
            Simulates what hiring managers notice during their initial 6-second skim.
          </p>
          <div className="stack-sm">
            <div className={`recruiter-scan-step ${scanStage >= 1 ? 'is-active' : ''}`}>
              <div className="row-between">
                <strong style={{ fontSize: '0.84rem' }}>0–2s · Identity &amp; Role Header</strong>
                <span className={`pill ${parsed.contact.name !== 'Candidate' && parsed.contact.email ? 'pill-green' : 'pill-amber'}`}>
                  {parsed.contact.name !== 'Candidate' && parsed.contact.email ? 'Clear Signal' : 'Needs Contact'}
                </span>
              </div>
              <div className="muted kpi-subtext">
                {parsed.contact.name} · {parsed.contact.email || 'Missing email'} · Track: {match.track.label}
              </div>
            </div>
            <div className={`recruiter-scan-step ${scanStage >= 2 ? 'is-active' : ''}`}>
              <div className="row-between">
                <strong style={{ fontSize: '0.84rem' }}>2–4s · Role Progression &amp; Tenure Dates</strong>
                <span className={`pill ${dateMarksCount >= 2 ? 'pill-green' : 'pill-amber'}`}>
                  {dateMarksCount} date mark(s)
                </span>
              </div>
              <div className="muted kpi-subtext">
                {parsed.experience.length} role block(s) · {parsed.projects.length} project(s) · {parsed.totalYearsExperience} yrs tracked
              </div>
            </div>
            <div className={`recruiter-scan-step ${scanStage >= 3 ? 'is-active' : ''}`}>
              <div className="row-between">
                <strong style={{ fontSize: '0.84rem' }}>4–6s · Impact Proof &amp; Skills</strong>
                <span className={`pill ${atsAudit.metrics.metricBulletCount >= 3 ? 'pill-green' : 'pill-amber'}`}>
                  {atsAudit.metrics.metricBulletCount} metric bullet(s)
                </span>
              </div>
              <div className="muted kpi-subtext">
                Top matched: {matchedSkills.slice(0, 4).join(', ') || 'None yet'}
              </div>
            </div>
          </div>
        </div>

        <div className="card stack-sm">
          <h3 className="card-title" style={{ margin: 0 }}>
            <Sparkles size={17} color="var(--accent)" />
            Dual-Rubric Benchmark (Corporate vs. Student/Academic CV)
          </h3>
          <p className="muted kpi-subtext" style={{ margin: 0 }}>
            Compare readiness across industry hiring rubrics and campus/academic CV evaluation.
          </p>
          <div className="grid-2">
            <div className="rubric-tile is-primary">
              <span className="kpi-label">Corporate Industry ATS</span>
              <strong className="kpi-value">{dualRubric.corporateScore}/100</strong>
              <span className="kpi-subtext">Prioritizes action verbs, metrics &amp; JD fit.</span>
            </div>
            <div className="rubric-tile">
              <span className="kpi-label">Student / Academic CV</span>
              <strong className="kpi-value">{dualRubric.academicScore}/100</strong>
              <span className="kpi-subtext">Weights projects, education, certs &amp; core skills.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <h3 className="card-title" style={{ margin: 0 }}>
            {security.status === 'clean' ? (
              <ShieldCheck size={18} color="var(--green)" />
            ) : (
              <ShieldAlert size={18} color="var(--red)" />
            )}
            Adversarial Prompt-Injection &amp; PII Privacy Guard
          </h3>
          <div className="row-gap">
            <span className="pill pill-muted">
              PII Fields Scrubbed: {privacy.redactedFields.join(', ') || 'None detected'}
            </span>
            <button
              type="button"
              className={`btn btn-sm ${previewMode === 'redacted' ? 'btn-teal' : ''}`}
              onClick={() => setPreviewMode((m) => (m === 'redacted' ? 'plain' : 'redacted'))}
            >
              <EyeOff size={14} /> {previewMode === 'redacted' ? 'Showing PII-Redacted Text' : 'Preview PII-Redacted Text'}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleCopyPreview}>
              {copiedText ? <Check size={13} /> : <Copy size={13} />}
              {copiedText ? 'Copied Preview' : 'Copy Preview'}
            </button>
          </div>
        </div>

        {security.findings.length === 0 ? (
          <div className="muted" style={{ fontSize: '0.84rem' }}>
            No hidden zero-width keyword stuffing, script payloads, or AI prompt-injection patterns detected.
          </div>
        ) : (
          <div className="stack-sm">
            {security.findings.map((f, idx) => (
              <div
                key={idx}
                style={{
                  padding: '9px 12px',
                  borderRadius: 9,
                  background: 'var(--red-soft)',
                  border: '1px solid color-mix(in srgb, var(--red) 40%, transparent)',
                  fontSize: '0.83rem',
                }}
              >
                <strong>[{f.severity}] {f.type}:</strong> {f.explanation} (<code>{f.snippet}</code>)
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card stack-sm">
          <h3 className="card-title">
            <ShieldAlert size={17} color="var(--accent)" />
            6-Point ATS Structural &amp; Content Diagnostics
          </h3>
          {atsAudit.checks.map((c) => {
            const singleFix =
              c.status !== 'pass'
                ? applyAtsAutoFix(resumeText, {
                    fixId: c.id === 'impact' ? 'weak-verbs' : c.id,
                    matchedSkills,
                    trackLabel: match.track.label,
                  })
                : null;
            return (
              <div key={c.id} className="glass-item-block">
                <div className="row-between">
                  <div className="row-gap">
                    {statusIcon(c.status)}
                    <strong>{c.category}</strong>
                  </div>
                  <div className="row-gap">
                    {singleFix?.changed && (
                      <button
                        type="button"
                        className="btn btn-sm btn-teal"
                        disabled={isReanalyzing}
                        onClick={() =>
                          handleApplyFix(
                            c.id === 'impact' ? 'weak-verbs' : c.id,
                            `Auto-Fixed ${c.category}`,
                          )
                        }
                      >
                        <Wand2 size={12} /> Auto-Fix
                      </button>
                    )}
                    <span className="pill pill-muted">
                      {c.score}/100 · {c.weight}% weight
                    </span>
                  </div>
                </div>
                <div className="progress-track" style={{ margin: '8px 0' }}>
                  <div
                    className="progress-fill progress-fill-anim"
                    style={{
                      width: `${c.score}%`,
                      background:
                        c.status === 'pass'
                          ? 'var(--green)'
                          : c.status === 'warn'
                            ? 'var(--amber)'
                            : 'var(--red)',
                    }}
                  />
                </div>
                <div className="muted" style={{ fontSize: '0.83rem' }}>{c.summary}</div>
              </div>
            );
          })}
        </div>

      <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Eye size={17} color="var(--teal)" />
              {previewMode === 'redacted'
                ? 'Fair-Screen PII-Redacted Preview'
                : previewMode === 'autofix'
                  ? 'ATS Auto-Fixed Resume Preview'
                  : 'ATS Plain-Text Ingestion Simulator'}
            </h3>
            <span className="pill pill-muted">{parsed.wordCount} words</span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
            {previewMode === 'redacted'
              ? 'Personal identifiers (name, email, phone, URLs, location) are masked for bias-free screening and safe external AI review.'
              : previewMode === 'autofix'
                ? 'Preview of your repaired ATS-friendly resume ready to apply or download as an updated .PDF / .DOCX file.'
                : 'Legacy ATS parsers flatten PDFs into linear plain text. Verify your headings, dates, and bullets stay in logical reading order below.'}
          </p>
          <div className="pre-box" style={{ maxHeight: 430 }}>
            {activePreviewText}
          </div>
        </div>
      </div>
    </div>
  );
}
