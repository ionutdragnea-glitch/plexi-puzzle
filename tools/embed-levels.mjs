// Puts levels.json inside index.html, so that the game stays one file that also runs offline.
// Usage: node tools/embed-levels.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const page = new URL('../index.html', import.meta.url), data = readFileSync(new URL('../levels.json', import.meta.url), 'utf8');
const html = readFileSync(page, 'utf8'), re = /(<script type="application\/json" id="levels">)[\s\S]*?(<\/script>)/;
if (!re.test(html)) throw new Error('levels block not found');
const rows = JSON.parse(data).map(s => JSON.stringify(s)).join(',\n').replace(/</g, '\\u003c');
writeFileSync(page, html.replace(re, (_, a, b) => `${a}[\n${rows}\n]${b}`));
console.log('embedded', JSON.parse(data).length, 'silhouettes');
