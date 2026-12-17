import { useCallback, useEffect, useRef, useState } from 'react';

export interface CinematicIntroProps {
  onEnter: () => void;
  brandTitle?: string;
  tagline?: string;
}

const LOADING_PHASES = [
  { min: 0, label: 'Initializing Quantum NLP Parser...' },
  { min: 24, label: 'Extracting Document Structure & Entities...' },
  { min: 50, label: 'Calibrating Semantic ATS Matrix...' },
  { min: 76, label: 'Synchronizing 3D Career Core...' },
  { min: 100, label: 'SYSTEM READY — LAUNCHING PLATFORM' },
];

const TELEMETRY_TAGS = [
  { threshold: 18, code: 'OCR // SYNC' },
  { threshold: 45, code: 'NLP // VECTOR' },
  { threshold: 72, code: 'ATS // CALIBRATED' },
  { threshold: 96, code: 'CORE // ONLINE' },
];

function getPhaseLabel(pct: number): string {
  let active = LOADING_PHASES[0].label;
  for (const p of LOADING_PHASES) {
    if (pct >= p.min) active = p.label;
  }
  return active;
}

export function CinematicIntro({
  onEnter,
  brandTitle = 'Smart AI Resume Analyzer',
  tagline = 'AI-Powered Resume Intelligence',
}: CinematicIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressPctRef = useRef<HTMLSpanElement | null>(null);
  const progressTrackRef = useRef<HTMLDivElement | null>(null);
  const readyTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const dismissedRef = useRef(false);

  const [milestonePct, setMilestonePct] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState(LOADING_PHASES[0].label);
  const [loadComplete, setLoadComplete] = useState(false);
  const [exiting, setExiting] = useState(false);

  const triggerExit = useCallback(
    (exitDelay = 520) => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (readyTimerRef.current !== null) window.clearTimeout(readyTimerRef.current);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      try {
        window.sessionStorage?.setItem('sara_intro_seen', '1');
      } catch {
        // Ignore storage errors in restricted contexts
      }
      setExiting(true);
      exitTimerRef.current = window.setTimeout(() => {
        onEnter();
      }, exitDelay);
    },
    [onEnter],
  );

  // Lock page scrolling while intro overlay is active & allow Escape to skip
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerExit(340);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [triggerExit]);

  // Unified 60fps loop: drives progress clock + pooled 3D Neural Field + Shockwave Pulses + Data Streams
  useEffect(() => {
    const syncBarDom = (norm: number, pct: number) => {
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${norm.toFixed(4)})`;
      }
      if (progressPctRef.current) {
        progressPctRef.current.textContent = `${pct}%`;
      }
      if (progressTrackRef.current) {
        progressTrackRef.current.setAttribute('aria-valuenow', String(pct));
      }
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let seenInSession = false;
    try {
      seenInSession = window.sessionStorage?.getItem('sara_intro_seen') === '1';
    } catch {
      seenInSession = false;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') || null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rot = 0;
    let lastPulsePct = 0;
    const pulses: { r: number; alpha: number }[] = [];

    const nodeCount = width < 640 ? 40 : 72;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const sphere = Array.from({ length: nodeCount }, (_, i) => {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const rad = 210 + (i % 4) * 24;
      return {
        x: Math.cos(theta) * r * rad,
        y: y * rad,
        z: Math.sin(theta) * r * rad,
        teal: i % 3 === 0,
        size: i % 5 === 0 ? 2.4 : 1.4,
      };
    });

    // Pre-allocated projection buffer (zero per-frame object allocation)
    const projected = sphere.map((n) => ({
      sx: 0,
      sy: 0,
      rz: 0,
      s: 1,
      teal: n.teal,
      size: n.size,
    }));

    const streamCount = width < 640 ? 18 : 34;
    const motes = Array.from({ length: streamCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -0.35 - Math.random() * 0.55,
      len: 10 + Math.random() * 18,
      tailColor: i % 2 === 0 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(129, 140, 248, 0.14)',
      headColor: i % 2 === 0 ? 'rgba(56, 189, 248, 0.36)' : 'rgba(129, 140, 248, 0.36)',
    }));

    const resize = () => {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawCanvas = (pct: number, norm: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height * 0.42;
      const fov = 460;

      if (!reducedMotion) {
        rot += 0.005 + norm * 0.0045;
      }

      if (pct >= lastPulsePct + 25 || (pct === 100 && lastPulsePct < 100)) {
        lastPulsePct = pct === 100 ? 100 : Math.floor(pct / 25) * 25;
        pulses.push({ r: 65, alpha: 0.55 });
      }

      // Two-segment pooled cyber streaks (avoids per-frame CanvasGradient creation)
      ctx.lineWidth = 1.2;
      for (let i = 0; i < motes.length; i += 1) {
        const m = motes[i];
        if (!reducedMotion) {
          m.y += m.vy * (1 + norm * 0.6);
          if (m.y < -30) {
            m.y = height + 30;
            m.x = Math.random() * width;
          }
        }
        const midY = m.y + m.len * 0.45;
        ctx.strokeStyle = m.headColor;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x, midY);
        ctx.stroke();

        ctx.strokeStyle = m.tailColor;
        ctx.beginPath();
        ctx.moveTo(m.x, midY);
        ctx.lineTo(m.x, m.y + m.len);
        ctx.stroke();
      }

      // Expanding telemetry shockwave rings
      ctx.lineWidth = 1.5;
      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const p = pulses[i];
        p.r += 4.2;
        p.alpha *= 0.965;
        if (p.alpha < 0.02) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(45, 212, 191, ${p.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3D Neural Lattice projection (mutating pre-allocated pool)
      const cosY = Math.cos(rot);
      const sinY = Math.sin(rot);
      const tiltX = Math.sin(rot * 0.6) * 0.25;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const expand = 0.85 + norm * 0.22;

      for (let i = 0; i < sphere.length; i += 1) {
        const n = sphere[i];
        const out = projected[i];
        const x0 = n.x * expand;
        const y0 = n.y * expand;
        const z0 = n.z * expand;
        const x1 = x0 * cosY - z0 * sinY;
        const z1 = z0 * cosY + x0 * sinY;
        const y2 = y0 * cosX - z1 * sinX;
        const z2 = z1 * cosX + y0 * sinX;
        const s = fov / (fov + z2 + 130);
        out.sx = cx + x1 * s;
        out.sy = cy + y2 * s;
        out.rz = z2;
        out.s = s;
      }

      const linkSq = width < 640 ? 5400 : 8800;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < projected.length; i += 1) {
        const a = projected[i];
        if (a.rz > 130) continue;
        for (let j = i + 1; j < projected.length; j += 1) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkSq) {
            const alpha = (1 - d2 / linkSq) * (0.09 + norm * 0.14);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < projected.length; i += 1) {
        const p = projected[i];
        const alpha = Math.max(0.14, Math.min(0.88, (210 - p.rz) / 310));
        ctx.fillStyle = p.teal ? `rgba(45, 212, 191, ${alpha})` : `rgba(96, 165, 250, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.size * p.s, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reducedMotion) {
      drawCanvas(100, 1);
      syncBarDom(1, 100);
      setMilestonePct(100);
      setPhaseLabel(LOADING_PHASES[LOADING_PHASES.length - 1].label);
      setLoadComplete(true);
      readyTimerRef.current = window.setTimeout(() => triggerExit(220), 400);
      return () => {
        window.removeEventListener('resize', resize);
        if (readyTimerRef.current !== null) window.clearTimeout(readyTimerRef.current);
        if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      };
    }

    const duration = seenInSession ? 1350 : 3800;
    const startTime = performance.now();
    let lastPhase = LOADING_PHASES[0].label;
    let lastTelemetryStage = 0;
    let completedBoot = false;

    const frame = (now: number) => {
      if (dismissedRef.current) return;
      const raw = Math.min(1, (now - startTime) / duration);
      const eased =
        raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      const pct = Math.min(100, Math.round(eased * 100));

      syncBarDom(eased, pct);

      const nextPhase = getPhaseLabel(pct);
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhaseLabel(nextPhase);
      }

      const nextStage = TELEMETRY_TAGS.filter((t) => pct >= t.threshold).length;
      if (nextStage !== lastTelemetryStage) {
        lastTelemetryStage = nextStage;
        setMilestonePct(pct);
      }

      drawCanvas(pct, eased);

      if (raw >= 1 && !completedBoot) {
        completedBoot = true;
        setLoadComplete(true);
        readyTimerRef.current = window.setTimeout(() => triggerExit(520), seenInSession ? 260 : 460);
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      if (readyTimerRef.current !== null) window.clearTimeout(readyTimerRef.current);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
  }, [triggerExit]);

  return (
    <section
      id="sara-intro-overlay"
      className={`intro-overlay ${exiting ? 'intro-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Smart AI Resume Analyzer Loading Screen"
    >
      <div className="sara-hud-grid" aria-hidden="true" />
      <canvas ref={canvasRef} className="intro-canvas" aria-hidden="true" />
      <div className="intro-aurora intro-aurora-a" aria-hidden="true" />
      <div className="intro-aurora intro-aurora-b" aria-hidden="true" />

      <div className="intro-stage">
        {/* 3D Holographic Containment Rings + Resume Laser Scanner */}
        <div className={`sara-holo-chamber ${loadComplete ? 'is-ready' : ''}`} aria-hidden="true">
          <div className="sara-holo-ring sara-ring-1" />
          <div className="sara-holo-ring sara-ring-2" />
          <div className="sara-holo-ring sara-ring-3" />

          <div className="sara-scanner-frame">
            <span className="sara-reticle tl" />
            <span className="sara-reticle tr" />
            <span className="sara-reticle bl" />
            <span className="sara-reticle br" />

            <div className="sara-doc-wireframe">
              <div className="sara-laser-line" />
              <div className="sara-doc-head">
                <div className="sara-doc-avatar" />
                <div className="sara-doc-lines">
                  <div className="sara-bar accent sara-w85" />
                  <div className="sara-bar sara-w55" />
                </div>
              </div>
              <div className="sara-bar sara-w100" />
              <div className="sara-bar sara-w85" />
              <div className="sara-bar teal sara-w70" />
              <div className="sara-bar sara-w100" />
              <div className="sara-bar sara-w55" />
              <div className="sara-bar accent sara-w40" />
            </div>
          </div>
        </div>

        {/* Subsystem Telemetry Pills */}
        <div className="sara-telemetry-row" aria-hidden="true">
          {TELEMETRY_TAGS.map((tag) => (
            <span
              key={tag.code}
              className={`sara-telemetry-chip ${milestonePct >= tag.threshold ? 'active' : ''}`}
            >
              <span className="sara-t-dot" />
              {tag.code}
            </span>
          ))}
        </div>

        <div className="intro-brand-block">
          <h1 className="sara-title">{brandTitle}</h1>
          <p className="sara-subtitle">{tagline}</p>
        </div>

        {/* Dynamic Progress Bar + Digital Percentage */}
        <div className="sara-action-slot">
          <div className="sara-progress-wrap">
            <div className="sara-progress-meta">
              <span className={`sara-status-text ${loadComplete ? 'is-ready' : ''}`}>
                {phaseLabel}
              </span>
              <span ref={progressPctRef} className="sara-progress-pct">
                0%
              </span>
            </div>
            <div
              ref={progressTrackRef}
              className="sara-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
            >
              <div ref={progressFillRef} className="sara-progress-fill" />
            </div>
          </div>
          <button
            type="button"
            className="sara-skip-btn"
            onClick={() => triggerExit(340)}
            aria-label="Skip intro animation"
          >
            Skip Intro · Esc
          </button>
        </div>
      </div>
    </section>
  );
}
