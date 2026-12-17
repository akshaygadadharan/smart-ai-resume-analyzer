import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Pause, Play, Sparkles } from 'lucide-react';
import type { FullAnalysisReport } from '../types/resume';

interface Neural3DCanvasProps {
  report: FullAnalysisReport;
  fxEnabled: boolean;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  label?: string;
  color: string;
  radius: number;
  kind: 'lattice' | 'matched' | 'missing' | 'bonus';
}

function buildFibonacciSphere(count: number, radius: number): Point3D[] {
  const pts: Point3D[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    pts.push({
      x: Math.cos(theta) * r * radius,
      y: y * radius,
      z: Math.sin(theta) * r * radius,
      color: 'rgba(96, 165, 250, 0.42)',
      radius: 1.7,
      kind: 'lattice',
    });
  }
  return pts;
}

function rotatePoint(p: { x: number; y: number; z: number }, rx: number, ry: number) {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.z * cosY + p.x * sinY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = z1 * cosX + p.y * sinX;

  return { x: x1, y: y2, z: z2 };
}

export function Neural3DCanvas({ report, fxEnabled }: Neural3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawFrameRef = useRef<(() => void) | null>(null);
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<'globe' | 'pillars'>('globe');
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotX: 0.25,
    rotY: 0.4,
    velX: 0,
    velY: 0,
  });

  const skillNodes = useMemo(() => {
    const nodes: { label: string; color: string; kind: 'matched' | 'missing' | 'bonus' }[] = [
      ...report.match.matchedSkills.slice(0, 8).map((s) => ({
        label: s.skill,
        color: '#34d399',
        kind: 'matched' as const,
      })),
      ...report.match.missingSkills.slice(0, 6).map((s) => ({
        label: s.skill,
        color: '#fb7185',
        kind: 'missing' as const,
      })),
      ...report.match.bonusSkills.slice(0, 4).map((s) => ({
        label: s.skill,
        color: '#38bdf8',
        kind: 'bonus' as const,
      })),
    ];
    const total = Math.max(1, nodes.length);
    const golden = Math.PI * (3 - Math.sqrt(5));
    return nodes.map((n, i) => {
      const y = total === 1 ? 0 : 1 - (i / (total - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i + 0.6;
      const rad = 112;
      return {
        x: Math.cos(theta) * r * rad,
        y: y * rad,
        z: Math.sin(theta) * r * rad,
        label: n.label,
        color: n.color,
        radius: 4.5,
        kind: n.kind,
      } satisfies Point3D;
    });
  }, [report.match.bonusSkills, report.match.matchedSkills, report.match.missingSkills]);

  const pillarMetrics = useMemo(
    () => [
      { label: 'Role Fit', value: report.match.overallFitScore, color: '#4f8cff' },
      { label: 'ATS Health', value: report.atsAudit.atsScore, color: '#2dd4bf' },
      { label: 'Semantic', value: report.match.semanticScore, color: '#38bdf8' },
      { label: 'Skills', value: report.match.skillCoverageScore, color: '#34d399' },
      { label: 'Bullets', value: report.bullets.averageBulletScore, color: '#a78bfa' },
      { label: 'Exp Fit', value: report.match.experienceScore, color: '#fbbf24' },
    ],
    [report],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const lattice = buildFibonacciSphere(76, 86);
    const allPoints = [...lattice, ...skillNodes];
    // Pre-allocated projection pool to eliminate per-frame heap churn
    const projected = allPoints.map((p) => ({
      ...p,
      src: p,
      rz: 0,
      sx: 0,
      sy: 0,
      scale: 1,
    }));
    const skillProj = projected.filter((p) => p.kind !== 'lattice');

    let rafId = 0;
    let width = 460;
    let height = 270;
    let cachedGlow: CanvasGradient | null = null;

    const updateSize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(280, Math.floor(rect?.width || 460));
      height = 270;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = width / 2;
      const cy = height / 2;
      cachedGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
      cachedGlow.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      cachedGlow.addColorStop(0.55, 'rgba(45, 212, 191, 0.05)');
      cachedGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    };

    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);

    const drawFrame = () => {
      const d = dragRef.current;
      if (!d.active) {
        if (Math.abs(d.velX) > 0.0002 || Math.abs(d.velY) > 0.0002) {
          d.rotX += d.velX;
          d.rotY += d.velY;
          d.velX *= 0.92;
          d.velY *= 0.92;
        } else if (fxEnabled && !paused) {
          d.rotY += 0.0055;
          d.rotX = Math.sin(Date.now() * 0.0005) * 0.22 + 0.16;
        }
      }

      ctx.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const fov = 340;

      if (mode === 'pillars') {
        // 3D Isometric rotating bar matrix
        const { rotX, rotY } = dragRef.current;
        const gap = 50;
        const startX = -((pillarMetrics.length - 1) * gap) / 2;
        const bars = pillarMetrics.map((m, idx) => {
          const bx = startX + idx * gap;
          const h = Math.max(16, (m.value / 100) * 125);
          const base = rotatePoint({ x: bx, y: 60, z: 0 }, rotX * 0.5, rotY * 0.35);
          const top = rotatePoint({ x: bx, y: 60 - h, z: 0 }, rotX * 0.5, rotY * 0.35);
          return { ...m, base, top, h };
        });

        bars.sort((a, b) => b.base.z - a.base.z);
        for (const b of bars) {
          const sBase = fov / (fov + b.base.z);
          const sTop = fov / (fov + b.top.z);
          const x1 = cx + b.base.x * sBase;
          const y1 = cy + b.base.y * sBase;
          const x2 = cx + b.top.x * sTop;
          const y2 = cy + b.top.y * sTop;
          const barW = 24 * sBase;

          ctx.save();
          ctx.fillStyle = b.color;
          ctx.globalAlpha = 0.86;
          ctx.beginPath();
          ctx.roundRect(Math.min(x1, x2) - barW / 2, y2, barW, Math.max(10, y1 - y2), 6);
          ctx.fill();

          // Glowing 3D top cap
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.ellipse(x2, y2, barW / 2, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${b.value}`, x2, y2 - 8);
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 10px Inter, system-ui, sans-serif';
          ctx.fillText(b.label, x1, y1 + 15);
          ctx.restore();
        }
      } else {
        // 3D Neural Skill Constellation + Orbital Telemetry Rings
        const { rotX, rotY } = dragRef.current;

        // Ambient holographic radial core glow (cached on resize)
        if (cachedGlow) {
          ctx.fillStyle = cachedGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, 130, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw 2 tilted orbital ellipses
        for (let ringIdx = 0; ringIdx < 2; ringIdx += 1) {
          const tilt = ringIdx === 0 ? 0.5 : -0.65;
          ctx.beginPath();
          for (let a = 0; a <= 48; a += 1) {
            const ang = (a / 48) * Math.PI * 2;
            const px = Math.cos(ang) * 126;
            const py = Math.sin(ang) * 34 * Math.sin(tilt);
            const pz = Math.sin(ang) * 126;
            const r = rotatePoint({ x: px, y: py, z: pz }, rotX + tilt, rotY + ringIdx * 0.9);
            const scale = fov / (fov + r.z);
            const sx = cx + r.x * scale;
            const sy = cy + r.y * scale;
            if (a === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = ringIdx === 0 ? 'rgba(45, 212, 191, 0.25)' : 'rgba(79, 140, 255, 0.22)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Update pre-allocated projection pool in place
        for (let i = 0; i < projected.length; i += 1) {
          const dst = projected[i];
          const r = rotatePoint(dst.src, rotX, rotY);
          const scale = fov / (fov + r.z);
          dst.rz = r.z;
          dst.sx = cx + r.x * scale;
          dst.sy = cy + r.y * scale;
          dst.scale = scale;
        }

        // Subtle neural synapse connections between nearby skill nodes
        ctx.lineWidth = 0.9;
        for (let i = 0; i < skillProj.length; i += 1) {
          for (let j = i + 1; j < skillProj.length; j += 1) {
            const dx = skillProj[i].sx - skillProj[j].sx;
            const dy = skillProj[i].sy - skillProj[j].sy;
            if (dx * dx + dy * dy < 6800) {
              ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
              ctx.beginPath();
              ctx.moveTo(skillProj[i].sx, skillProj[i].sy);
              ctx.lineTo(skillProj[j].sx, skillProj[j].sy);
              ctx.stroke();
            }
          }
        }

        projected.sort((a, b) => b.rz - a.rz);

        for (const pt of projected) {
          const depthAlpha = Math.max(0.22, Math.min(1, (140 - pt.rz) / 240));
          ctx.save();
          if (pt.kind !== 'lattice' && pt.rz < 10) {
            ctx.globalAlpha = depthAlpha * 0.28;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.sx, pt.sy, pt.radius * pt.scale * 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = depthAlpha;
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, pt.radius * pt.scale, 0, Math.PI * 2);
          ctx.fill();

          if (pt.label && pt.rz < 45) {
            ctx.fillStyle = pt.kind === 'missing' ? '#fda4af' : '#e2e8f0';
            ctx.font = '600 10.5px Inter, system-ui, sans-serif';
            ctx.fillText(pt.label, pt.sx + 7, pt.sy + 3);
          }
          ctx.restore();
        }
      }

      if (fxEnabled && !paused) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrameRef.current = drawFrame;
    drawFrame();
    return () => {
      drawFrameRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [fxEnabled, mode, paused, pillarMetrics, skillNodes]);

  return (
    <div className="holo-banner holo-scan">
      <div className="grid-2" style={{ alignItems: 'center' }}>
        <div className="stack-sm">
          <div className="row-gap">
            <span className="pill pill-accent">
              <Sparkles size={12} /> Holographic 3D Skill Core
            </span>
            <span className="pill pill-muted">{report.match.track.label}</span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '-0.02em' }}>
            {report.parsed.contact.name} — Role Fit {report.match.overallFitScore}/100
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
            Drag the 3D hologram to inspect {report.match.matchedSkills.length} matched strengths (emerald),{' '}
            {report.match.missingSkills.length} priority skill gaps (coral), and {report.match.bonusSkills.length} bonus differentiators (cyan).
          </p>
          <div className="row-gap">
            <button
              type="button"
              className={`btn btn-sm ${mode === 'globe' ? 'btn-primary' : ''}`}
              onClick={() => setMode('globe')}
            >
              <Box size={13} /> 3D Constellation
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'pillars' ? 'btn-primary' : ''}`}
              onClick={() => setMode('pillars')}
            >
              3D Pillar Matrix
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume 3D Rotation' : 'Pause 3D Rotation'}
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
              {paused ? 'Rotate' : 'Pause'}
            </button>
          </div>
        </div>

        <div style={{ position: 'relative', minHeight: 270, cursor: 'grab' }}>
          <canvas
            ref={canvasRef}
            tabIndex={0}
            aria-label="Interactive 3D Skill Constellation (drag or use arrow keys to rotate)"
            style={{ outline: 'none', borderRadius: 10 }}
            onPointerDown={(e) => {
              dragRef.current.active = true;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
              dragRef.current.velX = 0;
              dragRef.current.velY = 0;
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lastX;
              const dy = e.clientY - dragRef.current.lastY;
              const vy = dx * 0.01;
              const vx = dy * 0.01;
              dragRef.current.rotY += vy;
              dragRef.current.rotX += vx;
              dragRef.current.velY = vy;
              dragRef.current.velX = vx;
              dragRef.current.lastX = e.clientX;
              dragRef.current.lastY = e.clientY;
              if (paused || !fxEnabled) drawFrameRef.current?.();
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                dragRef.current.rotY -= 0.14;
                drawFrameRef.current?.();
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                dragRef.current.rotY += 0.14;
                drawFrameRef.current?.();
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                dragRef.current.rotX -= 0.14;
                drawFrameRef.current?.();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                dragRef.current.rotX += 0.14;
                drawFrameRef.current?.();
              } else if (e.key === ' ') {
                e.preventDefault();
                setPaused((p) => !p);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
