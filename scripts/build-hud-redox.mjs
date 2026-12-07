#!/usr/bin/env node
/**
 * Emit browser IIFE from TypeScript hud-redox sources.
 * Hand-edited JS peels are FORBIDDEN — only this artifact may land under static/js/redox.
 */
import * as esbuild from 'esbuild';
import { mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const entry = join(root, 'src/hud-redox/globe-core/browser.ts');
const outDir = join(root, 'dist/hud-redox');
const outFile = join(outDir, 'gaia-globe-redox.js');

mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: outFile,
  sourcemap: true,
  logLevel: 'info',
  // peels use //@ts-nocheck; still transpile
  loader: { '.ts': 'ts' },
});

const stamp = {
  stamp: 'hud-redox-emit',
  source: 'src/hud-redox/globe-core/*.ts',
  artifact: 'dist/hud-redox/gaia-globe-redox.js',
  law: 'NO hand JS jelly — emit only',
  at: new Date().toISOString(),
};
writeFileSync(join(outDir, 'emit.json'), JSON.stringify(stamp, null, 2) + '\n');

// Deploy artifact into GaiaGate living redox (single file replaces peel farm)
const deployDirs = [
  join(root, '../../primals/GaiaGate/static/js/redox/globe-core'),
  join(root, '../../infra/hud/site/public/js/redox/globe-core'),
  join(root, '../../infra/hud/site/public/static/js/redox/globe-core'),
];

for (const dir of deployDirs) {
  mkdirSync(dir, { recursive: true });
  // remove hand jelly peels if present
  for (const jelly of [
    'gaia-globe-seed.js',
    'gaia-globe-locality.js',
    'gaia-globe-project.js',
    'gaia-globe-boot.js',
    'gaia-globe-pins.js',
    'gaia-globe-probes.js',
    'gaia-globe-paint-glass.js',
    'gaia-globe-paint-life.js',
    'gaia-globe-paint-reach.js',
    'gaia-globe-tick.js',
    'gaia-globe-pointer.js',
    'gaia-globe-membrane-io.js',
  ]) {
    try {
      rmSync(join(dir, jelly), { force: true });
    } catch {
      /* ok */
    }
  }
  copyFileSync(outFile, join(dir, 'gaia-globe-redox.js'));
  try {
    copyFileSync(outFile + '.map', join(dir, 'gaia-globe-redox.js.map'));
  } catch {
    /* map optional */
  }
  writeFileSync(join(dir, 'emit.json'), JSON.stringify(stamp, null, 2) + '\n');
  writeFileSync(
    join(dir, 'README.md'),
    `# globe-core redox — EMIT ONLY\n\n**NO JS JELLY.** Edit TypeScript under \`footPrint/src/hud-redox/globe-core/\`, then:\n\n\`\`\`bash\nnpm run build:hud-redox\n\`\`\`\n\nArtifact: \`gaia-globe-redox.js\` (esbuild IIFE). Fossils: \`wave184_no_js_jelly\`.\n`,
  );
}

console.log('emitted', outFile);
console.log(stamp);
