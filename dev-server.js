const esbuild = require('esbuild');
const { execSync } = require('child_process');
const { spawn } = require('child_process');
const path = require('path');

// Build the frontend bundle
esbuild.buildSync({
  entryPoints: ['./src/index.tsx'],
  bundle: true,
  outfile: './dist/bundle.js',
  format: 'iife',
  target: 'chrome90',
  jsx: 'transform',
  loader: { '.tsx': 'tsx', '.ts': 'ts' },
  sourcemap: true,
  logLevel: 'info',
});

console.log('Frontend bundle built successfully');

// Copy public/index.html to dist/ for Electron
const { copyFileSync } = require('fs');
copyFileSync('./public/index.html', './dist/index.html');
console.log('Copied index.html to dist/');

// Start Electron
const electron = spawn('npx', ['electron', '.'], {
  stdio: 'inherit',
  shell: true,
});

electron.on('close', (code) => {
  process.exit(code);
});
