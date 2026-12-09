import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAGES_URL,
  normalizeSiteUrl,
  rewriteCanonicalUrls,
} from './pages-utils.mjs';

test('normalizeSiteUrl handles empty input, project subpaths, and custom domains', () => {
  assert.equal(normalizeSiteUrl(''), DEFAULT_PAGES_URL);
  assert.equal(
    normalizeSiteUrl('https://alice.github.io/motion-lab'),
    'https://alice.github.io/motion-lab/'
  );
  assert.equal(
    normalizeSiteUrl('https://rexroshan.com/'),
    'https://rexroshan.com/'
  );
  assert.equal(
    normalizeSiteUrl('rexroshan.com'),
    'https://rexroshan.com/'
  );
});

test('rewriteCanonicalUrls replaces all default URL references cleanly', () => {
  const sample = [
    `<link rel="canonical" href="${DEFAULT_PAGES_URL}" />`,
    `<meta property="og:image" content="${DEFAULT_PAGES_URL}assets/og-card.jpg" />`,
  ].join('\n');

  const rewritten = rewriteCanonicalUrls(sample, 'https://studio.example.com');
  assert.equal(
    rewritten,
    [
      '<link rel="canonical" href="https://studio.example.com/" />',
      '<meta property="og:image" content="https://studio.example.com/assets/og-card.jpg" />',
    ].join('\n')
  );
});
