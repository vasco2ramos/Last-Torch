// Bundles the test lab into one self-contained HTML file: node scripts/build-lab.mjs [out.html]
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const out = process.argv[2] ?? 'dist/lab.html';
const r = await build({ entryPoints: ['scripts/lab-entry.tsx'], bundle: true, minify: true, write: false, outdir: 'x', jsx: 'automatic', loader: { '.woff2': 'dataurl', '.woff': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, target: 'es2022' });
const js = r.outputFiles.find(f => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script'), css = r.outputFiles.find(f => f.path.endsWith('.css')).text;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Last Torch</title><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`);
console.log(out, Math.round((js.length + css.length) / 1024) + ' KB');
