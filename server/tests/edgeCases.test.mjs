import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import { PassThrough } from 'node:stream';

import {
  extractTextFromFile,
  parseResumeText,
  validateUploadMagicBytes,
} from '../parsers/resumeParser.mjs';
import { auditAtsCompatibility } from '../engine/atsAuditor.mjs';
import { matchResumeToJd } from '../engine/semanticMatcher.mjs';
import { scanResumeSecurity } from '../engine/securityGuard.mjs';
import { SAMPLE_DATA } from '../parsers/sampleData.mjs';
import { createApp, runFullAnalysis } from '../index.mjs';

function assertBoundedScore(value, label) {
  assert.equal(typeof value, 'number', `${label} must be a number`);
  assert.ok(Number.isFinite(value), `${label} must be finite (got ${value})`);
  assert.ok(value >= 0 && value <= 100, `${label} out of [0, 100] bounds: ${value}`);
}

async function invokeRoute(app, method, url, bodyObj = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const req = new http.IncomingMessage(new PassThrough());
    req.method = method;
    req.url = url;
    req.headers = {
      'content-type': 'application/json',
      ...(payload ? { 'content-length': String(Buffer.byteLength(payload)) } : {}),
      ...headers,
    };

    const chunks = [];
    const res = new http.ServerResponse(req);
    res.assignSocket(new PassThrough());
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      const raw = Buffer.concat(chunks).toString('utf8');
      const bodyStart = raw.indexOf('\r\n\r\n');
      const jsonText = bodyStart >= 0 ? raw.slice(bodyStart + 4) : raw;
      try {
        resolve({ status: res.statusCode, body: jsonText ? JSON.parse(jsonText) : null });
      } catch (e) {
        reject(e);
      }
      return origEnd(chunk, encoding, cb);
    };

    if (payload) req.push(payload);
    req.push(null);

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('Upload hardening rejects empty buffers, corrupt PDFs, disallowed extensions, and bad MIME types with structured codes', async () => {
  assert.throws(
    () => validateUploadMagicBytes(Buffer.alloc(0), 'empty.pdf', 'application/pdf'),
    (err) => err.code === 'UPLOAD_EMPTY',
  );

  assert.throws(
    () => validateUploadMagicBytes(Buffer.from('binary'), 'payload.exe', 'application/x-msdownload'),
    (err) => err.code === 'UPLOAD_INVALID_EXTENSION',
  );

  assert.throws(
    () => validateUploadMagicBytes(Buffer.from('text'), 'resume.txt', 'application/x-sh'),
    (err) => err.code === 'UPLOAD_INVALID_MIME',
  );

  // Corrupt PDF with valid header but invalid body must reject cleanly rather than hanging or crashing process
  const corruptPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\n%%CORRUPT_EOF', 'utf8');
  await assert.rejects(
    () => extractTextFromFile(corruptPdf, 'broken.pdf', 'application/pdf'),
    /Invalid PDF structure|No/,
  );
});

test('Empty sections and minimal resumes stay bounded in [0, 100] with zero NaN scores', () => {
  const headerOnly = [
    'SUMMARY',
    'SKILLS',
    'EXPERIENCE',
    'PROJECTS',
    'EDUCATION',
  ].join('\n');

  const parsedEmpty = parseResumeText(headerOnly, { fileName: 'empty_sections.txt' });
  assert.equal(parsedEmpty.experience.length, 0);
  assert.equal(parsedEmpty.allBullets.length, 0);

  const auditEmpty = auditAtsCompatibility(parsedEmpty);
  assertBoundedScore(auditEmpty.atsScore, 'atsScore (header-only)');
  for (const chk of auditEmpty.checks) {
    assertBoundedScore(chk.score, `check ${chk.id}`);
  }

  const matchEmpty = matchResumeToJd(parsedEmpty, SAMPLE_DATA.jobDescriptions[0].text, 'software_dev', auditEmpty);
  assertBoundedScore(matchEmpty.overallFitScore, 'overallFitScore (header-only)');
  assertBoundedScore(matchEmpty.semanticScore, 'semanticScore (header-only)');
  assertBoundedScore(matchEmpty.skillCoverageScore, 'skillCoverageScore (header-only)');
  assertBoundedScore(matchEmpty.experienceScore, 'experienceScore (header-only)');
  for (const [axis, val] of Object.entries(matchEmpty.candidateRadar)) {
    assertBoundedScore(val, `radar.${axis}`);
  }

  // Whitespace-only input must produce valid structured empty output
  const blankParsed = parseResumeText('   \n\n\t  ');
  const blankAudit = auditAtsCompatibility(blankParsed);
  assertBoundedScore(blankAudit.atsScore, 'atsScore (blank)');
});

test('Keyword-stuffing attempts & hidden zero-width injection are flagged and never overflow score bounds', () => {
  const stuffedSkills = Array.from({ length: 45 }, () => 'React TypeScript Node.js PostgreSQL AWS Docker').join(' ');
  const stuffedResume = `Candidate Stuff
candidate.stuff@example.com

SKILLS
${stuffedSkills}

EXPERIENCE
Engineer | Demo | 2023 - Present
- Worked on React.\u200B\u200B\u200B\u200B\u200B\u200B`;

  const sec = scanResumeSecurity(stuffedResume);
  assert.equal(sec.status, 'flagged');
  assert.equal(sec.riskLevel, 'High');
  assert.equal(sec.invisibleCharCount, 6);

  const report = runFullAnalysis({
    resumeText: stuffedResume,
    jdText: SAMPLE_DATA.jobDescriptions[0].text,
    trackId: 'software_dev',
  });

  assertBoundedScore(report.match.overallFitScore, 'stuffed.overallFitScore');
  assertBoundedScore(report.match.semanticScore, 'stuffed.semanticScore');
  assertBoundedScore(report.match.skillCoverageScore, 'stuffed.skillCoverageScore');
  assertBoundedScore(report.atsAudit.atsScore, 'stuffed.atsScore');
  // Stuffed fluff without metrics/structure should still fall short of clean strong resume
  const cleanReport = runFullAnalysis({
    resumeText: SAMPLE_DATA.resumes[0].text,
    jdText: SAMPLE_DATA.jobDescriptions[0].text,
    trackId: 'software_dev',
  });
  assert.ok(cleanReport.atsAudit.atsScore > report.atsAudit.atsScore);
});

test('Scoring engine is deterministic across repeated runs and API returns structured error codes', async () => {
  const input = {
    resumeText: SAMPLE_DATA.resumes[0].text,
    jdText: SAMPLE_DATA.jobDescriptions[0].text,
    trackId: 'software_dev',
  };

  const runA = runFullAnalysis(input);
  const runB = runFullAnalysis(input);

  assert.equal(runA.match.overallFitScore, runB.match.overallFitScore);
  assert.equal(runA.match.semanticScore, runB.match.semanticScore);
  assert.equal(runA.match.skillCoverageScore, runB.match.skillCoverageScore);
  assert.equal(runA.atsAudit.atsScore, runB.atsAudit.atsScore);
  assert.equal(runA.bullets.averageBulletScore, runB.bullets.averageBulletScore);

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-api-'));
  const app = createApp({ storagePath: path.join(tempRoot, 'ws.json'), disableRateLimit: true });

  const shortAnalyze = await invokeRoute(app, 'POST', '/api/analyze', { resumeText: 'Too short' });
  assert.equal(shortAnalyze.status, 400);
  assert.equal(shortAnalyze.body.code, 'INSUFFICIENT_RESUME_TEXT');

  const emptyRank = await invokeRoute(app, 'POST', '/api/rank', { candidatesJson: '[]' });
  assert.equal(emptyRank.status, 400);
  assert.equal(emptyRank.body.code, 'NO_VALID_CANDIDATES');

  const corsBlocked = await invokeRoute(
    app,
    'POST',
    '/api/analyze',
    { resumeText: SAMPLE_DATA.resumes[0].text },
    { origin: 'https://evil.example.org' },
  );
  assert.equal(corsBlocked.status, 403);
  assert.equal(corsBlocked.body.code, 'CORS_FORBIDDEN');
});
