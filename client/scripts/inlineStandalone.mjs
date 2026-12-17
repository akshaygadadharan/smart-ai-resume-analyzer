import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const assetsDir = path.join(distDir, 'assets');
const rootStandalone = path.resolve(__dirname, '../../index.html');

const jsFile = path.join(assetsDir, 'app.js');
const cssFiles = fs.existsSync(assetsDir)
  ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.css'))
  : [];

if (!fs.existsSync(jsFile)) {
  throw new Error(`Expected built bundle at ${jsFile}`);
}

const rawJs = fs.readFileSync(jsFile, 'utf8').replace(/<\/script/gi, '<\\/script');
const rawCss = cssFiles
  .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
  .join('\n')
  .replace(/<\/style/gi, '<\\/style');

const standaloneHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Smart AI Resume Analyzer — ATS Scoring, Skill Gap Diagnostics &amp; Career Coach</title>
    <style>${rawCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${rawJs}</script>
  </body>
</html>
`;

// Keep client/dist/index.html using external ./assets/* so Express CSP can enforce script-src 'self' without 'unsafe-inline'.
// Write the self-contained single-file HTML solely to root index.html for zero-setup file:// opening.
fs.writeFileSync(rootStandalone, standaloneHtml, 'utf8');
console.log(`Built standalone index.html (${Math.round(Buffer.byteLength(standaloneHtml) / 1024)} KB) at:`);
console.log(` - ${path.join(distDir, 'index.html')} (external assets for CSP)`);
console.log(` - ${rootStandalone} (standalone single-file)`);
