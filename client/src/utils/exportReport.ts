import type { FullAnalysisReport, RankedCandidate } from '../types/resume';
import { buildResumeDocxBytes, type DocxTemplateId } from './docxCodec';
import { buildResumePdfBytes } from './pdfCodec';

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoke object URL promptly so blob memory is never retained.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDocxResume(
  filename: string,
  resumeText: string,
  templateId: DocxTemplateId = 'classic',
) {
  const bytes = buildResumeDocxBytes(resumeText, templateId);
  const blob = new Blob([bytes.slice()], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.docx') ? filename : `${filename}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPdfResume(filename: string, resumeText: string) {
  const bytes = buildResumePdfBytes(resumeText);
  const blob = new Blob([bytes.slice()], {
    type: 'application/pdf',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildMarkdownReport(report: FullAnalysisReport): string {
  const { parsed, atsAudit, match, bullets, studio, interviewQuestions } = report;
  const lines: string[] = [
    `# Smart AI Resume Diagnostic Report — ${parsed.contact.name}`,
    `Generated: ${new Date(report.analyzedAt).toLocaleString()}`,
    `Career Track: **${match.track.label}** | File: \`${parsed.fileName}\``,
    '',
    '## Executive Scores',
    `- **Overall Role-Fit Score**: ${match.overallFitScore}/100`,
    `- **ATS Compatibility Score**: ${atsAudit.atsScore}/100`,
    `- **JD Semantic Match**: ${match.semanticScore}/100`,
    `- **Skill Coverage**: ${match.skillCoverageScore}/100`,
    `- **Average Bullet Impact**: ${bullets.averageBulletScore}/100`,
    `- **Experience Alignment**: ${match.experienceScore}/100 (${match.experienceAlignmentNote})`,
    '',
    '## Prioritized Fix Checklist',
    ...atsAudit.fixChecklist.map(
      (f, idx) => `${idx + 1}. **[${f.priority} · +${f.impactPoints} pts]** ${f.title} _(${f.section})_ — ${f.instruction}`,
    ),
    '',
    '## Skill Gap Insights',
    `- **Matched Strengths (${match.matchedSkills.length})**: ${match.matchedSkills.map((s) => s.skill).join(', ') || 'None'}`,
    `- **Missing Skills by Priority (${match.missingSkills.length})**: ${
      match.missingSkills.map((s) => `${s.skill} [${s.priority}]`).join(', ') || 'None'
    }`,
    '',
    '## Top Bullet Rewrites',
    ...bullets.items.slice(0, 6).flatMap((b) => [
      `### ${b.entryTitle} (${b.analysis.score}/100 · ${b.analysis.tier})`,
      `- **Original**: ${b.original}`,
      b.rewrites[0]
        ? `- **Recommended Rewrite (${b.rewrites[0].style})**: ${b.rewrites[0].text}`
        : '- **Recommended Rewrite**: Strong bullet structure detected.',
    ]),
    '',
    '## Tailored Professional Summary',
    studio.summaries[0]?.text || '',
    '',
    '## Tailored Cover Letter Draft',
    studio.coverLetter,
    '',
    '## Predicted Interview Questions',
    ...interviewQuestions.map((q, idx) => `${idx + 1}. **[${q.category}]** ${q.question}`),
  ];

  return lines.join('\n');
}

export function buildRankingsCsv(ranked: RankedCandidate[]): string {
  const headers = [
    'Rank',
    'Tier',
    'Candidate',
    'File',
    'Overall Fit',
    'ATS Score',
    'Semantic Match',
    'Skill Match',
    'Bullet Impact',
    'Years Exp',
    'Top High-Priority Gaps',
  ];
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = ranked.map((r) =>
    [
      r.rank,
      r.tier,
      r.candidateName,
      r.fileName,
      r.overallFitScore,
      r.atsScore,
      r.semanticScore,
      r.skillCoverageScore,
      r.impactScore,
      r.yearsExperience,
      r.missingHighPriority.join('; '),
    ]
      .map(escapeCsv)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}
