import { CheckCircle2, Cpu, FileSearch, AlertCircle, PlusCircle, Users } from 'lucide-react';
import type { FullAnalysisReport } from '../types/resume';

export function SkillGapView({ report }: { report: FullAnalysisReport }) {
  const { match } = report;

  const priorityPill = (priority: 'High' | 'Medium' | 'Low') => {
    if (priority === 'High') return 'pill-red';
    if (priority === 'Medium') return 'pill-amber';
    return 'pill-muted';
  };

  return (
    <div className="stack-md">
      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Cpu size={17} color="var(--accent)" />
              Technical Skills Identified ({match.technicalSkills?.length || 0})
            </h3>
            <span className="pill pill-accent">Hard Skills &amp; Tools</span>
          </div>
          <div className="chip-wrap">
            {match.technicalSkills && match.technicalSkills.length > 0 ? (
              match.technicalSkills.map((s) => (
                <span key={s.canonical} className="pill pill-accent" title={s.category}>
                  {s.canonical}
                </span>
              ))
            ) : (
              <span className="muted">No technical skills identified yet.</span>
            )}
          </div>
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Users size={17} color="var(--teal)" />
              Non-Technical &amp; Soft Skills ({match.nonTechnicalSkills?.length || 0})
            </h3>
            <span className="pill pill-muted">Leadership, Process &amp; Soft</span>
          </div>
          <div className="chip-wrap">
            {match.nonTechnicalSkills && match.nonTechnicalSkills.length > 0 ? (
              match.nonTechnicalSkills.map((s) => (
                <span key={s.canonical} className="pill pill-green" title={s.category}>
                  {s.canonical}
                </span>
              ))
            ) : (
              <span className="muted">
                No explicit non-technical competencies detected (consider highlighting communication, collaboration, or agile ownership).
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <CheckCircle2 size={17} color="var(--green)" />
              Matched Strengths ({match.matchedSkills.length})
            </h3>
            <span className="pill pill-green">{match.skillCoverageScore}% weighted match</span>
          </div>
          <div className="chip-wrap">
            {match.matchedSkills.length === 0 ? (
              <span className="muted">No direct JD skill matches found yet.</span>
            ) : (
              match.matchedSkills.map((s) => (
                <span key={s.skill} className="pill pill-green" title={`Category: ${s.category}`}>
                  {s.skill}
                  <span style={{ opacity: 0.75, fontSize: '0.7rem' }}>
                    {s.inExperience ? '· Exp' : s.inSkillsSection ? '· Skills' : ''}
                  </span>
                </span>
              ))
            )}
          </div>

          {match.bonusSkills.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <div className="kpi-label" style={{ marginBottom: 6 }}>
                Additional Value-Add Skills on Resume ({match.bonusSkills.length})
              </div>
              <div className="chip-wrap">
                {match.bonusSkills.map((b) => (
                  <span key={b.skill} className="pill pill-muted">
                    {b.skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <AlertCircle size={17} color="var(--red)" />
              Missing Skills Ranked by Hiring Priority ({match.missingSkills.length})
            </h3>
            <span className="pill pill-accent">Track: {match.track.label}</span>
          </div>

          {match.missingSkills.length === 0 ? (
            <div className="pill pill-green">Zero skill gaps detected against this JD!</div>
          ) : (
            <div className="stack-sm" style={{ maxHeight: 360, overflowY: 'auto' }}>
              {match.missingSkills.map((gap) => (
                <div
                  key={gap.skill}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <div className="row-between">
                    <div className="row-gap">
                      <PlusCircle size={15} color="var(--amber)" />
                      <strong>{gap.skill}</strong>
                      <span className="dim" style={{ fontSize: '0.76rem' }}>({gap.category})</span>
                    </div>
                    <span className={`pill ${priorityPill(gap.priority)}`}>
                      {gap.priority} · {gap.label}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
                    {gap.suggestion}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card card-3d stack-sm">
        <h3 className="card-title">
          <FileSearch size={17} color="var(--teal)" />
          Semantic JD Requirement Evidence Highlighter
        </h3>
        {match.evidenceHighlights.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Paste a Job Description on the Intake tab to inspect line-by-line semantic requirement matching.
          </p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>JD Requirement</th>
                <th>Fit</th>
                <th>Best Matching Resume Evidence</th>
              </tr>
            </thead>
            <tbody>
              {match.evidenceHighlights.map((ev, i) => (
                <tr key={i}>
                  <td style={{ width: '44%' }}>{ev.jdRequirement}</td>
                  <td style={{ width: '14%' }}>
                    <span
                      className={`pill ${
                        ev.matchStrength === 'Strong'
                          ? 'pill-green'
                          : ev.matchStrength === 'Partial'
                            ? 'pill-amber'
                            : 'pill-red'
                      }`}
                    >
                      {ev.matchStrength} ({ev.confidence}%)
                    </span>
                  </td>
                  <td>
                    {ev.matchedSnippet ? (
                      <div>
                        <div className="dim" style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                          {ev.matchedSection}
                        </div>
                        <div>{ev.matchedSnippet}</div>
                      </div>
                    ) : (
                      <span className="dim">No strong semantic match found — consider addressing this requirement directly.</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {match.skillHeatmap && match.skillHeatmap.length > 0 && (
        <div className="card card-3d stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Cpu size={17} color="var(--accent)" />
              Skill Density &amp; Section Placement Heatmap
            </h3>
            <span className="pill pill-muted">Verify skills appear in Experience/Projects, not just Skills</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Skill</th>
                  <th>Status</th>
                  <th>Summary</th>
                  <th>Skills List</th>
                  <th>Experience</th>
                  <th>Projects</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {match.skillHeatmap.map((row) => {
                  const heatCell = (count: number) => (
                    <span
                      className={`pill ${count >= 2 ? 'pill-green' : count === 1 ? 'pill-accent' : 'pill-muted'}`}
                      style={{ minWidth: 32, justifyContent: 'center' }}
                    >
                      {count}
                    </span>
                  );
                  return (
                    <tr key={row.skill}>
                      <td><strong>{row.skill}</strong></td>
                      <td>
                        <span
                          className={`pill ${
                            row.status === 'matched'
                              ? 'pill-green'
                              : row.status === 'missing'
                                ? 'pill-red'
                                : 'pill-muted'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td>{heatCell(row.summaryHits)}</td>
                      <td>{heatCell(row.skillsHits)}</td>
                      <td>{heatCell(row.experienceHits)}</td>
                      <td>{heatCell(row.projectsHits)}</td>
                      <td><strong>{row.totalHits}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
