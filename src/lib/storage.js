const KEY = 'iacv:state:v1'
const API_KEY = 'iacv:anthropic-key'

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch {
    return false // quota exceeded (very large photo) — keep working in memory
  }
}

export const getApiKey = () => localStorage.getItem(API_KEY) || ''
export const setApiKey = (k) => (k ? localStorage.setItem(API_KEY, k) : localStorage.removeItem(API_KEY))
