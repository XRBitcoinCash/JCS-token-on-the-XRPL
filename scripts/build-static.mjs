import { lstat, realpath, mkdtemp, mkdir, copyFile, readFile, writeFile, rm, rename } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Only these deliberately public files may reach the static host. Keep source
// documentation, checks, package metadata and future unreviewed files private.
const publicFiles = [
  '.well-known/did.json',
  '.well-known/security.txt',
  '.well-known/xrp-ledger.toml',
  'LICENSE',
  'about-jcs.html',
  'about/index.html',
  'ai.json',
  'assets/projects/creature-nft.webp',
  'assets/projects/xrbc.png',
  'assets/projects/xrbitcoin.webp',
  'assets/sacred/heaven.svg',
  'assets/sacred/hell.svg',
  'assets/sacred/purgatory.svg',
  'assets/tokens/xrp.svg',
  'background-translucent.png',
  'connectwallet.html',
  'cross1.png',
  'cross2.png',
  'css/jcs-exchange-ui.css',
  'css/jcs-human-souls.css',
  'css/jcs-liquidity.css',
  'css/jcs-market.css',
  'css/jcs-metrics-header.css',
  'css/jcs-metrics.css',
  'css/jcs-nft.css',
  'css/jcs-prayer-descent.css',
  'css/jcs-project-logos.css',
  'css/jcs-renewal.css',
  'css/jcs-scripture-captions.css',
  'css/jcs-signing.css',
  'css/style.css',
  'data/captions/OFL-UnifrakturMaguntia.txt',
  'data/captions/enoch-en.json',
  'data/jcs-metrics-project.json',
  'data/population-history.json',
  'index.html',
  'jcs-historical-atlas-data.js',
  'jcs-logo.png',
  'jcs-prayer-nft-v1.json',
  'js/jcs-core.js',
  'js/jcs-fellowship.js',
  'js/jcs-film.js',
  'js/jcs-header.js',
  'js/jcs-human-souls.js',
  'js/jcs-integrity.js',
  'js/jcs-liquidity.js',
  'js/jcs-market.js',
  'js/jcs-metrics-community.js',
  'js/jcs-metrics-ledger.js',
  'js/jcs-metrics.js',
  'js/jcs-nft.js',
  'js/jcs-prayer-descent.js',
  'js/jcs-scripture-captions.js',
  'js/jcs-theme.js',
  'js/jcs-worship.js',
  'js/xrpl-client.js',
  'metrics.html',
  'prayer.map.html',
  'privacy.html',
  'robots.txt',
  'security.html',
  'sitemap.xml',
  'terms.html',
  'verify.html',
  'yandex_290829ec6bf5cbf1.html',
];

const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const output = join(root, 'dist');
const pinnedLogo = 'https://cdn.jsdelivr.net/gh/XRBitcoinCash/JCS-token-on-the-XRPL@636611a66fba04d4fcad67a6b0d4abc225c8e874/jcs-logo.png';
const logoRelocations = new Map([['verify.html', 3], ['prayer.map.html', 2]]);
const transformedFiles = new Map();

try {
  const existing = await lstat(output);
  if (!existing.isDirectory() || existing.isSymbolicLink()) {
    throw new Error('Refusing to replace a dist path that is not a real directory.');
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

// Validate every input before replacing an earlier successful export. A missing
// file or symlink is an error, never an invitation to copy a wider directory.
let bytes = 0;
for (const relative of publicFiles) {
  const source = join(root, relative);
  const info = await lstat(source);
  if (!info.isFile() || info.isSymbolicLink() || await realpath(source) !== source) {
    throw new Error(`Public asset must be a regular file without symlink parents: ${relative}`);
  }
  if (logoRelocations.has(relative)) {
    const original = await readFile(source);
    const text = original.toString('utf8');
    if (!Buffer.from(text, 'utf8').equals(original)) {
      throw new Error(`Logo relocation requires lossless UTF-8 input: ${relative}`);
    }
    const parts = text.split(pinnedLogo);
    const actualCount = parts.length - 1;
    const expectedCount = logoRelocations.get(relative);
    if (actualCount !== expectedCount) {
      throw new Error(`Review logo relocation for ${relative}: expected ${expectedCount} pinned URLs, found ${actualCount}.`);
    }
    // Replace only the known asset URL, preserving all other bytes, including
    // inline scripts and line endings. Source HTML is never rewritten.
    const transformed = Buffer.from(parts.join('/jcs-logo.png'), 'utf8');
    transformedFiles.set(relative, transformed);
    bytes += transformed.length;
  } else {
    bytes += info.size;
  }
}

const staging = await mkdtemp(join(root, '.static-export-'));
try {
  for (const relative of publicFiles) {
    const destination = join(staging, relative);
    await mkdir(dirname(destination), { recursive: true });
    if (transformedFiles.has(relative)) {
      await writeFile(destination, transformedFiles.get(relative));
    } else {
      await copyFile(join(root, relative), destination);
    }
  }
  await rm(output, { recursive: true, force: true });
  await rename(staging, output);
} finally {
  await rm(staging, { recursive: true, force: true });
}

console.log(`Exported ${publicFiles.length} public files (${bytes} bytes) to dist/`);
