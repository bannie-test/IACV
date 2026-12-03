import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CvContext } from './components/CvContext'
import { CvPage, TEMPLATES } from './components/Templates'
import SettingsDialog from './components/SettingsDialog'
import { LANGS, myDefaultCv, blankCv, normalizeCv, stripIds } from './lib/cvModel'
import { loadState, saveState } from './lib/storage'

// PDF.js + the Claude SDK are only loaded when the import dialog opens
const ImportDialog = lazy(() => import('./components/ImportDialog'))

const DEFAULT_AVATAR =
  'https://plus.unsplash.com/premium_photo-1720253089384-6876aba379e7?q=80&w=600&auto=format&fit=crop'

const ACCENTS = ['#2e74c0', '#1a2a4a', '#0f766e', '#7c3aed', '#be123c', '#b45309', '#374151']

function initialState() {
  const saved = loadState()
  if (saved?.cv?.vi && saved?.cv?.en) return saved
  return {
    lang: 'vi',
    template: 'classic',
    accent: '#2e74c0',
    showAvatar: false,
    avatar: DEFAULT_AVATAR,
    cv: { vi: myDefaultCv('vi'), en: myDefaultCv('en') },
  }
}

export default function App() {
  const [state, setState] = useState(initialState)
  const [undoStack, setUndoStack] = useState([])
  const [dialog, setDialog] = useState(null) // 'import' | 'settings' | null
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const jsonInput = useRef(null)

  // autosave (debounced, plus a final save when the tab is closed or reloaded)
  const latest = useRef(state)
  latest.current = state
  useEffect(() => {
    const flush = () => saveState(latest.current)
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])
  useEffect(() => {
    const t = setTimeout(() => {
      if (!saveState(state)) setToast('Could not autosave — the photo may be too large for browser storage.')
    }, 400)
    return () => clearTimeout(t)
  }, [state])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const patch = (p) => setState((s) => ({ ...s, ...p }))

  /** Big changes (import, reset…) are undoable. */
  const commit = (fn, message) => {
    setUndoStack((u) => [...u.slice(-19), state])
    setState((s) => fn(structuredClone(s)))
    if (message) setToast(message)
  }
  const undo = () => {
    if (!undoStack.length) return
    setState(undoStack[undoStack.length - 1])
    setUndoStack((u) => u.slice(0, -1))
    setToast('Undone')
  }

  const edit = useCallback(
    (fn) =>
      setState((s) => {
        const draft = structuredClone(s.cv[s.lang])
        fn(draft)
        return { ...s, cv: { ...s.cv, [s.lang]: draft } }
      }),
    [],
  )

  const ctx = useMemo(
    () => ({
      cv: state.cv[state.lang],
      lang: state.lang,
      edit,
      avatar: state.avatar,
      showAvatar: state.showAvatar,
      setAvatar: (avatar) => patch({ avatar }),
    }),
    [state, edit],
  )

  function handleImport(result) {
    commit((s) => {
      for (const l of LANGS) if (result[l]) s.cv[l] = normalizeCv(result[l], l)
      const first = LANGS.find((l) => result[l])
      if (first && !result[s.lang]) s.lang = first
      return s
    }, 'CV imported. Use Undo if you want your previous version back.')
  }

  function exportJson() {
    const data = { ...state, cv: { vi: stripIds(state.cv.vi), en: stripIds(state.cv.en) } }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `cv-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function importJson(file) {
    try {
      const data = JSON.parse(await file.text())
      commit((s) => {
        if (data.cv) {
          for (const l of LANGS) if (data.cv[l]) s.cv[l] = normalizeCv(data.cv[l], l)
          for (const k of ['template', 'accent', 'showAvatar', 'avatar', 'lang']) if (k in data) s[k] = data[k]
        } else {
          s.cv[s.lang] = normalizeCv(data, s.lang) // a single-CV JSON
        }
        return s
      }, 'Backup restored')
    } catch {
      setToast('That file is not a valid CV backup.')
    }
  }

  const menu = (fn) => () => {
    setMenuOpen(false)
    fn()
  }

  return (
    <CvContext.Provider value={ctx}>
      <div className="toolbar no-print" style={{ '--accent': state.accent }}>
        <div className="seg">
          {LANGS.map((l) => (
            <button key={l} type="button" className={state.lang === l ? 'active' : ''} onClick={() => patch({ lang: l })}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>

        <label className="tool-field" title="CV template">
          <span>Template</span>
          <select value={state.template} onChange={(e) => patch({ template: e.target.value })}>
            {TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.name}: {t.hint}</option>
            ))}
          </select>
        </label>

        <div className="swatches" title="Accent colour">
          {ACCENTS.map((c) => (
            <button key={c} type="button" className={state.accent === c ? 'active' : ''} style={{ background: c }} onClick={() => patch({ accent: c })} aria-label={`Accent ${c}`} />
          ))}
          <input type="color" value={state.accent} onChange={(e) => patch({ accent: e.target.value })} title="Custom colour" />
        </div>

        <button type="button" className={`btn-ghost${state.showAvatar ? ' on' : ''}`} onClick={() => patch({ showAvatar: !state.showAvatar })}>
          📷 Photo
        </button>

        <span className="spacer" />

        <button type="button" className="btn-ghost" onClick={() => setDialog('import')}>📄 Import PDF</button>
        <button type="button" className="btn-ghost" disabled={!undoStack.length} onClick={undo} title="Undo last import / reset">↶ Undo</button>

        <div className="menu-wrap">
          <button type="button" className="btn-ghost" onClick={() => setMenuOpen((o) => !o)}>⋯</button>
          {menuOpen && (
            <div className="menu" onMouseLeave={() => setMenuOpen(false)}>
              <button type="button" onClick={menu(exportJson)}>⬇ Export backup (JSON)</button>
              <button type="button" onClick={menu(() => jsonInput.current.click())}>⬆ Restore backup (JSON)</button>
              <hr />
              <button type="button" onClick={menu(() => commit((s) => ((s.cv[s.lang] = blankCv(s.lang)), s), 'Started from the blank template'))}>
                ✚ Blank template ({state.lang.toUpperCase()})
              </button>
              <button type="button" onClick={menu(() => commit((s) => ((s.cv[s.lang] = myDefaultCv(s.lang)), s), 'Restored your original CV'))}>
                ↺ Reset to my original CV ({state.lang.toUpperCase()})
              </button>
              <button type="button" onClick={menu(() => commit((s) => {
                const other = s.lang === 'vi' ? 'en' : 'vi'
                s.cv[s.lang] = normalizeCv(stripIds(s.cv[other]), s.lang)
                return s
              }, 'Copied from the other language'))}>
                ⇄ Copy content from {state.lang === 'vi' ? 'EN' : 'VI'}
              </button>
              <hr />
              <button type="button" onClick={menu(() => setDialog('settings'))}>⚙ Settings</button>
            </div>
          )}
        </div>
        <input ref={jsonInput} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importJson(f) }} />

        <button type="button" className="toolbar-btn" onClick={() => window.print()}>🖨 Print / PDF</button>
      </div>

      <div className="page-wrap" style={{ '--accent': state.accent }}>
        <CvPage template={state.template} />
      </div>

      {dialog === 'import' && (
        <Suspense fallback={null}>
          <ImportDialog lang={state.lang} onClose={() => setDialog(null)} onImport={handleImport} onOpenSettings={() => setDialog('settings')} />
        </Suspense>
      )}
      {dialog === 'settings' && <SettingsDialog onClose={() => setDialog(null)} />}
      {toast && <div className="toast no-print">{toast}</div>}
    </CvContext.Provider>
  )
}
