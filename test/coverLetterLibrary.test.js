import assert from 'node:assert/strict'
import test from 'node:test'
import {
  deriveCoverLetterTitle,
  formatCoverLetterDate,
  searchCoverLetters,
} from '../src/utils/coverLetterLibrary.ts'

const letters = [
  {
    id: '1',
    title: 'Software Engineer at Acme Corp',
    jobTitle: 'Software Engineer',
    company: 'Acme Corp',
    coverLetter: 'I build accessible React applications.',
    jobDescription: 'Software Engineer\nAcme Corp, New York',
    createdAt: '2026-01-02T12:00:00.000Z',
    updatedAt: '2026-01-02T12:00:00.000Z',
  },
  {
    id: '2',
    title: 'Marketing Intern at Brightfield Goods',
    jobTitle: 'Marketing Intern',
    company: 'Brightfield Goods',
    coverLetter: 'I research audiences and analyze campaigns.',
    jobDescription: 'Marketing Intern\nBrightfield Goods, Chicago',
    createdAt: '2026-02-03T12:00:00.000Z',
    updatedAt: '2026-02-03T12:00:00.000Z',
  },
]

test('derives a concise title combining job title and company', () => {
  assert.equal(deriveCoverLetterTitle('\n Software Engineer \nAcme Corp'), 'Software Engineer at Acme Corp')
  assert.equal(deriveCoverLetterTitle(''), 'Untitled cover letter')
  // A string longer than 60 chars is not a valid job title — falls back to 'Untitled cover letter'
  assert.equal(deriveCoverLetterTitle('A'.repeat(110)), 'Untitled cover letter')
})

test('searches title, company, full letter text, and multiple terms case-insensitively', () => {
  assert.deepEqual(searchCoverLetters(letters, 'software').map((letter) => letter.id), ['1'])
  assert.deepEqual(searchCoverLetters(letters, 'brightfield').map((letter) => letter.id), ['2'])
  assert.deepEqual(searchCoverLetters(letters, 'ACCESSIBLE react').map((letter) => letter.id), ['1'])
  assert.deepEqual(searchCoverLetters(letters, 'react campaigns'), [])
  assert.deepEqual(searchCoverLetters(letters, ''), letters)
})

test('searches company and jobTitle fields explicitly', () => {
  assert.deepEqual(searchCoverLetters(letters, 'acme corp').map((letter) => letter.id), ['1'])
  assert.deepEqual(searchCoverLetters(letters, 'marketing intern').map((letter) => letter.id), ['2'])
})

test('formats valid creation dates and gracefully handles invalid timestamps', () => {
  const formatted = formatCoverLetterDate('2026-01-02T12:00:00.000Z')
  assert.ok(formatted.includes('2026'))
  assert.equal(formatCoverLetterDate('not-a-date'), 'Date unavailable')
})
