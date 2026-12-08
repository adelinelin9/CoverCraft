/**
 * refinementSuggestions — unit tests
 *
 * Tests buildRefinementSuggestion and buildRefinementLabel pure functions.
 *
 * Run with: node --experimental-strip-types --test test/refinementSuggestions.test.js
 */

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildRefinementSuggestion,
  buildRefinementLabel,
} from '../src/utils/refinementSuggestions.ts'

// ─── buildRefinementSuggestion ────────────────────────────────────────────────

test('tone: professional produces a grounded instruction', () => {
  const result = buildRefinementSuggestion('tone', 'professional')
  assert.ok(result.includes('professional'), 'should mention professional tone')
  assert.ok(
    result.toLowerCase().includes('do not alter'),
    'should include grounding instruction',
  )
})

test('tone: confident produces a grounded instruction', () => {
  const result = buildRefinementSuggestion('tone', 'confident')
  assert.ok(result.includes('confident'), 'should mention confident tone')
  assert.ok(
    result.toLowerCase().includes('do not alter'),
    'should include grounding instruction',
  )
})

test('tone: conversational produces a grounded instruction', () => {
  const result = buildRefinementSuggestion('tone', 'conversational')
  assert.ok(result.includes('conversational'), 'should mention conversational tone')
  assert.ok(
    result.toLowerCase().includes('do not alter'),
    'should include grounding instruction',
  )
})

test('concise: preserves experiences in instruction', () => {
  const result = buildRefinementSuggestion('concise')
  assert.ok(result.toLowerCase().includes('concise'), 'should mention concise')
  assert.ok(result.toLowerCase().includes('preserve'), 'should instruct to preserve content')
})

test('tailor: explicitly forbids introducing new experiences', () => {
  const result = buildRefinementSuggestion('tailor')
  assert.ok(
    result.toLowerCase().includes('do not introduce'),
    'should forbid introducing new experiences',
  )
})

test('accomplishments: explicitly forbids inventing new metrics', () => {
  const result = buildRefinementSuggestion('accomplishments')
  assert.ok(
    result.toLowerCase().includes('do not invent'),
    'should forbid inventing accomplishments',
  )
})

test('custom: returns trimmed user text verbatim', () => {
  const userText = '  Make the opening paragraph more specific.  '
  const result = buildRefinementSuggestion('custom', undefined, userText)
  assert.equal(result, 'Make the opening paragraph more specific.')
})

test('custom: handles multi-line instructions', () => {
  const userText = 'First change.\nSecond change.'
  const result = buildRefinementSuggestion('custom', undefined, userText)
  assert.equal(result, 'First change.\nSecond change.')
})

// ─── buildRefinementLabel ─────────────────────────────────────────────────────

test('label: tone includes tone name', () => {
  assert.equal(buildRefinementLabel('tone', 'professional'), 'Adjust tone — Professional')
  assert.equal(buildRefinementLabel('tone', 'confident'), 'Adjust tone — Confident')
  assert.equal(buildRefinementLabel('tone', 'conversational'), 'Adjust tone — Conversational')
})

test('label: concise returns expected string', () => {
  assert.equal(buildRefinementLabel('concise'), 'Make it more concise')
})

test('label: tailor returns expected string', () => {
  assert.equal(buildRefinementLabel('tailor'), 'Tailor it to the role')
})

test('label: accomplishments returns expected string', () => {
  assert.equal(buildRefinementLabel('accomplishments'), 'Highlight accomplishments')
})

test('label: custom returns expected string', () => {
  assert.equal(buildRefinementLabel('custom'), 'Custom refinement')
})

// ─── Grounding regression — ensure suggestions never invite fabrication ───────

test('no refinement suggestion contains the word "invent" as a command', () => {
  const options = ['concise', 'tailor', 'accomplishments']
  for (const opt of options) {
    const result = buildRefinementSuggestion(opt)
    // "invent" should only appear in a prohibition, never as a positive directive
    const idx = result.toLowerCase().indexOf('invent')
    if (idx !== -1) {
      // The word "invent" must be preceded by a negation ("not", "never", "do not")
      const context = result.slice(Math.max(0, idx - 15), idx).toLowerCase()
      assert.ok(
        context.includes('not') || context.includes('never') || context.includes("don't"),
        `option "${opt}" uses "invent" without a negation — this could invite fabrication`,
      )
    }
  }
})
