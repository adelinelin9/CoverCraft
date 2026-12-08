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
 * Most job descriptions follow the convention:
 *   Line 0: Job title   ("Software Engineer — New Grad")
 *   Line 1: Company + location ("Acme Technologies, Salt Lake City, UT")
 *
 * We extract the company name from line 1 (before the first comma).
 * Falls back to a generic name when the structure doesn't match.
 *
 * Exported for testing purposes.
 */
export function buildFilename(jobDescription: string): string {
  const lines = jobDescription
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length >= 2) {
    const companyPart = lines[1].split(',')[0].trim()
    if (companyPart.length >= 3 && companyPart.length <= 60) {
      const slug = companyPart
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
      if (slug.length >= 3) return `CoverLetter-${slug}.pdf`
    }
  }

  return 'CoverCraft-Cover-Letter.pdf'
}
