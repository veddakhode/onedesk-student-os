import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';

const server = spawn('node', ['server/index.mjs'], {
  stdio: 'inherit',
  shell: isWin,
});

const vite = spawn('npx', ['vite', '--port', '5173', '--host', '127.0.0.1'], {
  stdio: 'inherit',
  shell: isWin,
});

function shutdown() {
  server.kill();
  vite.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    vite.kill();
    process.exit(code);
  }
});

vite.on('exit', (code) => {
  server.kill();
  process.exit(code ?? 0);
});
