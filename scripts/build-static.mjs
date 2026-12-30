import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build as esbuild } from 'esbuild';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets');
const PUBLIC_ASSETS = path.join(ROOT, 'public', 'assets');

fs.mkdirSync(ASSETS_DIR, { recursive: true });

// 1. Copy optimized media assets (images, videos, menu PDF) into root ./assets/
function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyRecursive(PUBLIC_ASSETS, ASSETS_DIR);

// Copy robots.txt, sitemap.xml, .nojekyll to root for GitHub Pages
for (const file of ['robots.txt', 'sitemap.xml', '.nojekyll']) {
  const src = path.join(ROOT, 'public', file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(ROOT, file));
  }
}

// 2. Compile Tailwind CSS -> ./assets/style.css
const tailwindBin = path.join(ROOT, 'node_modules', 'tailwindcss', 'lib', 'cli.js');
execFileSync(
  process.execPath,
  [
    tailwindBin,
    '-i', path.join(ROOT, 'src', 'styles', 'main.css'),
    '-o', path.join(ASSETS_DIR, 'style.css'),
    '--minify',
  ],
  { stdio: 'inherit' }
);

// 3. Bundle JS + menu.json into classic IIFE -> ./assets/app.js (works on file:// and GitHub Pages!)
await esbuild({
  entryPoints: [path.join(ROOT, 'src', 'js', 'main.js')],
  outfile: path.join(ASSETS_DIR, 'app.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2018'],
  charset: 'utf8',
});

const cssKB = (fs.statSync(path.join(ASSETS_DIR, 'style.css')).size / 1024).toFixed(1);
const jsKB = (fs.statSync(path.join(ASSETS_DIR, 'app.js')).size / 1024).toFixed(1);
console.log(`Static build complete: assets/style.css (${cssKB} KB), assets/app.js (${jsKB} KB).`);
