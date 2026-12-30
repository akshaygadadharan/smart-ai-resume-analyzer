import type { FullAnalysisReport } from '../types/resume';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderScoreBadgeCanvas(
  canvas: HTMLCanvasElement,
  report: FullAnalysisReport,
): string {
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Obsidian backdrop gradient
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#040711');
  bgGrad.addColorStop(0.6, '#0b1428');
  bgGrad.addColorStop(1, '#0c2330');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Outer card glass border
  drawRoundedRect(ctx, 12, 12, w - 24, h - 24, 18);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand pill top-left
  drawRoundedRect(ctx, 30, 28, 198, 26, 13);
  ctx.fillStyle = 'rgba(59, 130, 246, 0.18)';
  ctx.fill();
  ctx.fillStyle = '#5eead4';
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SMART AI RESUME ANALYZER', 42, 45);

  // Candidate name & track
  const name = report.parsed.contact.name || 'Candidate';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(name.slice(0, 26), 30, 88);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${report.match.track.label} · ${report.parsed.wordCount} words`, 30, 111);

  // Stat chips
  const chips = [
    `ATS: ${report.atsAudit.atsScore}/100`,
    `Skills: ${report.match.skillCoverageScore}%`,
    report.security.status === 'clean' ? 'Security: Clean' : `Risk: ${report.security.riskLevel}`,
  ];
  let chipX = 30;
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  for (const label of chips) {
    const bw = ctx.measureText(label).width + 20;
    drawRoundedRect(ctx, chipX, 132, bw, 26, 13);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(label, chipX + 10, 149);
    chipX += bw + 8;
  }

  // Matched top skills
  const matched = report.match.matchedSkills.slice(0, 4).map((s) => s.skill);
  ctx.fillStyle = '#64748b';
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('VERIFIED STRENGTHS', 30, 190);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    matched.length ? matched.join('  •  ').slice(0, 56) : 'Structured Role Alignment Verified',
    30,
    212,
  );

  // Footer note
  ctx.fillStyle = '#64748b';
  ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Offline BM25 + ATS Audited Score Card', 30, 272);

  // Circular Overall Fit gauge on right
  const cx = 492;
  const cy = 148;
  const r = 64;
  const fit = Math.max(0, Math.min(100, report.match.overallFitScore));

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 11;
  ctx.stroke();

  const arcGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  arcGrad.addColorStop(0, '#3b82f6');
  arcGrad.addColorStop(1, '#2dd4bf');
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * fit) / 100);
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${fit}`, cx, cy + 9);

  ctx.fillStyle = '#5eead4';
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('OVERALL FIT', cx, cy + 28);
  ctx.textAlign = 'left';

  try {
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}
