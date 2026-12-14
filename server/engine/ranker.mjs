import { parseResumeText } from '../parsers/textParser.mjs';
import { auditAtsCompatibility } from './atsAuditor.mjs';
import { matchResumeToJd } from './semanticMatcher.mjs';
import { analyzeAllBullets } from './bulletAnalyzer.mjs';
import { scanResumeSecurity } from './securityGuard.mjs';

export function rankMultipleResumes(
  candidates = [],
  jdText = '',
  trackId = 'software_dev',
  options = {},
) {
  const blindMode = Boolean(options?.blindMode);

  const results = candidates.map((item, idx) => {
    const security = scanResumeSecurity(item.rawText || '');
    const parsed =
      item.parsed ||
      parseResumeText(security.sanitizedText, {
        fileName: item.fileName || `Candidate ${idx + 1}`,
      });
    const atsAudit = auditAtsCompatibility(parsed);
    const match = matchResumeToJd(parsed, jdText, trackId, atsAudit);
    const bullets = analyzeAllBullets(parsed, match);

    const rawName =
      parsed.contact.name !== 'Candidate'
        ? parsed.contact.name
        : parsed.fileName.replace(/\.(pdf|docx|txt|md)$/i, '');

    return {
      id: item.id || `cand-${idx + 1}`,
      fileName: blindMode ? `Applicant_${idx + 1}` : parsed.fileName,
      candidateName: blindMode ? `Blind Applicant #${idx + 1}` : rawName,
      email: blindMode ? '[REDACTED]' : parsed.contact.email,
      yearsExperience: parsed.totalYearsExperience,
      wordCount: parsed.wordCount,
      overallFitScore: match.overallFitScore,
      atsScore: atsAudit.atsScore,
      semanticScore: match.semanticScore,
      skillCoverageScore: match.skillCoverageScore,
      impactScore: bullets.averageBulletScore,
      experienceScore: match.experienceScore,
      matchedSkills: match.matchedSkills.map((s) => s.skill),
      missingHighPriority: match.missingSkills.filter((m) => m.priority === 'High').map((m) => m.skill),
      missingAll: match.missingSkills.map((m) => m.skill),
      bonusSkills: match.bonusSkills.slice(0, 6).map((b) => b.skill),
      topBullet: parsed.allBullets[0]?.text || '',
      hazardCount: atsAudit.layoutHazards.length,
      summary: parsed.summary,
      securityStatus: security.status,
      securityRisk: security.riskLevel,
      securityFindings: security.findings,
    };
  });

  results.sort((a, b) => {
    if (b.overallFitScore !== a.overallFitScore) return b.overallFitScore - a.overallFitScore;
    if (b.skillCoverageScore !== a.skillCoverageScore) return b.skillCoverageScore - a.skillCoverageScore;
    return b.atsScore - a.atsScore;
  });

  return results.map((r, index) => ({
    rank: index + 1,
    tier: r.overallFitScore >= 80 ? 'Strong Shortlist' : r.overallFitScore >= 65 ? 'Review' : 'Low Fit',
    ...r,
  }));
}
