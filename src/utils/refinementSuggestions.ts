/**
 * Pure functions for building grounded refinement suggestion strings.
 *
 * Each suggestion is designed to instruct the existing /revise endpoint to
 * make a specific, bounded change while never adding information not already
 * present in the cover letter.
 *
 * Exported so they can be unit-tested independently of the React component.
 */

export type RefinementOption = 'tone' | 'concise' | 'tailor' | 'accomplishments' | 'custom'
export type ToneOption = 'professional' | 'confident' | 'conversational'

export const TONE_LABELS: Record<ToneOption, string> = {
  professional: 'Professional',
  confident: 'Confident',
  conversational: 'Conversational',
}

export const TONE_DESCRIPTIONS: Record<ToneOption, string> = {
  professional: 'Polished and formal',
  confident: 'Assertive and self-assured',
  conversational: 'Natural and approachable',
}

export const REFINEMENT_OPTIONS: {
  id: RefinementOption
  title: string
  desc: string
}[] = [
  {
    id: 'tone',
    title: 'Adjust the tone',
    desc: 'Professional · Confident · Conversational',
  },
  {
    id: 'concise',
    title: 'Make it more concise',
    desc: 'Remove unnecessary wording while preserving your key experiences.',
  },
  {
    id: 'tailor',
    title: 'Tailor it to the role',
    desc: 'Strengthen connections between your experiences and the job description.',
  },
  {
    id: 'accomplishments',
    title: 'Highlight accomplishments',
    desc: 'Better emphasize your existing achievements and results.',
  },
  {
    id: 'custom',
    title: 'Something else',
    desc: 'Enter your own refinement instructions.',
  },
]

/**
 * Builds the suggestion string sent to the /revise endpoint.
 * Every case explicitly instructs the AI not to invent new information.
 */
export function buildRefinementSuggestion(
  option: RefinementOption,
  tone?: ToneOption,
  custom?: string,
): string {
  switch (option) {
    case 'tone': {
      const toneMap: Record<ToneOption, string> = {
        professional: 'more professional and polished',
        confident: 'more confident and self-assured',
        conversational: 'more conversational and natural',
      }
      return (
        `Adjust the tone of this letter to sound ${toneMap[tone!]}. ` +
        `Change only the word choice and sentence structure — ` +
        `do not alter any facts, experiences, accomplishments, or key details.`
      )
    }
    case 'concise':
      return (
        'Make this letter more concise by removing unnecessary words, filler phrases, and redundant sentences. ' +
        'Preserve all experiences, accomplishments, and key details exactly.'
      )
    case 'tailor':
      return (
        'Strengthen the connections between the experiences already mentioned in this letter and the job requirements. ' +
        'Do not introduce new experiences, skills, or qualifications not already present in the letter.'
      )
    case 'accomplishments':
      return (
        'Better emphasize the achievements, impact, and measurable results already mentioned in this letter. ' +
        'Do not invent, add, or imply any new metrics or accomplishments not already present.'
      )
    case 'custom':
      return custom!.trim()
  }
}

/**
 * Returns a short human-readable label for the preview banner.
 */
export function buildRefinementLabel(option: RefinementOption, tone?: ToneOption): string {
  switch (option) {
    case 'tone':
      return `Adjust tone — ${TONE_LABELS[tone!]}`
    case 'concise':
      return 'Make it more concise'
    case 'tailor':
      return 'Tailor it to the role'
    case 'accomplishments':
      return 'Highlight accomplishments'
    case 'custom':
      return 'Custom refinement'
  }
}
