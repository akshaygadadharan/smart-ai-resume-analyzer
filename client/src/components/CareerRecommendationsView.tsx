import { ArrowUpRight, BookOpen, Briefcase, CheckCircle2, Compass, DollarSign, GraduationCap } from 'lucide-react';
import type { FullAnalysisReport } from '../types/resume';

interface CareerRecommendationsViewProps {
  report: FullAnalysisReport;
  onSelectTrack: (trackId: string) => void;
}

export function CareerRecommendationsView({
  report,
  onSelectTrack,
}: CareerRecommendationsViewProps) {
  const { recommendedRoles = [], recommendedCourses = [], compensationEstimate, match } = report;

  const fmtUsd = (n: number) => `$${Math.round(n / 1000)}k`;

  return (
    <div className="stack-md">
      {compensationEstimate && (
        <div className="holo-banner holo-scan">
          <div className="row-between">
            <div>
              <span className="pill pill-accent" style={{ marginBottom: 6 }}>
                <DollarSign size={12} /> Market Compensation &amp; Readiness Benchmark
              </span>
              <h3 style={{ margin: '4px 0', fontSize: '1.15rem' }}>
                {compensationEstimate.readinessTier} · {fmtUsd(compensationEstimate.minUsd)} – {fmtUsd(compensationEstimate.maxUsd)} USD
              </h3>
              <p className="muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                {compensationEstimate.note}
              </p>
            </div>
            <div className="row-gap">
              <div className="kpi-card">
                <div className="kpi-label">Current Median</div>
                <div className="kpi-value" style={{ fontSize: '1.35rem', color: 'var(--teal)' }}>
                  {fmtUsd(compensationEstimate.medianUsd)}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">With Gap Closure</div>
                <div className="kpi-value" style={{ fontSize: '1.35rem', color: 'var(--green)' }}>
                  {fmtUsd(compensationEstimate.upsideWithGapClosureUsd)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card card-3d stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <Briefcase size={18} color="var(--accent)" />
              Career Recommendation — Best-Fit Job Roles
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
              Roles ranked by your detected technical &amp; non-technical skills, projects, and experience depth.
            </p>
          </div>
          <span className="pill pill-accent">Top {recommendedRoles.length} Matches</span>
        </div>

        <div className="grid-2">
          {recommendedRoles.map((role, idx) => (
            <div
              key={role.roleId}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '14px 16px',
                background: 'var(--bg-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div className="row-between">
                <div>
                  <span className="dim" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                    #{idx + 1} · {role.levelLabel}
                  </span>
                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{role.title}</div>
                </div>
                <span
                  className={`pill ${
                    role.fitScore >= 75 ? 'pill-green' : role.fitScore >= 55 ? 'pill-amber' : 'pill-muted'
                  }`}
                >
                  {role.fitScore}% Fit
                </span>
              </div>

              <div className="muted" style={{ fontSize: '0.82rem' }}>{role.summary}</div>
              <div style={{ fontSize: '0.81rem' }}>{role.reason}</div>

              {role.matchedSkills.length > 0 && (
                <div className="chip-wrap">
                  {role.matchedSkills.slice(0, 5).map((s) => (
                    <span key={s} className="pill pill-green">
                      <CheckCircle2 size={11} /> {s}
                    </span>
                  ))}
                </div>
              )}

              <div className="row-between" style={{ marginTop: 'auto', paddingTop: 4 }}>
                <span className="dim" style={{ fontSize: '0.76rem' }}>
                  {role.missingSkills.length > 0
                    ? `To strengthen: ${role.missingSkills.slice(0, 3).join(', ')}`
                    : 'Core stack aligned'}
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-teal"
                  onClick={() => onSelectTrack(role.trackId)}
                >
                  <Compass size={13} />
                  {match.track.id === role.trackId ? 'Active Track' : 'Benchmark Track'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card stack-sm">
        <div className="row-between">
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>
              <GraduationCap size={18} color="var(--teal)" />
              Course Recommendations for Missing Skills
            </h3>
            <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
              Curated courses &amp; hands-on labs mapped directly to your priority skill gaps and career track.
            </p>
          </div>
          <span className="pill pill-muted">{recommendedCourses.length} Recommended Courses</span>
        </div>

        <div className="grid-2">
          {recommendedCourses.map((course) => (
            <div
              key={`${course.skill}-${course.title}`}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '13px 15px',
                background: 'var(--bg-elevated)',
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
              }}
            >
              <div className="row-between">
                <span className="pill pill-accent">
                  <BookOpen size={12} /> {course.skill}
                </span>
                <span
                  className={`pill ${
                    course.priority === 'High'
                      ? 'pill-red'
                      : course.priority === 'Medium'
                        ? 'pill-amber'
                        : 'pill-green'
                  }`}
                >
                  {course.priority} Priority
                </span>
              </div>

              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{course.title}</div>
              <div className="muted" style={{ fontSize: '0.81rem' }}>
                {course.provider} · {course.level} · {course.duration} · <strong>{course.cost}</strong>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                <a
                  href={course.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  Open Course <ArrowUpRight size={13} />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
