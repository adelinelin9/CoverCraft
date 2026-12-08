import { buildLetterFilename, extractNaming } from './coverLetterNaming.ts'

/**
 * Generates and downloads a US Letter PDF of a cover letter.
 * Uses jsPDF (lazy-loaded via dynamic import) for zero up-front bundle cost.
 */
export async function downloadCoverLetterPDF(
  coverLetter: string,
  options: { jobDescription?: string; company?: string; jobTitle?: string } = {},
): Promise<void> {
  const { jobDescription = '', company, jobTitle } = options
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

  const naming = extractNaming(jobDescription)
  doc.save(buildLetterFilename({
    company: company ?? naming.company,
    jobTitle: jobTitle ?? naming.jobTitle,
  }))
}

/**
 * Derives a PDF filename from a job description string.
 * Delegates to the shared naming utility (extractNaming + buildLetterFilename).
 * Exported for testing purposes.
 */
export function buildFilename(jobDescription: string): string {
  return buildLetterFilename(extractNaming(jobDescription))
}
