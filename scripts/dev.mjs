import { spawn } from 'node:child_process';

function spawnNpm(args) {
  if (process.env.npm_execpath) {
    return spawn(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit' });
  }
  return process.platform === 'win32'
    ? spawn('cmd.exe', ['/d', '/s', '/c', 'npm', ...args], { stdio: 'inherit' })
    : spawn('npm', args, { stdio: 'inherit' });
}

const children = [
  spawnNpm(['run', 'dev:server']),
  spawnNpm(['run', 'dev:client']),
];

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

for (const child of children) {
  child.on('exit', (code) => {
    if (!shuttingDown) shutdown(code ?? 0);
  });
}
