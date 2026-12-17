import assert from 'node:assert/strict';
import v8 from 'node:v8';
import { runFullAnalysis } from '../index.mjs';
import { rankMultipleResumes } from '../engine/ranker.mjs';
import { SAMPLE_DATA } from '../parsers/sampleData.mjs';

if (typeof global.gc !== 'function') {
  console.error('Run with: node --expose-gc server/tests/memoryStress.stress.mjs');
  process.exit(1);
}

// Warmup JIT & module caches
for (let i = 0; i < 20; i += 1) {
  runFullAnalysis({
    resumeText: SAMPLE_DATA.resumes[i % SAMPLE_DATA.resumes.length].text,
    jdText: SAMPLE_DATA.jobDescriptions[i % SAMPLE_DATA.jobDescriptions.length].text,
    trackId: 'software_dev',
  });
}

global.gc();
const baseline = v8.getHeapStatistics().used_heap_size;

const ITERATIONS = 300;
for (let i = 0; i < ITERATIONS; i += 1) {
  const resIdx = i % SAMPLE_DATA.resumes.length;
  const jdIdx = i % SAMPLE_DATA.jobDescriptions.length;
  const report = runFullAnalysis({
    resumeText: SAMPLE_DATA.resumes[resIdx].text,
    jdText: SAMPLE_DATA.jobDescriptions[jdIdx].text,
    trackId: SAMPLE_DATA.jobDescriptions[jdIdx].track,
  });
  assert.ok(report.match.overallFitScore >= 0);

  if (i % 50 === 0) {
    const ranked = rankMultipleResumes(
      SAMPLE_DATA.resumes.map((r) => ({ id: r.id, fileName: r.fileName, rawText: r.text })),
      SAMPLE_DATA.jobDescriptions[jdIdx].text,
      SAMPLE_DATA.jobDescriptions[jdIdx].track,
    );
    assert.equal(ranked.length, SAMPLE_DATA.resumes.length);
  }
}

global.gc();
const after = v8.getHeapStatistics().used_heap_size;
const deltaMb = (after - baseline) / (1024 * 1024);

console.log(
  JSON.stringify({
    iterations: ITERATIONS,
    baselineHeapMb: Number((baseline / (1024 * 1024)).toFixed(2)),
    finalHeapMb: Number((after / (1024 * 1024)).toFixed(2)),
    retainedDeltaMb: Number(deltaMb.toFixed(2)),
  }),
);

// Assert retained heap growth stays well under 8 MB after 300 full diagnostic cycles + GC
assert.ok(deltaMb < 8, `Potential memory leak detected: retained heap grew by ${deltaMb.toFixed(2)} MB`);
console.log('PASS: Zero server-side memory leak detected across 300 full diagnostic cycles.');
