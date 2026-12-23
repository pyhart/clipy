import { spawn } from 'node:child_process';
import process from 'node:process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npx.cmd' : 'npx';

const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'development' }
});

const client = spawn(npmCmd, ['vite'], {
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env }
});

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (server && !server.killed) server.kill('SIGTERM');
  if (client && !client.killed) client.kill('SIGTERM');
  setTimeout(() => process.exit(code), 150);
}

server.on('exit', (code) => {
  if (!shuttingDown && code && code !== 0) {
    shutdown(code);
  }
});

client.on('exit', (code) => {
  if (!shuttingDown) {
    shutdown(code ?? 0);
  }
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
