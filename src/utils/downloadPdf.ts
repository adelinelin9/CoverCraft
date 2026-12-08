/**
 * Generates and downloads a US Letter PDF of a cover letter.
 * Uses jsPDF (lazy-loaded via dynamic import) for zero up-front bundle cost.
 */
export async function downloadCoverLetterPDF(
  coverLetter: string,
  jobDescription = '',
): Promise<void> {
  const { jsPDF } = await import('jspdf')

  // US Letter dimensions in points (1 pt = 1/72 inch)
  const pageWidth = 612   // 8.5 inches
  const pageHeight = 792  // 11 inches
  const marginLeft = 72   // 1 inch
  const marginTop = 72    // 1 inch
  const marginBottom = 72 // 1 inch
  const contentWidth = pageWidth - 2 * marginLeft  // 468 pt

  const fontSize = 12
  const lineHeight = fontSize * 1.5   // 18 pt — comfortable single-spacing
  const paragraphGap = fontSize * 0.6 // 7.2 pt extra between paragraphs

  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  doc.setFont('Times', 'normal')
  doc.setFontSize(fontSize)

  // y tracks the text baseline; first line starts one fontSize below the top margin
  let y = marginTop + fontSize
  const maxY = pageHeight - marginBottom

  function addLine(text: string) {
    if (y > maxY) {
      doc.addPage()
      y = marginTop + fontSize
    }
    doc.text(text, marginLeft, y)
    y += lineHeight
  }

  // Split on blank-line boundaries (paragraph breaks)
  const paragraphs = coverLetter.trim().split(/\n\n+/)

  for (let pi = 0; pi < paragraphs.length; pi++) {
    const para = paragraphs[pi]
    if (!para.trim()) continue

    for (const line of para.split('\n')) {
      if (line.trim() === '') {
        // Blank line within a block (e.g. extra spacing in address) — advance without text
        y += lineHeight
      } else {
        // Wrap long lines to fit within the content width
        const wrapped = doc.splitTextToSize(line, contentWidth) as string[]
        for (const wl of wrapped) {
          addLine(wl)
        }
      }
    }

    // Extra paragraph spacing between blocks (not after the last one)
    if (pi < paragraphs.length - 1) {
      y += paragraphGap
    }
  }

  doc.save(buildFilename(jobDescription))
}

/**
 * Derives a meaningful filename from the job description.
 *
 * Standard job description format:
 *   Line 0: Job title   ("Software Engineer — New Grad")  ← always skipped
 *   Line 1: Company + location ("Acme Technologies, Salt Lake City, UT")
 *
 * We skip line 0 (always the job title) and scan lines 1–4 for a line that
 * looks like a company name: starts with a capital letter, is short (3–40
 * chars), and doesn't contain job-title or prose keywords.
 *
 * We only return a filename when we can identify the company with confidence.
 * When uncertain, we fall back to "CoverCraft-Cover-Letter.pdf" so the user
 * always gets a sensible default rather than a garbled name.
 *
 * Exported for testing purposes.
 */
export function buildFilename(jobDescription: string): string {
  const lines = jobDescription
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  // Line 0 is always the job title — skip it.
  // We also require at least two non-blank lines to have a company candidate.
  const candidates = lines.slice(1, 5)

  for (const line of candidates) {
    // Strip trailing location info after the first comma:
    //   "Acme Technologies, Salt Lake City, UT" → "Acme Technologies"
    const candidate = line.split(',')[0].trim()

    // Must start with a capital letter (proper noun)
    if (!/^[A-Z]/.test(candidate)) continue

    // Length guard: too short → abbreviation; too long → prose sentence
    if (candidate.length < 3 || candidate.length > 40) continue

    // Skip lines that contain job-title keywords
    if (/\b(engineer|developer|analyst|designer|manager|intern|director|coordinator|specialist|consultant|researcher|programmer|architect|administrator|scientist|lead|senior|junior|staff|principal|position|role|opening|opportunity)\b/i.test(candidate)) continue

    // Skip lines that look like prose / disclaimers
    if (/\b(please|consider|before|submitting|applying|note|read|see|click|visit|follow|submit|required|must|will|should|our|your|this|that|these|those|we|they|you|is|are|was|were|be|been|have|has|had)\b/i.test(candidate)) continue

    // Skip lines with a mid-word period (abbreviation-heavy prose, e.g. "req. 3 yrs exp.")
    if (/\.(?!\s*$)/.test(candidate)) continue

    const slug = candidate
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')

    if (slug.length >= 3) return `CoverLetter-${slug}.pdf`
  }

  return 'CoverCraft-Cover-Letter.pdf'
}
