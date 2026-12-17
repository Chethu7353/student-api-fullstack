const { spawn } = require('node:child_process');
const path = require('node:path');

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const backend = spawn(npmCmd, ['start'], {
  cwd: path.join(__dirname, 'student-api'),
  stdio: 'inherit',
  shell: process.platform === 'win32'
});

const frontend = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(__dirname, 'react-portfolio'),
  stdio: 'inherit',
  shell: process.platform === 'win32'
});

function shutdown(signal) {
  backend.kill(signal);
  frontend.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
