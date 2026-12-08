import assert from 'node:assert/strict'
import test from 'node:test'
import { buildLetterFilename, buildLetterTitle, extractNaming } from '../src/utils/coverLetterNaming.ts'

// ─── extractNaming ────────────────────────────────────────────────────────────

test('standard format: extracts job title from line 1 and company from line 2', () => {
  const result = extractNaming('Software Engineer - New Grad\nAcme Technologies, Salt Lake City, UT')
  assert.deepEqual(result, { jobTitle: 'Software Engineer - New Grad', company: 'Acme Technologies' })
})

test('LinkedIn format: splits on middle dot', () => {
  const result = extractNaming('Software Engineer · Acme Technologies')
  assert.deepEqual(result, { jobTitle: 'Software Engineer', company: 'Acme Technologies' })
})

test('LinkedIn format: strips location after company comma', () => {
  const result = extractNaming('Marketing Intern · Brightfield Consumer Goods, Chicago, IL')
  assert.deepEqual(result, { jobTitle: 'Marketing Intern', company: 'Brightfield Consumer Goods' })
})

test('skips generic "About the job" heading when scanning for company', () => {
  const result = extractNaming('Software Engineer\nAbout the job\nAcme Technologies, New York')
  assert.deepEqual(result, { jobTitle: 'Software Engineer', company: 'Acme Technologies' })
})

test('skips generic "Job description" heading', () => {
  const result = extractNaming('Marketing Intern\nJob description\nBrightfield Goods, Chicago')
  assert.deepEqual(result, { jobTitle: 'Marketing Intern', company: 'Brightfield Goods' })
})

test('skips a generic heading at the very start to find the actual job title', () => {
  const result = extractNaming('About the job\nSoftware Engineer\nAcme Technologies, New York')
  assert.deepEqual(result, { jobTitle: 'Software Engineer', company: 'Acme Technologies' })
})

test('skips "Job description" at start and extracts title and company from subsequent lines', () => {
  const result = extractNaming('Job description\nMarketing Intern\nBrightfield Goods, Chicago')
  assert.deepEqual(result, { jobTitle: 'Marketing Intern', company: 'Brightfield Goods' })
})

test('regression: skips long marketing paragraph after "About the job" to find actual job title', () => {
  const jd = [
    'About the job',
    'We are a fast-growing startup passionate about transforming the world of software development with cutting-edge technology and an incredible team.',
    'Software Engineer',
    'Acme Technologies, San Francisco, CA',
  ].join('\n')
  assert.deepEqual(extractNaming(jd), { jobTitle: 'Software Engineer', company: 'Acme Technologies' })
})

test('returns empty strings when no valid job title can be found', () => {
  const jd = [
    'About the job',
    'We are looking for someone who is passionate about making a difference in the world.',
    'Our team is growing and we want you to join us on this journey.',
  ].join('\n')
  assert.deepEqual(extractNaming(jd), { company: '', jobTitle: '' })
})

test('returns empty strings for empty job description', () => {
  assert.deepEqual(extractNaming(''), { company: '', jobTitle: '' })
})

test('returns job title only when no company can be identified', () => {
  assert.deepEqual(extractNaming('Software Engineer'), { company: '', jobTitle: 'Software Engineer' })
})

// ─── buildLetterFilename ──────────────────────────────────────────────────────

test('buildLetterFilename: both company and job title produces combined filename', () => {
  assert.equal(
    buildLetterFilename({ company: 'Acme Technologies', jobTitle: 'Software Engineer' }),
    'CoverLetter-Acme-Technologies-Software-Engineer.pdf',
  )
})

test('buildLetterFilename: company only', () => {
  assert.equal(
    buildLetterFilename({ company: 'Acme Technologies', jobTitle: '' }),
    'CoverLetter-Acme-Technologies.pdf',
  )
})

test('buildLetterFilename: job title only', () => {
  assert.equal(
    buildLetterFilename({ company: '', jobTitle: 'Software Engineer' }),
    'CoverLetter-Software-Engineer.pdf',
  )
})

test('buildLetterFilename: neither present falls back to CoverLetter.pdf', () => {
  assert.equal(buildLetterFilename({ company: '', jobTitle: '' }), 'CoverLetter.pdf')
})

test('buildLetterFilename: collapses multiple hyphens in slug', () => {
  assert.equal(
    buildLetterFilename({ company: 'Acme', jobTitle: 'Software Engineer - New Grad' }),
    'CoverLetter-Acme-Software-Engineer-New-Grad.pdf',
  )
})

// ─── buildLetterTitle ─────────────────────────────────────────────────────────

test('buildLetterTitle: both present', () => {
  assert.equal(
    buildLetterTitle({ jobTitle: 'Software Engineer', company: 'Acme Technologies' }),
    'Software Engineer at Acme Technologies',
  )
})

test('buildLetterTitle: job title only', () => {
  assert.equal(buildLetterTitle({ jobTitle: 'Software Engineer', company: '' }), 'Software Engineer')
})

test('buildLetterTitle: company only', () => {
  assert.equal(
    buildLetterTitle({ company: 'Acme Technologies', jobTitle: '' }),
    'Position at Acme Technologies',
  )
})

test('buildLetterTitle: neither present', () => {
  assert.equal(buildLetterTitle({ company: '', jobTitle: '' }), 'Untitled cover letter')
})
