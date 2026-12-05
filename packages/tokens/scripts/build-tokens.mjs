import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(__dirname, '..');
const primitives = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'tokens/primitives.json'), 'utf8'));
const semantic = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'tokens/semantic.json'), 'utf8'));

function toKebab(key) {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function renderVars(themeObj, prefix = 'ffapp') {
  return Object.entries(themeObj)
    .map(([k, v]) => `  --${prefix}-${toKebab(k)}: ${v};`)
    .join('\n');
}

const spaceVars = Object.entries(primitives.space)
  .map(([k, v]) => `  --ffapp-space-${k}: ${v}px;`)
  .join('\n');

const radiusVars = Object.entries(primitives.radius)
  .map(([k, v]) => `  --ffapp-radius-${k}: ${v}px;`)
  .join('\n');

const css = `/* Auto-generated from tokens/primitives.json and tokens/semantic.json */
:root,
[data-theme='light'] {
  color-scheme: light;
${renderVars(semantic.light)}
${spaceVars}
${radiusVars}
}

[data-theme='dark'] {
  color-scheme: dark;
${renderVars(semantic.dark)}
}
`;

const distDir = path.join(pkgRoot, 'dist');
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, 'tokens.css'), css, 'utf8');
console.log('Generated dist/tokens.css');
