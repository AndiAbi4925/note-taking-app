import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const electronBin = path.join(repoRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'electron.cmd' : 'electron');
const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nome-electron-smoke-'));

console.log(`Running Electron smoke launch with temp data dir: ${tempDataDir}`);

const child = spawn(electronBin, ['.'], {
  cwd: repoRoot,
  env: {
    ...process.env,
    NOME_DATA_DIR: tempDataDir,
    NOME_SMOKE_HEADLESS: '1'
  },
  stdio: ['ignore', 'pipe', 'pipe']
});

let stdout = '';
let stderr = '';
child.stdout.on('data', (d) => {
  const s = d.toString();
  stdout += s;
  process.stdout.write(s);
});
child.stderr.on('data', (d) => {
  const s = d.toString();
  stderr += s;
});

const timeout = setTimeout(() => {
  child.kill('SIGKILL');
  console.error('Smoke launch timed out after 20 seconds.');
  process.exit(1);
}, 20_000);

child.on('close', (code) => {
  clearTimeout(timeout);
  try {
    if (code !== 0) {
      console.error(`Electron exited with non-zero code ${code}\nSTDERR:\n${stderr}`);
      process.exit(1);
    }
    if (!stdout.includes('NOME_SMOKE_READY')) {
      console.error(`Missing NOME_SMOKE_READY marker.\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}`);
      process.exit(1);
    }

    const expectedDirs = [
      'weekly-team-sync',
      'product-plans-design',
      'reviews-reports',
      'idea-exploration',
      '.nome-meta'
    ];
    for (const dir of expectedDirs) {
      const full = path.join(tempDataDir, dir);
      if (!fs.existsSync(full)) {
        console.error(`Expected local directory missing: ${dir}`);
        process.exit(1);
      }
    }

    const sqliteFile = path.join(tempDataDir, '.nome-meta', 'index.sqlite');
    if (!fs.existsSync(sqliteFile)) {
      console.error('Expected SQLite index missing.');
      process.exit(1);
    }

    const reviewFiles = fs.readdirSync(path.join(tempDataDir, 'reviews-reports')).filter((f) => f.endsWith('.md'));
    if (reviewFiles.length === 0) {
      console.error('Expected starter local .md Memo file in reviews-reports.');
      process.exit(1);
    }

    console.log(`SMOKE_PASSED: Electron launched, verified 4 local Workspaces, SQLite index, and ${reviewFiles[0]}`);
  } finally {
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
});
