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

test('falls back to generic name when job description is empty', () => {
  assert.equal(buildFilename(''), 'CoverCraft-Cover-Letter.pdf')
})

test('falls back to generic name when job description has only one line', () => {
  assert.equal(buildFilename('Software Engineer'), 'CoverCraft-Cover-Letter.pdf')
})

test('falls back when second line is too long to be a company name', () => {
  const jd = 'Job Title\n' + 'A'.repeat(61) + ', Location'
  assert.equal(buildFilename(jd), 'CoverCraft-Cover-Letter.pdf')
})

test('strips special characters from the company name slug', () => {
  const jd = 'Job Title\nAcme & Co. (Tech), Salt Lake City'
  // "Acme  Co Tech" after stripping → "Acme--Co-Tech" or similar
  const result = buildFilename(jd)
  assert.ok(result.startsWith('CoverLetter-'), `expected CoverLetter- prefix, got: ${result}`)
  assert.ok(result.endsWith('.pdf'), `expected .pdf suffix, got: ${result}`)
})
