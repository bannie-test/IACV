import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

/**
 * Extract text from a PDF as an array of visual lines (top-to-bottom, left-to-right).
 * Items that share a baseline are joined; a large horizontal gap becomes " | " so
 * two-column rows like "Job title ........ 2022 – 2024" stay recognisable.
 */
export async function pdfToLines(arrayBuffer) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) }).promise
  const lines = []
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const content = await page.getTextContent()
    const rows = []
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue
      const [, , , , x, y] = item.transform
      const h = Math.abs(item.transform[3]) || item.height || 10
      let row = rows.find((r) => Math.abs(r.y - y) < Math.max(2, h * 0.4))
      if (!row) rows.push((row = { y, h, items: [] }))
      row.items.push({ x, w: item.width, str: item.str, h })
      row.h = Math.max(row.h, h)
    }
    rows.sort((a, b) => b.y - a.y)
    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x)
      let text = ''
      let prevEnd = null
      for (const it of row.items) {
        if (prevEnd !== null) {
          const gap = it.x - prevEnd
          if (gap > row.h * 3) text += ' | '
          else if (gap > row.h * 0.15 && !text.endsWith(' ') && !it.str.startsWith(' ')) text += ' '
        }
        text += it.str
        prevEnd = it.x + it.w
      }
      text = text.replace(/\s+/g, ' ').trim()
      if (text) lines.push({ text, size: row.h, page: p })
    }
  }
  return lines
}
