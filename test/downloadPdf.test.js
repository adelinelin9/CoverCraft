/**
 * downloadPdf utility — filename extraction tests
 *
 * Tests the buildFilename helper that derives a PDF filename from a job description.
 *
 * Run with: node --experimental-strip-types --test test/downloadPdf.test.js
 */

import assert from 'node:assert/strict'
import test from 'node:test'
import { buildFilename } from '../src/utils/downloadPdf.ts'

// ─── Happy path — demo scenarios ─────────────────────────────────────────────

test('extracts company name from second line of a standard job description', () => {
  const jd = 'Software Engineer - New Grad\nAcme Technologies, Salt Lake City, UT (Hybrid)\n\nAbout the Role...'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Technologies.pdf')
})

test('extracts company name for marketing scenario', () => {
  const jd = 'Marketing Intern\nBrightfield Consumer Goods, Scottsdale, AZ (Hybrid)\n\nAbout Brightfield...'
  assert.equal(buildFilename(jd), 'CoverLetter-Brightfield-Consumer-Goods.pdf')
})

test('extracts company name for healthcare scenario', () => {
  const jd = 'Public Health Intern\nMeridian Community Health, Northern Virginia (In-Person)\n\nAbout Meridian...'
  assert.equal(buildFilename(jd), 'CoverLetter-Meridian-Community-Health.pdf')
})

// ─── Regression — prose text must not become the filename ────────────────────

test('regression: skips disclaimer on line 1 and finds company name on a later line', () => {
  // Real-world JDs sometimes have preamble prose before the company name
  const jd = 'Software Engineer\nConsider before submitting an application.\nTesla, Austin, TX'
  // "Consider before submitting..." is filtered out; "Tesla" is correctly found
  assert.equal(buildFilename(jd), 'CoverLetter-Tesla.pdf')
})

test('regression: skips a lowercase prose line and finds company name after it', () => {
  const jd = 'Role Title\nplease read the requirements carefully\nAcme Corp, New York'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp.pdf')
})

test('regression: job title on line 0 is never used as the filename', () => {
  // Even a capitalised job title must not become the filename
  const jd = 'Software Engineer\nAcme Corp, San Francisco, CA'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp.pdf')
})

// ─── Fallback cases ───────────────────────────────────────────────────────────

test('falls back to generic name when job description is empty', () => {
  assert.equal(buildFilename(''), 'CoverCraft-Cover-Letter.pdf')
})

test('falls back to generic name when there is only a job title line', () => {
  // Single-line input has nothing to scan after skipping line 0
  assert.equal(buildFilename('Software Engineer'), 'CoverCraft-Cover-Letter.pdf')
})

test('falls back when company candidate is too long', () => {
  const jd = 'Job Title\n' + 'A'.repeat(41) + ', Location'
  assert.equal(buildFilename(jd), 'CoverCraft-Cover-Letter.pdf')
})

test('falls back when all candidate lines contain job-title keywords', () => {
  const jd = 'Software Engineer\nSenior Developer Role\nFrontend Designer Position'
  assert.equal(buildFilename(jd), 'CoverCraft-Cover-Letter.pdf')
})

// ─── Slug generation ─────────────────────────────────────────────────────────

test('strips special characters from the company name slug', () => {
  const jd = 'Job Title\nAcme Corp, Salt Lake City'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp.pdf')
})
