import { spawn } from 'node:child_process';
import process from 'node:process';
import net from 'node:net';

try { process.loadEnvFile('.env'); } catch { /* No .env file: the defaults are fine. */ }

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npx.cmd' : 'npx';

/* Another program may already use the port. Then take the next free one, and tell the website about it. */
const used = (port) => new Promise((r) => { const s = net.connect(port, '127.0.0.1'); s.once('connect', () => { s.destroy(); r(true); }); s.once('error', () => r(false)); });
const wanted = Number(process.env.PORT || 4000);
let port = wanted;
while (port < wanted + 50 && await used(port)) port++;
if (port !== wanted) console.log(`Another program uses port ${wanted}. Clipy uses ${port} this time.`);
process.env.PORT = String(port);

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
