import fs from 'fs';
import path from 'path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const assetsDir = path.join(distDir, 'assets');
const outPath = path.join(root, 'public', 'linux-mobile-os-4.0.html');

const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const assetFiles = fs.readdirSync(assetsDir);
const cssFile = assetFiles.find((f) => f.endsWith('.css'));
const jsFile = assetFiles.find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  throw new Error('Built CSS or JS bundle not found in dist/assets');
}

const css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
let js = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');

// Inline generated wallpapers as base64 data URLs so standalone HTML works offline
const wallpapers = [
  'wallpaper_aurora_peaks_1797967369787.jpg',
  'wallpaper_midnight_dune_1797967370445.jpg',
];

for (const name of wallpapers) {
  const filePath = path.join(root, 'src', 'assets', 'images', name);
  if (fs.existsSync(filePath)) {
    const b64 = fs.readFileSync(filePath).toString('base64');
    const dataUrl = `data:image/jpeg;base64,${b64}`;
    js = js.split(`/src/assets/images/${name}`).join(dataUrl);
  }
}

// Guard against literal </script inside JS strings
js = js.replace(/<\/script/gi, '<\\/script');

let standalone = indexHtml
  .replace(/<link\s+rel="stylesheet"[^>]*href="\/assets\/[^"]+\.css"[^>]*>/i, `<style>${css}</style>`)
  .replace(/<script\s+type="module"[^>]*src="\/assets\/[^"]+\.js"[^>]*><\/script>/i, '');

standalone = standalone.replace('</body>', `<script>${js}</script>\n</body>`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, standalone, 'utf8');

const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
console.log(`Generated ${outPath} (${sizeMb} MB)`);
