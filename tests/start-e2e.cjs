const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const directory = path.join(root, 'app', 'qa-regression-preview');
const page = path.join(directory, 'page.tsx');
const cleanup = require('./cleanup-e2e.cjs');
cleanup();
if (fs.existsSync(directory)) throw new Error('Refusing to overwrite an existing QA route.');
fs.mkdirSync(directory);
fs.copyFileSync(path.join(__dirname, 'fixtures', 'qa-page.tsx.txt'), page);
const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '--hostname', 'localhost', '--port', '3100'], {
  cwd: root, stdio: 'inherit', env: { ...process.env, BLOG_E2E: '1', NEXT_TELEMETRY_DISABLED: '1' },
});
process.on('exit', cleanup);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { child.kill(); cleanup(); process.exit(0); });
child.on('exit', (code) => { cleanup(); process.exit(code ?? 0); });
