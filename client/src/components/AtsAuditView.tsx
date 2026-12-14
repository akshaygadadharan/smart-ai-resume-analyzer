import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { FullAnalysisReport } from '../types/resume';

export function AtsAuditView({ report }: { report: FullAnalysisReport }) {
  const { atsAudit, parsed, security, privacy } = report;
  const [showRedacted, setShowRedacted] = useState(Boolean(report.redactPii));
  const [copiedRedacted, setCopiedRedacted] = useState(false);

  const statusIcon = (status: 'pass' | 'warn' | 'fail') => {
    if (status === 'pass') return <CheckCircle2 size={16} color="var(--green)" />;
    if (status === 'warn') return <AlertTriangle size={16} color="var(--amber)" />;
    return <XCircle size={16} color="var(--red)" />;
  };

  const handleCopyRedacted = async () => {
    try {
      await navigator.clipboard.writeText(privacy.redactedText);
      setCopiedRedacted(true);
      setTimeout(() => setCopiedRedacted(false), 1400);
    } catch {
      // Ignore clipboard denials
    }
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
              className={`btn btn-sm ${showRedacted ? 'btn-teal' : ''}`}
              onClick={() => setShowRedacted((v) => !v)}
            >
              <EyeOff size={14} /> {showRedacted ? 'Showing PII-Redacted Text' : 'Preview PII-Redacted Text'}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleCopyRedacted}>
              {copiedRedacted ? <Check size={13} /> : <Copy size={13} />}
              {copiedRedacted ? 'Copied Safe Text' : 'Copy Redacted'}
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
          {atsAudit.checks.map((c) => (
            <div
              key={c.id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '11px 13px',
                background: 'var(--bg-elevated)',
              }}
            >
              <div className="row-between">
                <div className="row-gap">
                  {statusIcon(c.status)}
                  <strong>{c.category}</strong>
                </div>
                <span className="pill pill-muted">
                  {c.score}/100 · {c.weight}% weight
                </span>
              </div>
              <div className="progress-track" style={{ margin: '8px 0' }}>
                <div
                  className="progress-fill"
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
          ))}
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Eye size={17} color="var(--teal)" />
              {showRedacted ? 'Fair-Screen PII-Redacted Preview' : 'ATS Plain-Text Ingestion Simulator'}
            </h3>
            <span className="pill pill-muted">{parsed.wordCount} words</span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
            {showRedacted
              ? 'Personal identifiers (name, email, phone, URLs, location) are masked for bias-free screening and safe external AI review.'
              : 'Legacy ATS parsers flatten PDFs into linear plain text. Verify your headings, dates, and bullets stay in logical reading order below.'}
          </p>
          <div className="pre-box" style={{ maxHeight: 430 }}>
            {showRedacted ? privacy.redactedText : parsed.atsPlainText}
          </div>
        </div>
      </div>
    </div>
  );
}
