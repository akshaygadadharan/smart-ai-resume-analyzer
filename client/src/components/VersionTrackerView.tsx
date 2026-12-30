import { useEffect, useRef, useState } from 'react';
import { Award, Download, History, Printer, Trash2, TrendingUp } from 'lucide-react';
import type { FullAnalysisReport, ResumeRevision } from '../types/resume';
import type { DocxTemplateId } from '../utils/docxCodec';
import { buildMarkdownReport, downloadDocxResume, downloadPdfResume, downloadTextFile } from '../utils/exportReport';
import { renderScoreBadgeCanvas } from '../utils/scoreBadge';

interface VersionTrackerViewProps {
  revisions: ResumeRevision[];
  currentReport: FullAnalysisReport | null;
  docxTemplate: DocxTemplateId;
  setDocxTemplate: (tpl: DocxTemplateId) => void;
  onRestoreRevision: (rev: ResumeRevision) => void;
  onClearRevisions: () => void;
}

function TrendSvg({ revisions }: { revisions: ResumeRevision[] }) {
  if (revisions.length < 2) return null;
  const w = 640;
  const h = 190;
  const pad = 28;
  const maxX = Math.max(1, revisions.length - 1);

  const toCoords = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = pad + (i / maxX) * (w - pad * 2);
        const y = h - pad - (Math.max(0, Math.min(100, v)) / 100) * (h - pad * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', maxHeight: 200 }}>
      {[25, 50, 75, 100].map((tick) => {
        const y = h - pad - (tick / 100) * (h - pad * 2);
        return (
          <g key={tick}>
            <line x1={pad} y1={y} x2={w - pad} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
            <text x={6} y={y + 4} fill="var(--text-dim)" fontSize="10">{tick}</text>
          </g>
        );
      })}
      <polyline
        className="trend-line-anim"
        fill="none"
        stroke="var(--teal)"
        strokeWidth="2.5"
        points={toCoords(revisions.map((r) => r.atsScore))}
      />
      <polyline
        className="trend-line-anim"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        points={toCoords(revisions.map((r) => r.overallFitScore))}
      />
      {revisions.map((r, i) => {
        const x = pad + (i / maxX) * (w - pad * 2);
        const y = h - pad - (r.overallFitScore / 100) * (h - pad * 2);
        return (
          <g key={r.id}>
            <circle cx={x} cy={y} r="4.5" fill="var(--accent)" />
            <text x={x} y={h - 8} textAnchor="middle" fill="var(--text-muted)" fontSize="10">
              {r.versionLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function VersionTrackerView({
  revisions,
  currentReport,
  docxTemplate,
  setDocxTemplate,
  onRestoreRevision,
  onClearRevisions,
}: VersionTrackerViewProps) {
  const first = revisions[0];
  const latest = revisions[revisions.length - 1];
  const deltaFit = first && latest ? latest.overallFitScore - first.overallFitScore : 0;
  const deltaAts = first && latest ? latest.atsScore - first.atsScore : 0;

  const badgeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [badgeUrl, setBadgeUrl] = useState('');

  useEffect(() => {
    if (!currentReport || !badgeCanvasRef.current) {
      setBadgeUrl('');
      return;
    }
    setBadgeUrl(renderScoreBadgeCanvas(badgeCanvasRef.current, currentReport));
  }, [currentReport]);

  return (
    <div className="stack-md">
      {currentReport && (
        <div className="card row-between no-print">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <Download size={17} color="var(--teal)" />
              Export Diagnostic Report &amp; Fix Checklist
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.83rem' }}>
              Download a shareable Markdown brief, structured JSON telemetry, or print a clean PDF report.
            </p>
          </div>
          <div className="row-gap">
            <select
              aria-label="Resume DOCX Template"
              className="select"
              style={{ width: 'auto', padding: '5px 8px', fontSize: '0.78rem' }}
              value={docxTemplate}
              onChange={(e) => setDocxTemplate(e.target.value as DocxTemplateId)}
            >
              <option value="classic">Template: Classic Executive</option>
              <option value="modern">Template: Modern Tech</option>
              <option value="compact">Template: Compact 1-Page</option>
            </select>
            <button
              type="button"
              className="btn btn-sm btn-teal"
              onClick={() =>
                downloadPdfResume(
                  `${currentReport.parsed.contact.name.replace(/\s+/g, '_')}_Updated_Resume.pdf`,
                  currentReport.parsed.rawText,
                )
              }
            >
              <Download size={14} /> Export Updated PDF (.PDF)
            </button>
            <button
              type="button"
              className="btn btn-sm btn-teal"
              onClick={() =>
                downloadDocxResume(
                  `${currentReport.parsed.contact.name.replace(/\s+/g, '_')}_Optimized_Resume.docx`,
                  currentReport.parsed.rawText,
                  docxTemplate,
                )
              }
            >
              <Download size={14} /> Export Resume (.DOCX)
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() =>
                downloadTextFile(
                  `${currentReport.parsed.contact.name.replace(/\s+/g, '_')}_Diagnostic_Report.md`,
                  buildMarkdownReport(currentReport),
                  'text/markdown;charset=utf-8',
                )
              }
            >
              <Download size={14} /> Export Markdown (.MD)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                downloadTextFile(
                  `${currentReport.parsed.contact.name.replace(/\s+/g, '_')}_Analysis.json`,
                  JSON.stringify(currentReport, null, 2),
                  'application/json',
                )
              }
            >
              Export JSON
            </button>
            <button type="button" className="btn btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print / Save PDF
            </button>
          </div>
        </div>
      )}

      {currentReport && (
        <div className="card stack-sm no-print">
          <div className="row-between">
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>
                <Award size={17} color="var(--accent)" />
                Shareable ATS Score Card (.PNG Badge)
              </h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                Download a visual portfolio card showing your verified role fit, ATS score, and matched strengths.
              </p>
            </div>
            {badgeUrl && (
              <a
                className="btn btn-sm btn-primary"
                href={badgeUrl}
                download={`${currentReport.parsed.contact.name.replace(/\s+/g, '_')}_ATS_ScoreCard.png`}
              >
                <Download size={14} /> Download PNG Score Card
              </a>
            )}
          </div>
          <canvas
            ref={badgeCanvasRef}
            width={600}
            height={315}
            className="score-badge-canvas"
            aria-label="Shareable ATS Score Card Preview"
          />
        </div>
      )}

      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <TrendingUp size={17} color="var(--accent)" />
              Version Progress Tracker ({revisions.length} Snapshots)
            </h3>
            <div className="row-gap" style={{ marginTop: 4, fontSize: '0.82rem' }}>
              <span className="pill pill-accent">Overall Fit Line</span>
              <span className="pill pill-muted" style={{ color: 'var(--teal)' }}>ATS Score Line</span>
              {revisions.length >= 2 && (
                <span className={`pill ${deltaFit >= 0 ? 'pill-green' : 'pill-amber'}`}>
                  Net Change: {deltaFit >= 0 ? `+${deltaFit}` : deltaFit} Fit pts · {deltaAts >= 0 ? `+${deltaAts}` : deltaAts} ATS pts
                </span>
              )}
            </div>
          </div>

          {revisions.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={onClearRevisions}>
              <Trash2 size={14} /> Clear History
            </button>
          )}
        </div>

        <TrendSvg revisions={revisions} />

        {revisions.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Run an analysis or click <strong>Re-Score &amp; Save Version</strong> in Bullet Coach to begin tracking your score improvements across revisions.
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Timestamp</th>
                  <th>Track</th>
                  <th>Note</th>
                  <th>Fit</th>
                  <th>ATS</th>
                  <th>Skills</th>
                  <th>Bullets</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {[...revisions].reverse().map((rev) => (
                  <tr key={rev.id}>
                    <td><strong>{rev.versionLabel}</strong></td>
                    <td className="dim" style={{ fontSize: '0.78rem' }}>
                      {new Date(rev.createdAt).toLocaleString()}
                    </td>
                    <td>{rev.trackLabel}</td>
                    <td>{rev.note}</td>
                    <td><strong>{rev.overallFitScore}</strong></td>
                    <td>{rev.atsScore}</td>
                    <td>{rev.skillCoverageScore}%</td>
                    <td>{rev.impactScore}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onRestoreRevision(rev)}
                      >
                        <History size={13} /> Restore Text
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
