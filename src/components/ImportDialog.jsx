import { useState } from 'react'
import { pdfToLines } from '../lib/pdfText'
import { heuristicParse } from '../lib/heuristicParse'
import { extractCvWithClaude, describeApiError, hasApiKey } from '../lib/aiExtract'
import { getApiKey } from '../lib/storage'

export default function ImportDialog({ lang, onClose, onImport, onOpenSettings }) {
  const apiKey = getApiKey()
  const aiReady = hasApiKey(apiKey)
  const [file, setFile] = useState(null)
  const [method, setMethod] = useState(aiReady ? 'ai' : 'offline')
  const [target, setTarget] = useState('current')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const pick = (f) => {
    setError('')
    if (f && f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file.')
      return
    }
    setFile(f || null)
  }

  async function run() {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const buf = await file.arrayBuffer()
      const langs = method === 'ai' && target === 'both' ? ['vi', 'en'] : [lang]
      const result = {}
      if (method === 'ai') {
        for (const l of langs) {
          setStatus(`Claude is reading the CV${langs.length > 1 ? ` (${l.toUpperCase()})` : ''}… this can take a minute.`)
          result[l] = await extractCvWithClaude({ apiKey, arrayBuffer: buf.slice(0), lang: l })
        }
      } else {
        setStatus('Reading PDF text…')
        const lines = await pdfToLines(buf)
        if (lines.length < 3) throw new Error('No selectable text found — this PDF is probably a scanned image. Use the Claude option instead.')
        result[lang] = heuristicParse(lines, lang)
      }
      onImport(result)
      onClose()
    } catch (err) {
      setError(method === 'ai' ? describeApiError(err) : err.message || String(err))
    } finally {
      setBusy(false)
      setStatus('')
    }
  }

  return (
    <div className="modal-backdrop no-print" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="modal" role="dialog" aria-label="Import CV from PDF">
        <h2>Import a CV from PDF</h2>
        <p className="muted">The content of the PDF is poured into your current template. Your photo, template and colour stay as they are, and you can undo.</p>

        <label
          className={`dropzone${file ? ' has-file' : ''}`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            pick(e.dataTransfer.files[0])
          }}
        >
          <input type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pick(e.target.files[0])} />
          {file ? <>📄 {file.name} <span className="muted">({Math.round(file.size / 1024)} KB)</span></> : <>Drop a PDF here or <u>browse</u></>}
        </label>

        <fieldset>
          <legend>Extraction method</legend>
          <label className="radio">
            <input type="radio" checked={method === 'ai'} disabled={!aiReady} onChange={() => setMethod('ai')} />
            <span>
              <b>Claude AI</b>: best accuracy, handles any layout and scanned PDFs, and can translate.
              {!aiReady && (
                <> <button type="button" className="link-btn" onClick={onOpenSettings}>Add your API key</button> to enable it.</>
              )}
            </span>
          </label>
          <label className="radio">
            <input type="radio" checked={method === 'offline'} onChange={() => setMethod('offline')} />
            <span>
              <b>Offline parser</b>: free and private, runs in the browser. Works best on simple single-column CVs; expect to tidy up.
            </span>
          </label>
        </fieldset>

        {method === 'ai' && (
          <fieldset>
            <legend>Fill which language</legend>
            <label className="radio">
              <input type="radio" checked={target === 'current'} onChange={() => setTarget('current')} />
              <span>Current language only ({lang.toUpperCase()})</span>
            </label>
            <label className="radio">
              <input type="radio" checked={target === 'both'} onChange={() => setTarget('both')} />
              <span>Both VI and EN (Claude translates; two requests)</span>
            </label>
          </fieldset>
        )}

        {status && <p className="status">⏳ {status}</p>}
        {error && <p className="error">⚠ {error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="button" className="toolbar-btn" disabled={!file || busy} onClick={run}>
            {busy ? 'Importing…' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  )
}
