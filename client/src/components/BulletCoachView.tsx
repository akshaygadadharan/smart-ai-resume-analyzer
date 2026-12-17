import { useState } from 'react';
import { ArrowRight, Check, Copy, Download, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import type { BulletRewriteOption, FullAnalysisReport, LlmConfig } from '../types/resume';
import { regenerateBullet } from '../api/client';
import type { DocxTemplateId } from '../utils/docxCodec';
import { downloadDocxResume } from '../utils/exportReport';

interface BulletCoachViewProps {
  report: FullAnalysisReport;
  resumeText: string;
  setResumeText: (v: string) => void;
  llmConfig: LlmConfig | null;
  docxTemplate: DocxTemplateId;
  setDocxTemplate: (tpl: DocxTemplateId) => void;
  isReanalyzing: boolean;
  onReanalyzeDraft: (note: string) => Promise<void>;
}

export function BulletCoachView({
  report,
  resumeText,
  setResumeText,
  llmConfig,
  docxTemplate,
  setDocxTemplate,
  isReanalyzing,
  onReanalyzeDraft,
}: BulletCoachViewProps) {
  const [filterTier, setFilterTier] = useState<'ALL' | 'Weak' | 'Moderate' | 'Strong'>('ALL');
  const [customRewrites, setCustomRewrites] = useState<
    Record<string, BulletRewriteOption[]>
  >({});
  const [loadingBulletId, setLoadingBulletId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bulletError, setBulletError] = useState('');

  const items = report.bullets.items.filter((item) =>
    filterTier === 'ALL' ? true : item.analysis.tier === filterTier,
  );

  const handleApplyRewrite = (bulletId: string, original: string, replacement: string) => {
    if (!resumeText.includes(original)) {
      // Fallback: append if exact substring was already altered
      setResumeText(`${resumeText.trim()}\n- ${replacement}`);
    } else {
      setResumeText(resumeText.replace(original, replacement));
    }
    setAppliedIds((prev) => ({ ...prev, [bulletId]: true }));
  };

  const handleRegenerate = async (bulletId: string, bulletText: string) => {
    setBulletError('');
    setLoadingBulletId(bulletId);
    try {
      const jdKeywords = [
        ...report.match.missingSkills.slice(0, 3).map((m) => m.skill),
        ...report.match.matchedSkills.slice(0, 2).map((m) => m.skill),
      ];
      const res = await regenerateBullet({
        bulletText,
        jdKeywords,
        trackId: report.match.track.id,
        llmConfig,
      });
      setCustomRewrites((prev) => ({ ...prev, [bulletId]: res.rewrites }));
    } catch (err) {
      setBulletError(err instanceof Error ? err.message : 'Failed to refresh bullet rewrite.');
    } finally {
      setLoadingBulletId(null);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      // Ignore clipboard denials gracefully
    }
  };

  return (
    <div className="stack-md">
      {bulletError && <div className="banner-error">{bulletError}</div>}
      <div className="card row-between">
        <div>
          <h3 className="card-title" style={{ margin: 0 }}>
            <Wand2 size={18} color="var(--accent)" />
            Bullet-Point Impact Analyzer &amp; AI Rewriter
          </h3>
          <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
            Average Bullet Impact: <strong>{report.bullets.averageBulletScore}/100</strong> ·{' '}
            {report.bullets.strongCount} Strong · {report.bullets.weakCount} Weak
          </p>
        </div>

        <div className="row-gap">
          {(['ALL', 'Weak', 'Moderate', 'Strong'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              className={`btn btn-sm ${filterTier === tier ? 'btn-primary' : ''}`}
              onClick={() => setFilterTier(tier)}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="stack-sm">
          {items.length === 0 ? (
            <div className="card muted">No bullets match the selected filter.</div>
          ) : (
            items.map((item) => {
              const rewrites = customRewrites[item.id] || item.rewrites;
              const tierClass =
                item.analysis.tier === 'Strong'
                  ? 'pill-green'
                  : item.analysis.tier === 'Moderate'
                    ? 'pill-amber'
                    : 'pill-red';

              return (
                <div key={item.id} className="card stack-sm">
                  <div className="row-between">
                    <div>
                      <span className="dim" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                        {item.section.toUpperCase()} · {item.entryTitle}
                      </span>
                    </div>
                    <div className="row-gap">
                      <span className={`pill ${tierClass}`}>
                        {item.analysis.score}/100 · {item.analysis.tier}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={loadingBulletId === item.id}
                        onClick={() => handleRegenerate(item.id, item.original)}
                        title="Refresh AI rewrite options"
                      >
                        <RefreshCw size={13} />
                        {loadingBulletId === item.id ? 'Rewriting...' : 'Refresh'}
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '9px 11px',
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      fontSize: '0.86rem',
                    }}
                  >
                    <strong>Original:</strong> {item.original}
                  </div>

                  {item.analysis.issues.length > 0 && (
                    <div className="chip-wrap">
                      {item.analysis.issues.map((iss, idx) => (
                        <span key={idx} className="pill pill-amber">
                          {iss}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="stack-sm">
                    {rewrites.map((rw, idx) => {
                      const cKey = `${item.id}-${idx}`;
                      return (
                        <div
                          key={cKey}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 9,
                            background: 'var(--bg-muted)',
                            border: '1px solid var(--border-strong)',
                          }}
                        >
                          <div className="row-between" style={{ marginBottom: 4 }}>
                            <div className="row-gap">
                              <span className="pill pill-accent">
                                {rw.style} · {rw.badge}
                              </span>
                              {typeof rw.projectedScore === 'number' && (
                                <span className={`pill ${(rw.scoreDelta || 0) > 0 ? 'pill-green' : 'pill-muted'}`}>
                                  {rw.projectedScore}/100 ({(rw.scoreDelta || 0) >= 0 ? `+${rw.scoreDelta || 0}` : rw.scoreDelta} pts)
                                </span>
                              )}
                            </div>
                            <div className="row-gap">
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => handleCopy(cKey, rw.text)}
                              >
                                {copiedKey === cKey ? <Check size={13} /> : <Copy size={13} />}
                                {copiedKey === cKey ? 'Copied' : 'Copy'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-teal"
                                onClick={() => handleApplyRewrite(item.id, item.original, rw.text)}
                              >
                                <ArrowRight size={13} />
                                {appliedIds[item.id] ? 'Applied' : 'Apply to Draft'}
                              </button>
                            </div>
                          </div>
                          <div style={{ fontSize: '0.86rem' }}>{rw.text}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="card stack-sm" style={{ position: 'sticky', top: 76 }}>
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Sparkles size={17} color="var(--teal)" />
              Live Resume Draft Editor
            </h3>
            <div className="row-gap">
              <select
                aria-label="DOCX Export Template"
                className="select"
                style={{ width: 'auto', padding: '5px 8px', fontSize: '0.78rem' }}
                value={docxTemplate}
                onChange={(e) => setDocxTemplate(e.target.value as DocxTemplateId)}
              >
                <option value="classic">Classic Executive</option>
                <option value="modern">Modern Tech</option>
                <option value="compact">Compact 1-Page</option>
              </select>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  downloadDocxResume(
                    `${report.parsed.contact.name.replace(/\s+/g, '_')}_Optimized_Resume.docx`,
                    resumeText,
                    docxTemplate,
                  )
                }
              >
                <Download size={14} /> Export .DOCX
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isReanalyzing}
                onClick={() => onReanalyzeDraft('Applied bullet & draft improvements')}
              >
                <RefreshCw size={14} />
                {isReanalyzing ? 'Scoring...' : 'Re-Score & Save Version'}
              </button>
            </div>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
            Click <strong>Apply to Draft</strong> on any rewrite card or edit directly below. Replace bracketed placeholders like <code>[X%]</code> with your real metrics, then re-score to track progress!
          </p>
          <textarea
            aria-label="Live Resume Draft Editor"
            className="textarea"
            style={{ minHeight: 460 }}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
