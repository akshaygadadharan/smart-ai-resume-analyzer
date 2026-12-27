import { useCallback, useEffect, useRef, useState } from 'react';

export interface CinematicIntroProps {
  onEnter: () => void;
  brandTitle?: string;
  tagline?: string;
}

interface CinemaScene {
  id: number;
  minPct: number;
  code: string;
  kicker: string;
  headline: string;
  subline: string;
}

const CINEMA_SCENES: CinemaScene[] = [
  {
    id: 1,
    minPct: 0,
    code: 'SCENE 01 // SIGNAL EXTRACTION',
    kicker: 'DOCUMENT INTELLIGENCE ENGINE',
    headline: 'EVERY RESUME HOLDS A HIDDEN SIGNAL',
    subline: 'Column-aware PDF & DOCX parsing reconstructs projects, skills, and experience.',
  },
  {
    id: 2,
    minPct: 25,
    code: 'SCENE 02 // NEURAL NLP MATRIX',
    kicker: 'SEMANTIC DIAGNOSTIC CORE',
    headline: 'AI THAT READS CONTEXT — NOT JUST WORDS',
    subline: 'BM25 semantic similarity, security sanitization, and word-boundary skill clusters.',
  },
  {
    id: 3,
    minPct: 50,
    code: 'SCENE 03 // CAREER ALIGNMENT',
    kicker: 'PRECISION MATCH & COACHING',
    headline: 'UNCOVER GAPS. REWRITE IMPACT. PREPARE TO WIN.',
    subline: 'ATS audits, bullet rewrites, course roadmaps, and tailored interview questions.',
  },
  {
    id: 4,
    minPct: 75,
    code: 'SCENE 04 // SYSTEM ONLINE',
    kicker: 'INTELLIGENT CAREER ARCHITECTURE',
    headline: 'SMART AI RESUME ANALYZER',
    subline: 'Turn Your Resume Into Your Career Advantage.',
  },
];

const ORBIT_BADGES = [
  'PDF // COLUMN PARSER',
  'NLP // BM25 ENGINE',
  'ZERO-SSRF // GUARDED',
  'ATS // 95+ AUDIT',
  'CAREER // 97% FIT',
  'INTERVIEW // READY',
];

function getSceneIndex(pct: number): number {
  let idx = 0;
  for (let i = 0; i < CINEMA_SCENES.length; i += 1) {
    if (pct >= CINEMA_SCENES[i].minPct) idx = i;
  }
  return idx;
}

function formatTimecode(elapsedMs: number): string {
  const totalSec = Math.floor(elapsedMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  const frames = String(Math.floor(((elapsedMs % 1000) / 1000) * 60)).padStart(2, '0');
  return `00:${mins}:${secs}:${frames}`;
}

export function CinematicIntro({
  onEnter,
  brandTitle = 'Smart AI Resume Analyzer',
  tagline = 'Turn Your Resume Into Your Career Advantage.',
}: CinematicIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressTrackRef = useRef<HTMLDivElement | null>(null);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);
  const readyTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const dismissedRef = useRef(false);

  const [sceneIdx, setSceneIdx] = useState(0);
  const [exiting, setExiting] = useState(false);

  const triggerExit = useCallback(
    (exitDelay = 620) => {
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

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerExit(360);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [triggerExit]);

  useEffect(() => {
    const syncBar = (norm: number, pct: number, elapsedMs: number) => {
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${norm.toFixed(4)})`;
      }
      if (progressTrackRef.current) {
        progressTrackRef.current.setAttribute('aria-valuenow', String(pct));
      }
      if (timecodeRef.current) {
        timecodeRef.current.textContent = `${formatTimecode(elapsedMs)} · 60FPS HDR`;
      }
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') || null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rot = 0;
    let lastPulseScene = -1;
    const pulses: { r: number; alpha: number; color: string }[] = [];

    // 3D Starfield / Warp Streaks flying past camera (pooled)
    const starCount = width < 640 ? 45 : 95;
    const stars = Array.from({ length: starCount }, (_, i) => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 900,
      z: Math.random() * 1100 + 120,
      speed: 2.8 + (i % 5) * 1.15,
      teal: i % 3 === 0,
    }));

    // 3D Neural Lattice Core (Fibonacci Sphere, pooled)
    const nodeCount = width < 640 ? 42 : 76;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const sphere = Array.from({ length: nodeCount }, (_, i) => {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const rad = 215 + (i % 4) * 26;
      return {
        x: Math.cos(theta) * r * rad,
        y: y * rad,
        z: Math.sin(theta) * r * rad,
        teal: i % 3 === 0,
        size: i % 5 === 0 ? 2.6 : 1.45,
      };
    });

    const projected = sphere.map((n) => ({
      sx: 0,
      sy: 0,
      rz: 0,
      s: 1,
      teal: n.teal,
      size: n.size,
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

    const drawCinemaFrame = (norm: number, currentScene: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height * 0.45;
      const fov = 440;

      // Warp speed intensifies in Scene 3 (alignment surge) then settles smoothly in Scene 4 (title lock)
      const warpFactor =
        currentScene === 2 ? 3.2 : currentScene === 1 ? 1.8 : currentScene === 3 ? 0.65 : 1.0;

      if (!reducedMotion) {
        rot += (0.0045 + norm * 0.004) * (currentScene === 3 ? 0.55 : 1.15);
      }

      if (currentScene !== lastPulseScene) {
        lastPulseScene = currentScene;
        pulses.push({
          r: 45,
          alpha: 0.65,
          color: currentScene >= 2 ? '45, 212, 191' : '56, 189, 248',
        });
      }

      // 1. Anamorphic Starfield / Light Streaks (depth camera fly-through)
      ctx.lineWidth = 1.3;
      for (let i = 0; i < stars.length; i += 1) {
        const st = stars[i];
        const prevZ = st.z;
        if (!reducedMotion) {
          st.z -= st.speed * warpFactor;
          if (st.z <= 40) {
            st.z = 1150;
            st.x = (Math.random() - 0.5) * 1600;
            st.y = (Math.random() - 0.5) * 900;
            continue;
          }
        }
        const s1 = fov / st.z;
        const s0 = fov / Math.min(1150, prevZ + 18 * warpFactor);
        const x1 = cx + st.x * s1;
        const y1 = cy + st.y * s1;
        const x0 = cx + st.x * s0;
        const y0 = cy + st.y * s0;
        if (x1 < -50 || x1 > width + 50 || y1 < -50 || y1 > height + 50) continue;
        const alpha = Math.max(0.08, Math.min(0.65, (1150 - st.z) / 950));
        ctx.strokeStyle = st.teal
          ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
          : `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // 2. Scene Cut Shockwaves
      ctx.lineWidth = 1.6;
      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const p = pulses[i];
        p.r += 6.2;
        p.alpha *= 0.955;
        if (p.alpha < 0.02) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Camera Dolly on 3D Neural Lattice
      const cosY = Math.cos(rot);
      const sinY = Math.sin(rot);
      const tiltX = Math.sin(rot * 0.55) * 0.28;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const expand = 0.78 + norm * 0.36;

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
        const s = fov / (fov + z2 + 125);
        out.sx = cx + x1 * s;
        out.sy = cy + y2 * s;
        out.rz = z2;
        out.s = s;
      }

      const linkSq = width < 640 ? 5800 : 9400;
      const edgeBoost = currentScene >= 1 ? 0.16 : 0.07;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < projected.length; i += 1) {
        const a = projected[i];
        if (a.rz > 135) continue;
        for (let j = i + 1; j < projected.length; j += 1) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkSq) {
            const alpha = (1 - d2 / linkSq) * (edgeBoost + norm * 0.12);
            ctx.strokeStyle =
              currentScene >= 2
                ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
                : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < projected.length; i += 1) {
        const p = projected[i];
        const alpha = Math.max(0.16, Math.min(0.92, (220 - p.rz) / 310));
        ctx.fillStyle = p.teal ? `rgba(45, 212, 191, ${alpha})` : `rgba(96, 165, 250, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.size * p.s, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reducedMotion) {
      drawCinemaFrame(1, 3);
      syncBar(1, 100, 0);
      setSceneIdx(3);
      readyTimerRef.current = window.setTimeout(() => triggerExit(240), 420);
      return () => {
        window.removeEventListener('resize', resize);
        if (readyTimerRef.current !== null) window.clearTimeout(readyTimerRef.current);
        if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      };
    }

    // 4 scenes x 2.05s each = 8.2s total so every scene holds cleanly for 2 seconds
    const duration = 8200;
    const startTime = performance.now();
    let lastScene = 0;
    let completedBoot = false;

    const frame = (now: number) => {
      if (dismissedRef.current) return;
      const elapsed = now - startTime;
      const raw = Math.min(1, elapsed / duration);
      // Linear progress ensures each of the 4 scenes gets an equal ~2.05s hold
      const pct = Math.min(100, Math.round(raw * 100));
      const nextScene = getSceneIndex(pct);

      syncBar(raw, pct, elapsed);

      if (nextScene !== lastScene) {
        lastScene = nextScene;
        setSceneIdx(nextScene);
      }

      drawCinemaFrame(raw, nextScene);

      if (raw >= 1 && !completedBoot) {
        completedBoot = true;
        readyTimerRef.current = window.setTimeout(() => triggerExit(620), 650);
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

  const activeScene = CINEMA_SCENES[sceneIdx];

  return (
    <section
      id="sara-intro-overlay"
      className={`intro-overlay cinema-mode scene-active-${activeScene.id} ${exiting ? 'intro-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Smart AI Resume Analyzer Cinematic Sequence"
    >
      {/* Film Atmosphere: Deep Backdrop, Camera Push Layer, Scanlines, Grain, Vignette & Letterbox */}
      <div className="cinema-backdrop" aria-hidden="true" />
      <canvas ref={canvasRef} className="intro-canvas" aria-hidden="true" />
      <div className="cinema-scanlines" aria-hidden="true" />
      <div className="cinema-grain" aria-hidden="true" />
      <div className="cinema-vignette" aria-hidden="true" />
      <div className="cinema-lens-flare" aria-hidden="true" />

      {/* Top & Bottom Anamorphic Letterbox Bars */}
      <div className="cinema-bar cinema-bar-top" aria-hidden="true">
        <span className="cinema-meta-left">
          <span className="cinema-rec-dot" />
          {activeScene.code}
        </span>
        <span ref={timecodeRef} className="cinema-meta-right">
          00:00:00:00 · 60FPS HDR
        </span>
      </div>

      <div className="cinema-stage">
        {/* Central Visual Act Switching Smoothly Between Storyboard Shots */}
        <div className="cinema-viewport" aria-hidden="true">
          {sceneIdx === 0 && (
            <div key="shot-1" className="cinema-shot cinema-shot-1">
              <div className="sara-holo-chamber">
                <div className="sara-holo-ring sara-ring-1" />
                <div className="sara-holo-ring sara-ring-2" />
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
                    <div className="sara-bar accent sara-w40" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {sceneIdx === 1 && (
            <div key="shot-2" className="cinema-shot cinema-shot-2">
              <div className="cinema-nlp-core">
                <div className="sara-holo-ring sara-ring-1" />
                <div className="sara-holo-ring sara-ring-3" />
                <div className="cinema-core-orb">
                  <span className="cinema-core-glyph">NLP</span>
                  <span className="cinema-core-sub">BM25 // GUARD</span>
                </div>
                <div className="cinema-orbit-tags">
                  {ORBIT_BADGES.map((badge, i) => (
                    <span key={badge} className={`cinema-orbit-chip liquid-glass-rim chip-${i + 1}`}>
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {sceneIdx === 2 && (
            <div key="shot-3" className="cinema-shot cinema-shot-3">
              <div className="cinema-match-hud">
                <div className="cinema-hud-card liquid-glass-rim">
                  <span className="cinema-hud-label">SEMANTIC ROLE FIT</span>
                  <span className="cinema-hud-score">97%</span>
                  <div className="cinema-hud-bars">
                    <span className="cinema-hud-pill active">ATS STRUCTURE 95</span>
                    <span className="cinema-hud-pill active">ZERO-SSRF LOCKED</span>
                    <span className="cinema-hud-pill">SKILL GAPS MAPPED</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sceneIdx === 3 && (
            <div key="shot-4" className="cinema-shot cinema-shot-4">
              <div className="cinema-title-emblem">
                <div className="cinema-emblem-crest" />
                <span className="cinema-studio-kicker">{activeScene.kicker}</span>
                <h1 className="cinema-hero-title">{brandTitle}</h1>
                <p className="cinema-hero-tagline">{tagline}</p>
              </div>
            </div>
          )}
        </div>

        {/* Subtitle / Trailer Caption Beat for Scenes 1–3 */}
        {sceneIdx < 3 && (
          <div key={`caption-${activeScene.id}`} className="cinema-caption-block">
            <span className="cinema-kicker">{activeScene.kicker}</span>
            <h2 className="cinema-headline">{activeScene.headline}</h2>
            <p className="cinema-subline">{activeScene.subline}</p>
          </div>
        )}
      </div>

      {/* Bottom Anamorphic Letterbox Bar with Timeline Scrubber & Skip */}
      <div className="cinema-bar cinema-bar-bottom">
        <div className="cinema-timeline-wrap">
          <div className="cinema-chapters" aria-hidden="true">
            {CINEMA_SCENES.map((sc, idx) => (
              <span
                key={sc.id}
                className={`cinema-chapter-pip ${idx === sceneIdx ? 'current' : idx < sceneIdx ? 'done' : ''}`}
              >
                0{sc.id}
              </span>
            ))}
          </div>
          <div
            ref={progressTrackRef}
            className="sara-progress-track cinema-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            aria-label="Cinematic intro playback progress"
          >
            <div ref={progressFillRef} className="sara-progress-fill" />
          </div>
        </div>

        <button
          type="button"
          className="sara-skip-btn cinema-skip"
          onClick={() => triggerExit(360)}
          aria-label="Skip intro sequence"
        >
          Skip Intro · Esc
        </button>
      </div>
    </section>
  );
}
