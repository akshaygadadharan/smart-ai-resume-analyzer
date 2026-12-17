import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

function collectMjs(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectMjs(full));
    else if (entry.name.endsWith('.mjs')) files.push(full);
  }
  return files;
}

const mjsFiles = [...collectMjs('server'), ...collectMjs('scripts')];
for (const file of mjsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

const npmExec = process.env.npm_execpath;
const tc = npmExec
  ? spawnSync(process.execPath, [npmExec, 'run', 'typecheck', '-w', 'client'], { stdio: 'inherit' })
  : process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm', 'run', 'typecheck', '-w', 'client'], { stdio: 'inherit' })
    : spawnSync('npm', ['run', 'typecheck', '-w', 'client'], { stdio: 'inherit' });

if (tc.status !== 0) process.exit(tc.status ?? 1);

console.log(`Lint & typecheck passed (${mjsFiles.length} .mjs files + TypeScript).`);
