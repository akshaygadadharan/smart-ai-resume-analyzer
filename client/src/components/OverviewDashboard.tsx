import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Compass,
  GraduationCap,
  Sliders,
  Square,
  TrendingUp,
} from 'lucide-react';
import type { FullAnalysisReport } from '../types/resume';
import { Neural3DCanvas } from './Neural3DCanvas';

interface OverviewDashboardProps {
  report: FullAnalysisReport;
  fxEnabled: boolean;
  onNavigateTab: (tab: string) => void;
}

function ScoreGauge({ label, value, color }: { label: string; value: number; color: string }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const [displayValue, setDisplayValue] = useState(clamped);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayValue(clamped);
      return;
    }

    let raf = 0;
    const duration = 750;
    const start = performance.now();
    setDisplayValue(0);

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(Math.round(clamped * eased));
      if (t < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(clamped);
      }
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [clamped]);

  const offset = circumference - (displayValue / 100) * circumference;

  return (
    <div className="kpi-card score-kpi-card">
      <svg width="92" height="92" viewBox="0 0 92 92" aria-label={`${label}: ${clamped} out of 100`}>
        <circle cx="46" cy="46" r={radius} fill="none" stroke="var(--bg-muted)" strokeWidth="8" />
        <circle
          className="gauge-ring-progress"
          cx="46"
          cy="46"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 46 46)"
        />
        <text
          x="46"
          y="51"
          textAnchor="middle"
          fill="var(--text)"
          fontSize="18"
          fontWeight="800"
        >
          {displayValue}
        </text>
      </svg>
      <div>
        <div className="kpi-label">{label}</div>
        <div className="muted kpi-subtext">
          {clamped >= 82
            ? 'Strong Readiness'
            : clamped >= 65
              ? 'Competitive · Polishable'
              : 'Needs Targeted Fixes'}
        </div>
      </div>
    </div>
  );
}

function BenchmarkRadarSvg({
  candidate,
  benchmark,
}: {
  candidate: Record<string, number>;
  benchmark: Record<string, number>;
}) {
  const axes = Object.keys(candidate);
  const cx = 175;
  const cy = 148;
  const maxR = 96;

  const toCoords = (vals: number[]) =>
    vals.map((v, i) => {
      const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
      const r = (Math.max(0, Math.min(100, v)) / 100) * maxR;
      return {
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
      };
    });

  const toPoints = (vals: number[]) =>
    toCoords(vals)
      .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');

  const candVals = axes.map((a) => candidate[a] || 0);
  const candCoords = toCoords(candVals);
  const candPoints = toPoints(candVals);
  const benchPoints = toPoints(axes.map((a) => benchmark[a] || 80));

  return (
    <svg viewBox="0 0 350 300" className="radar-svg">
      <defs>
        <linearGradient id="radarCandFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(59, 130, 246, 0.34)" />
          <stop offset="100%" stopColor="rgba(45, 212, 191, 0.24)" />
        </linearGradient>
      </defs>
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={toPoints(axes.map(() => ring))}
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
          strokeDasharray={ring < 100 ? '3 3' : undefined}
        />
      ))}
      {axes.map((axis, i) => {
        const angle = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
        const lx = cx + Math.cos(angle) * (maxR + 24);
        const ly = cy + Math.sin(angle) * (maxR + 18);
        return (
          <g key={axis}>
            <line
              x1={cx}
              y1={cy}
              x2={cx + Math.cos(angle) * maxR}
              y2={cy + Math.sin(angle) * maxR}
              stroke="var(--border)"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="var(--text-muted)"
              fontSize="10"
              fontWeight="600"
            >
              {axis}
            </text>
          </g>
        );
      })}
      <polygon
        className="radar-bench-poly"
        points={benchPoints}
        fill="rgba(45, 212, 191, 0.1)"
        stroke="var(--teal)"
        strokeWidth="2"
        strokeDasharray="5 3"
      />
      <g className="radar-cand-group">
        <polygon
          points={candPoints}
          fill="url(#radarCandFill)"
          stroke="var(--accent)"
          strokeWidth="2.5"
        />
        {candCoords.map((pt, idx) => (
          <circle
            key={axes[idx]}
            cx={pt.x}
            cy={pt.y}
            r="3.8"
            fill="#2dd4bf"
            stroke="#040711"
            strokeWidth="1.5"
          />
        ))}
      </g>
    </svg>
  );
}

export function OverviewDashboard({ report, fxEnabled, onNavigateTab }: OverviewDashboardProps) {
  const { atsAudit, match, bullets } = report;
  const [simulatedFixIds, setSimulatedFixIds] = useState<string[]>([]);
  const [showAllFixes, setShowAllFixes] = useState(false);

  const toggleSim = (id: string) => {
    setSimulatedFixIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const combinedFixes = useMemo(() => {
    const gapFixes = match.missingSkills.slice(0, 3).map((g) => ({
      id: `sim-gap-${g.skill}`,
      priority: g.priority,
      impactPoints: g.priority === 'High' ? 6 : 3,
      title: `Demonstrate ${g.skill} (${g.label}) in Skills / Experience`,
      section: 'Skill Alignment',
      instruction: g.suggestion || '',
    }));
    return [...atsAudit.fixChecklist, ...gapFixes].sort((a, b) => b.impactPoints - a.impactPoints);
  }, [atsAudit.fixChecklist, match.missingSkills]);

  const visibleFixes = showAllFixes ? combinedFixes : combinedFixes.slice(0, 3);
  const hiddenCount = Math.max(0, combinedFixes.length - 3);

  const projectedBoost = combinedFixes
    .filter((f) => simulatedFixIds.includes(f.id))
    .reduce((sum, f) => sum + f.impactPoints, 0);
  const projectedScore = Math.min(98, match.overallFitScore + projectedBoost);

  const scoreColor = (v: number) =>
    v >= 80 ? 'var(--green)' : v >= 62 ? 'var(--amber)' : 'var(--red)';

  return (
    <div className="stack-md">
      <Neural3DCanvas report={report} fxEnabled={fxEnabled} />

      <div className="grid-4">
        <ScoreGauge
          label="Overall Role Fit"
          value={match.overallFitScore}
          color={scoreColor(match.overallFitScore)}
        />
        <ScoreGauge
          label="ATS Compatibility"
          value={atsAudit.atsScore}
          color={scoreColor(atsAudit.atsScore)}
        />
        <ScoreGauge
          label="JD Semantic Match"
          value={match.semanticScore}
          color={scoreColor(match.semanticScore)}
        />
        <ScoreGauge
          label="Bullet Impact Avg"
          value={bullets.averageBulletScore}
          color={scoreColor(bullets.averageBulletScore)}
        />
      </div>

      {/* Top 3 Priority Fixes First + Animated Benchmark Radar */}
      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Sliders size={18} color="var(--teal)" />
              Top 3 Priority Fixes &amp; Score Simulator
            </h3>
            <span className="pill pill-green">
              Projected: {projectedScore}/100 ({projectedBoost > 0 ? `+${projectedBoost}` : '+0'} pts)
            </span>
          </div>
          <p className="muted kpi-subtext" style={{ margin: 0 }}>
            Highest-ROI improvements ranked first. Toggle any fix to simulate your projected score.
          </p>

          <div className="stack-sm">
            {combinedFixes.length === 0 ? (
              <div className="pill pill-green">
                <Award size={15} /> No major issues detected — resume is strongly optimized!
              </div>
            ) : (
              visibleFixes.map((item, idx) => {
                const checked = simulatedFixIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSim(item.id)}
                    className={`fix-sim-btn ${checked ? 'is-checked' : ''}`}
                  >
                    {checked ? (
                      <CheckSquare size={18} color="var(--teal)" className="fix-sim-icon" />
                    ) : (
                      <Square size={18} color="var(--text-dim)" className="fix-sim-icon" />
                    )}
                    <div className="fix-sim-body">
                      <div className="row-between">
                        <strong className="fix-sim-title">
                          #{idx + 1} · {item.title}
                        </strong>
                        <span
                          className={`pill ${
                            item.priority === 'High'
                              ? 'pill-red'
                              : item.priority === 'Medium'
                                ? 'pill-amber'
                                : 'pill-muted'
                          }`}
                        >
                          +{item.impactPoints} pts · {item.priority}
                        </span>
                      </div>
                      <div className="muted fix-sim-desc">{item.instruction}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {hiddenCount > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-hero-glass"
              onClick={() => setShowAllFixes((prev) => !prev)}
            >
              {showAllFixes ? (
                <>
                  <ChevronUp size={14} /> Show Top 3 Fixes Only
                </>
              ) : (
                <>
                  <ChevronDown size={14} /> Show {hiddenCount} More Fix{hiddenCount === 1 ? '' : 'es'}
                </>
              )}
            </button>
          )}

          <div className="row-gap" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-sm btn-cta-gradient"
              onClick={() => onNavigateTab('bullets')}
            >
              <TrendingUp size={14} /> Rewrite Weak Bullets ({bullets.weakCount})
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateTab('skills')}>
              Inspect Skill Gaps ({match.missingSkills.length})
            </button>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateTab('studio')}>
              Cover Letter &amp; Interview Prep
            </button>
            <button type="button" className="btn btn-sm btn-teal" onClick={() => onNavigateTab('careers')}>
              <GraduationCap size={14} /> Roles &amp; Courses
            </button>
          </div>
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Compass size={18} color="var(--accent)" />
              Career Track Benchmark ({match.track.label})
            </h3>
            <div className="row-gap" style={{ fontSize: '0.78rem' }}>
              <span className="pill pill-accent">Candidate</span>
              <span className="pill pill-teal-outline">Top-10% Bar</span>
            </div>
          </div>
          <BenchmarkRadarSvg
            key={report.analyzedAt}
            candidate={match.candidateRadar}
            benchmark={match.benchmarkRadar}
          />
          <div className="row-between radar-footer-meta">
            <span className="muted">
              Experience alignment: <strong>{match.experienceAlignmentNote}</strong>
            </span>
            <span className="muted">
              Skill match: <strong>{match.skillCoverageScore}%</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <Briefcase size={18} color="var(--accent)" />
              Top Recommended Job Roles
            </h3>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateTab('careers')}>
              View All Roles
            </button>
          </div>
          <div className="stack-sm">
            {(report.recommendedRoles || []).slice(0, 3).map((r) => (
              <div key={r.roleId} className="row-between glass-item-row">
                <div>
                  <strong className="glass-item-title">{r.title}</strong>
                  <div className="dim glass-item-sub">{r.reason}</div>
                </div>
                <span className={`pill ${r.fitScore >= 75 ? 'pill-green' : 'pill-accent'}`}>
                  {r.fitScore}% Fit
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card stack-sm">
          <div className="row-between">
            <h3 className="card-title" style={{ margin: 0 }}>
              <GraduationCap size={18} color="var(--teal)" />
              Skill Balance &amp; Recommended Courses
            </h3>
            <button type="button" className="btn btn-sm" onClick={() => onNavigateTab('careers')}>
              Open Courses ({report.recommendedCourses?.length || 0})
            </button>
          </div>
          <div className="row-gap">
            <span className="pill pill-accent">
              Technical Skills: {match.technicalSkills?.length || 0}
            </span>
            <span className="pill pill-green">
              Non-Technical Skills: {match.nonTechnicalSkills?.length || 0}
            </span>
          </div>
          <div className="stack-sm">
            {(report.recommendedCourses || []).slice(0, 3).map((c) => (
              <div key={`${c.skill}-${c.title}`} className="row-between glass-item-row">
                <div>
                  <strong className="glass-item-title">{c.title}</strong>
                  <div className="dim glass-item-sub">
                    {c.skill} · {c.provider} ({c.cost})
                  </div>
                </div>
                <span className="pill pill-muted">{c.duration}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
