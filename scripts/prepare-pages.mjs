import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeSiteUrl, rewriteCanonicalUrls } from './pages-utils.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'dist-pages');

const TEXT_FILES_TO_REWRITE = [
  'index.html',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt',
];

const STATIC_FILES = [
  '.nojekyll',
  '404.html',
  'site.webmanifest',
];

const STATIC_DIRS = [
  { src: 'css', dest: 'css', excludeSuffix: [] },
  { src: 'js', dest: 'js', excludeSuffix: ['.test.js'] },
  { src: 'assets', dest: 'assets', excludeSuffix: [] },
];

async function copyDirectoryFiltered(srcDir, destDir, excludeSuffix = []) {
  await fs.mkdir(destDir, { recursive: true });
  const entries = await fs.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (excludeSuffix.some((suffix) => entry.name.endsWith(suffix))) {
      continue;
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirectoryFiltered(srcPath, destPath, excludeSuffix);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function buildPagesBundle() {
  const siteUrl = normalizeSiteUrl(process.env.SITE_URL);
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  for (const relFile of TEXT_FILES_TO_REWRITE) {
    const raw = await fs.readFile(path.join(ROOT_DIR, relFile), 'utf8');
    const rewritten = rewriteCanonicalUrls(raw, siteUrl);
    await fs.writeFile(path.join(OUT_DIR, relFile), rewritten, 'utf8');
  }

  for (const relFile of STATIC_FILES) {
    await fs.copyFile(path.join(ROOT_DIR, relFile), path.join(OUT_DIR, relFile));
  }

  for (const dirSpec of STATIC_DIRS) {
    await copyDirectoryFiltered(
      path.join(ROOT_DIR, dirSpec.src),
      path.join(OUT_DIR, dirSpec.dest),
      dirSpec.excludeSuffix
    );
  }

  console.log(`Built GitHub Pages bundle in dist-pages/ for ${siteUrl}`);
}

buildPagesBundle().catch((err) => {
  console.error('Failed to prepare GitHub Pages bundle:', err);
  process.exit(1);
});
