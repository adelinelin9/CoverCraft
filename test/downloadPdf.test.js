/**
 * downloadPdf utility — filename extraction tests
 *
 * Tests the buildFilename helper that derives a PDF filename from a job description.
 * buildFilename now delegates to buildLetterFilename(extractNaming(jd)), so filenames
 * include both company and job title: CoverLetter-{Company}-{JobTitle}.pdf
 *
 * Run with: node --experimental-strip-types --test test/downloadPdf.test.js
 */

import assert from 'node:assert/strict'
import test from 'node:test'
import { buildFilename } from '../src/utils/downloadPdf.ts'

// ─── Happy path — demo scenarios ─────────────────────────────────────────────

test('extracts company and job title from a standard job description', () => {
  const jd = 'Software Engineer - New Grad\nAcme Technologies, Salt Lake City, UT (Hybrid)\n\nAbout the Role...'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Technologies-Software-Engineer-New-Grad.pdf')
})

test('extracts company and job title for marketing scenario', () => {
  const jd = 'Marketing Intern\nBrightfield Consumer Goods, Scottsdale, AZ (Hybrid)\n\nAbout Brightfield...'
  assert.equal(buildFilename(jd), 'CoverLetter-Brightfield-Consumer-Goods-Marketing-Intern.pdf')
})

test('extracts company and job title for healthcare scenario', () => {
  const jd = 'Public Health Intern\nMeridian Community Health, Northern Virginia (In-Person)\n\nAbout Meridian...'
  assert.equal(buildFilename(jd), 'CoverLetter-Meridian-Community-Health-Public-Health-Intern.pdf')
})

// ─── Regression — prose text must not become the filename ────────────────────

test('regression: skips disclaimer on line 1 and finds company name on a later line', () => {
  const jd = 'Software Engineer\nConsider before submitting an application.\nTesla, Austin, TX'
  assert.equal(buildFilename(jd), 'CoverLetter-Tesla-Software-Engineer.pdf')
})

test('regression: skips a lowercase prose line and finds company name after it', () => {
  const jd = 'Role Title\nplease read the requirements carefully\nAcme Corp, New York'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp-Role-Title.pdf')
})

test('regression: job title on line 0 is included in the filename alongside company', () => {
  const jd = 'Software Engineer\nAcme Corp, San Francisco, CA'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp-Software-Engineer.pdf')
})

// ─── Fallback cases ───────────────────────────────────────────────────────────

test('falls back to CoverLetter.pdf when job description is empty', () => {
  assert.equal(buildFilename(''), 'CoverLetter.pdf')
})

test('falls back to job-title-only name when there is only one line', () => {
  // Single-line input: job title can still be used
  assert.equal(buildFilename('Software Engineer'), 'CoverLetter-Software-Engineer.pdf')
})

test('falls back to job-title-only when company candidate is too long', () => {
  const jd = 'Job Title\n' + 'A'.repeat(41) + ', Location'
  assert.equal(buildFilename(jd), 'CoverLetter-Job-Title.pdf')
})

test('falls back to job-title-only when all candidate lines contain job-title keywords', () => {
  const jd = 'Software Engineer\nSenior Developer Role\nFrontend Designer Position'
  assert.equal(buildFilename(jd), 'CoverLetter-Software-Engineer.pdf')
})

// ─── Slug generation ─────────────────────────────────────────────────────────

test('strips special characters and includes both company and job title slugs', () => {
  const jd = 'Job Title\nAcme Corp, Salt Lake City'
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp-Job-Title.pdf')
})

// ─── Regression — paragraph must never become filename ───────────────────────

test('regression: does not use marketing paragraph after "About the job" as filename', () => {
  const jd = [
    'About the job',
    'We are a fast-growing startup passionate about transforming the world of software development with cutting-edge technology.',
    'Software Engineer',
    'Acme Corp, New York',
  ].join('\n')
  assert.equal(buildFilename(jd), 'CoverLetter-Acme-Corp-Software-Engineer.pdf')
})

test('regression: falls back to CoverLetter.pdf when only prose paragraphs are present', () => {
  const jd = [
    'About the job',
    'We are looking for someone passionate about making a difference in the world.',
    'Our team is growing and we want you to join us.',
  ].join('\n')
  assert.equal(buildFilename(jd), 'CoverLetter.pdf')
})
