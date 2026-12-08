import type { SavedCoverLetter } from '../types'

export function deriveCoverLetterTitle(jobDescription: string): string {
  const firstLine = jobDescription
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean)

  if (!firstLine) return 'Untitled cover letter'
  return firstLine.length > 100 ? `${firstLine.slice(0, 97).trimEnd()}…` : firstLine
}

export function formatCoverLetterDate(timestamp: string): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function searchCoverLetters(
  letters: SavedCoverLetter[],
  query: string,
): SavedCoverLetter[] {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return letters

  return letters.filter((letter) => {
    const searchableText = [
      letter.title,
      letter.coverLetter,
      letter.jobDescription,
      formatCoverLetterDate(letter.createdAt),
    ].join('\n').toLocaleLowerCase()

    return terms.every((term) => searchableText.includes(term))
  })
}
