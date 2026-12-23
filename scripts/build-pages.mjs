import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const cssDir = path.join(rootDir, 'apps', 'client', 'src', 'styles');
const cssFiles = ['tokens.css', 'layout.css', 'components.css', 'mobile.css'];
const mergedCss = cssFiles.map((f) => fs.readFileSync(path.join(cssDir, f), 'utf8')).join('\n');

const bundled = esbuild.buildSync({
  entryPoints: [path.join(rootDir, 'apps', 'client', 'src', 'main.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  minify: true,
  loader: { '.css': 'empty' },
  define: { 'import.meta.env': '{}' },
});

const jsCode = bundled.outputFiles[0].text;
const template = fs.readFileSync(path.join(rootDir, 'apps', 'client', 'index.html'), 'utf8');
const html = template
  .replace('</head>', () => `<style>\n${mergedCss}\n</style>\n</head>`)
  .replace(/<script type="module" src="[^"]+"><\/script>/, () => `<script>\n${jsCode}\n</script>`)
  .replace(/src="\/assets\//g, 'src="assets/')
  .replace(/href="\/assets\//g, 'href="assets/');

// 1. Update root index.html for Deploy from branch (/ root) & direct file:// opening
fs.writeFileSync(path.join(rootDir, 'index.html'), html, 'utf8');
if (!fs.existsSync(path.join(rootDir, '.nojekyll'))) {
  fs.writeFileSync(path.join(rootDir, '.nojekyll'), '', 'utf8');
}

// 2. Populate clean github-pages/ directory for manual GitHub upload or Actions artifact
const pagesDir = path.join(rootDir, 'github-pages');
const pagesAssetsDir = path.join(pagesDir, 'assets');
fs.mkdirSync(pagesAssetsDir, { recursive: true });
fs.writeFileSync(path.join(pagesDir, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(pagesDir, '.nojekyll'), '', 'utf8');
fs.copyFileSync(path.join(rootDir, '404.html'), path.join(pagesDir, '404.html'));
fs.copyFileSync(
  path.join(rootDir, 'assets', 'logo.jpg'),
  path.join(pagesAssetsDir, 'logo.jpg')
);

console.log(
  `GitHub Pages bundle ready: root index.html & github-pages/ (${Buffer.byteLength(html, 'utf8')} bytes)`
);
