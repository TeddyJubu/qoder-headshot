import { DEFAULT_SETTINGS, normalizeSettings, type Settings } from './prompt'

const KEY_STORAGE = 'aperture.apiKey'
const SETTINGS_STORAGE = 'aperture.settings'

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function loadApiKey(): string {
  return safeGet(KEY_STORAGE) ?? ''
}

export function saveApiKey(key: string) {
  try {
    if (key) localStorage.setItem(KEY_STORAGE, key)
    else localStorage.removeItem(KEY_STORAGE)
  } catch {
    /* storage blocked — the key still works for this session */
  }
}

export function loadSettings(): Settings {
  const raw = safeGet(SETTINGS_STORAGE)
  if (!raw) return DEFAULT_SETTINGS
  try {
    return normalizeSettings(JSON.parse(raw))
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE, JSON.stringify(settings))
  } catch {
    /* storage blocked — settings stay in memory */
  }
}