import { useState } from 'react'
import { getApiKey, setApiKey } from '../lib/storage'

export default function SettingsDialog({ onClose }) {
  const [key, setKey] = useState(getApiKey())
  return (
    <div className="modal-backdrop no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label="Settings">
        <h2>Settings</h2>
        <label className="field">
          <span>Anthropic API key (used only for “Import with Claude”)</span>
          <input type="password" value={key} placeholder="sk-ant-…" autoComplete="off" onChange={(e) => setKey(e.target.value.trim())} />
        </label>
        <p className="muted small">
          Stored only in this browser’s localStorage and sent only to api.anthropic.com. Get one from the Claude Console (console.anthropic.com → API keys).
          Because the key is stored in the browser, use this only on your own devices.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={() => { setApiKey(''); setKey('') }}>Remove key</button>
          <button type="button" className="toolbar-btn" onClick={() => { setApiKey(key); onClose() }}>Save</button>
        </div>
      </div>
    </div>
  )
}
