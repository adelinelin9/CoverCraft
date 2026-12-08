const GENERIC_HEADINGS =
  /^(about\s+(the\s+)?(job|role|company|us|position|this\s+role)|job\s+(description|details|summary|posting)|role\s+(summary|overview|description)|the\s+role|our\s+(company|team|mission|culture)|overview|description|position\s+(summary|overview)|responsibilities|requirements|qualifications|what\s+you('ll|will)|who\s+we\s+are|why\s+(join\s+us|work\s+here)|join\s+(our\s+team|us)|apply\s+(now|today)|full[\s-]time|part[\s-]time|hybrid|remote|on[\s-]site)/i

const JOB_TITLE_KEYWORDS =
  /\b(engineer|developer|analyst|designer|manager|intern|director|coordinator|specialist|consultant|researcher|programmer|architect|administrator|scientist|lead|senior|junior|staff|principal|position|role|opening|opportunity)\b/i

const PROSE_KEYWORDS =
  /\b(please|consider|before|submitting|applying|note|read|see|click|visit|follow|submit|required|must|will|should|our|your|this|that|these|those|we|they|you|is|are|was|were|be|been|have|has|had)\b/i

/**
 * Returns true only if a string plausibly looks like a job title:
 *   - Short enough to be a title (≤ 60 chars, ≤ 8 words)
 *   - No sentence-ending punctuation (., ?, !)
 *   - Starts with a capital letter or digit
 *
 * This guards against marketing paragraphs, full sentences, or prose blocks
 * being mistaken for a job title when scanning a job description.
 */
function isLikelyJobTitle(text: string): boolean {
  if (text.length < 2 || text.length > 60) return false
  if (text.trim().split(/\s+/).length > 8) return false
  if (/[.?!]/.test(text)) return false
  if (!/^[A-Z0-9]/.test(text)) return false
  return true
}

/**
 * Extracts a job title and company name from a job description.
 *
 * Supports two formats:
 *   Standard: Scans up to the first 8 lines for a valid job title (skipping
 *             generic headings and prose paragraphs), then looks for a company
 *             name in the following lines.
 *   LinkedIn:  "Job Title · Company Name" on a single line.
 *
 * Returns empty strings when reliable extraction is not possible — callers
 * should treat empty strings as "unknown" and fall back gracefully.
 */
export function extractNaming(jobDescription: string): { company: string; jobTitle: string } {
  const lines = jobDescription
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length === 0) return { company: '', jobTitle: '' }

  const firstLine = lines[0]

  // LinkedIn format: "Job Title · Company Name"
  if (firstLine.includes('·')) {
    const parts = firstLine.split('·').map((p) => p.trim())
    if (parts.length >= 2 && parts[0] && parts[1]) {
      const company = parts[1].split(',')[0].trim()
      // Validate both sides before accepting
      if (isLikelyJobTitle(parts[0])) {
        return { jobTitle: parts[0], company }
      }
    }
  }

  // Standard format: scan for the first line that looks like a job title
  // (not a generic heading, not a paragraph or sentence).
  let jobTitleIndex = -1
  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const line = lines[i]
    if (!GENERIC_HEADINGS.test(line) && isLikelyJobTitle(line)) {
      jobTitleIndex = i
      break
    }
  }

  if (jobTitleIndex === -1) return { company: '', jobTitle: '' }

  const jobTitle = lines[jobTitleIndex]
  const candidates = lines.slice(jobTitleIndex + 1, jobTitleIndex + 6)

  for (const line of candidates) {
    if (GENERIC_HEADINGS.test(line)) continue

    const candidate = line.split(',')[0].trim()

    if (!/^[A-Z]/.test(candidate)) continue
    if (candidate.length < 3 || candidate.length > 40) continue
    if (JOB_TITLE_KEYWORDS.test(candidate)) continue
    if (PROSE_KEYWORDS.test(candidate)) continue
    if (/\.(?!\s*$)/.test(candidate)) continue

    return { jobTitle, company: candidate }
  }

  return { jobTitle, company: '' }
}

function toSlug(text: string): string {
  return text
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
}

/**
 * Builds a PDF filename from extracted naming.
 * Format: CoverLetter-{Company}-{JobTitle}.pdf
 * Falls back gracefully when fields are missing.
 */
export function buildLetterFilename(naming: { company: string; jobTitle: string }): string {
  const companySlug = naming.company ? toSlug(naming.company) : ''
  const jobSlug = naming.jobTitle ? toSlug(naming.jobTitle) : ''

  if (companySlug.length >= 3 && jobSlug.length >= 2) {
    return `CoverLetter-${companySlug}-${jobSlug}.pdf`
  }
  if (companySlug.length >= 3) {
    return `CoverLetter-${companySlug}.pdf`
  }
  if (jobSlug.length >= 2) {
    return `CoverLetter-${jobSlug}.pdf`
  }
  return 'CoverLetter.pdf'
}

/**
 * Builds a human-readable display title from extracted naming.
 * Format: "Job Title at Company" or just "Job Title" or "Position at Company"
 */
export function buildLetterTitle(naming: { company: string; jobTitle: string }): string {
  const { company, jobTitle } = naming
  if (jobTitle && company) return `${jobTitle} at ${company}`
  if (jobTitle) return jobTitle
  if (company) return `Position at ${company}`
  return 'Untitled cover letter'
}
