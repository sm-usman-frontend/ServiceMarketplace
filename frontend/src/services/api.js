import axios from 'axios'
import { Capacitor } from '@capacitor/core'

/**
 * API base URL resolution (fix round 1.02).
 *
 * Priority:
 *   1. VITE_API_BASE_URL (build-time env) — always wins when valid.
 *   2. A previously saved localStorage "apiBaseUrl" override, but ONLY when
 *      it is a valid https URL, or (in dev builds only) an http URL pointing
 *      at a private/LAN host. Anything else — including the old
 *      http://127.0.0.1:8000 fallback that broke the Android app — is
 *      ignored and removed from storage.
 *   3. Fallback: web builds use the relative "/api/v1" (proxy-friendly:
 *      Vite dev proxy / hosting rewrite). Native (Capacitor) builds have no
 *      safe relative fallback, so a missing env is a clear configuration
 *      error instead of silently calling the phone itself.
 */

const isNative = Capacitor.isNativePlatform()

function isPrivateOrLocalHost(hostname) {
  const host = String(hostname || '').toLowerCase()
  if (host === 'localhost' || host.endsWith('.local')) return true
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)) return true
  const match = host.match(/^172\.(\d{1,3})\./)
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31)
}

/** Returns a normalized base URL (…/api/v1) or null when not acceptable. */
function validateBaseUrl(raw) {
  if (!raw || typeof raw !== 'string') return null
  const value = raw.trim()
  if (!value) return null
  let url
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol === 'https:') {
    // https is always acceptable (production API, staging, tunnels).
  } else if (url.protocol === 'http:' && isPrivateOrLocalHost(url.hostname)) {
    // Plain http sirf local/LAN address par (phone test: PC ka WiFi IP).
    // Public http kabhi nahi. Debug APK mein cleartext LAN allowed hai,
    // release mein Android/iOS cleartext block karte hain, wahan https lazmi hai.
  } else {
    return null
  }
  let path = url.pathname.replace(/\/+$/, '')
  if (!/\/api\/v1$/.test(path)) path = `${path}/api/v1`
  return `${url.origin}${path}`
}

function readStoredOverride() {
  // Web par saved server address kabhi istemal nahi hota: web hamesha
  // relative /api/v1 (Vite proxy / hosting) se backend ko jata hai.
  // Purana phone-test LAN address browser mein reh jaye to providers
  // load fail ho jate thay — web par usay saaf kar do. Native app mein
  // saved address zaroori hai, wahan barkarar rehta hai.
  if (!isNative) {
    try { localStorage.removeItem('apiBaseUrl') } catch { /* ignore */ }
    return null
  }
  let stored = null
  try {
    stored = localStorage.getItem('apiBaseUrl')
  } catch {
    return null
  }
  if (!stored) return null
  const valid = validateBaseUrl(stored)
  if (!valid) {
    // Stale/invalid override (e.g. the old 127.0.0.1 fallback): drop it so
    // it can never hijack requests again.
    try {
      localStorage.removeItem('apiBaseUrl')
    } catch {
      /* storage unavailable */
    }
    return null
  }
  return valid
}

const envBaseUrl = validateBaseUrl(import.meta.env.VITE_API_BASE_URL)
const overrideBaseUrl = envBaseUrl ? null : readStoredOverride()

export const apiBaseUrl = envBaseUrl || overrideBaseUrl || (isNative ? null : '/api/v1')

/**
 * Non-null when the app cannot possibly reach an API (native build without
 * VITE_API_BASE_URL). The UI shows this as a clear configuration message.
 */
export const apiConfigError = apiBaseUrl
  ? null
  : 'API server is not configured for this app build. Set VITE_API_BASE_URL to the live https API URL (for example https://api.yourdomain.com/api/v1) and rebuild.'

if (apiConfigError) {
  console.error(`[ServiceMarketplace] ${apiConfigError}`)
}

export const isNativeApp = isNative
export const currentServerAddress = apiBaseUrl ? apiBaseUrl.replace(/\/api\/v1$/, '') : ''
export function normalizeServerAddress(raw) {
  const valid = validateBaseUrl(raw)
  return valid ? valid.replace(/\/api\/v1$/, '') : null
}
export function saveServerAddress(raw) {
  const valid = validateBaseUrl(raw)
  if (!valid) return null
  try { localStorage.setItem('apiBaseUrl', valid.replace(/\/api\/v1$/, '')) } catch { /* ignore */ }
  return valid
}
export async function testServerConnection(raw) {
  const valid = validateBaseUrl(raw)
  if (!valid) return { ok: false, reason: 'invalid' }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(`${valid}/health`, { signal: controller.signal, headers: { Accept: 'application/json' } })
    return { ok: response.ok, reason: response.ok ? 'ok' : `http-${response.status}` }
  } catch {
    return { ok: false, reason: 'unreachable' }
  } finally { clearTimeout(timer) }
}

export const api = axios.create({
  // Placeholder host is never contacted: the request interceptor below
  // rejects first when apiBaseUrl is null.
  baseURL: apiBaseUrl || 'https://api-not-configured.invalid/api/v1',
  timeout: 15000,
  headers: { Accept: 'application/json' },
})

export function setAuthToken(token) {
  if (token) {
    try {
      localStorage.setItem('token', token)
    } catch {
      /* storage unavailable */
    }
    api.defaults.headers.common.Authorization = `Bearer ${token}`
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem('token')
  } catch {
    /* storage unavailable */
  }
  delete api.defaults.headers.common.Authorization
}

export function getAuthToken() {
  try {
    return localStorage.getItem('token')
  } catch {
    return null
  }
}

const existingToken = getAuthToken()
if (existingToken) api.defaults.headers.common.Authorization = `Bearer ${existingToken}`

api.interceptors.request.use((config) => {
  if (!apiBaseUrl) {
    const error = new Error(apiConfigError)
    error.code = 'API_NOT_CONFIGURED'
    return Promise.reject(error)
  }
  // Always read the freshest token so login/logout take effect immediately.
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Ek dafa khud retry: sirf GET aur sirf jab server tak pohanch hi nahi
    // hua (backend abhi start ho raha ho / lamha bhar ka connection drop).
    const config = error?.config
    if (config && !config.__retriedOnce && (config.method || 'get').toLowerCase() === 'get'
      && !error?.response && error?.code !== 'ERR_CANCELED' && !config.signal?.aborted) {
      config.__retriedOnce = true
      await new Promise((resolve) => { setTimeout(resolve, 900) })
      if (!config.signal?.aborted) return api.request(config)
    }
    // Expired/revoked token: clear it so the UI falls back to guest mode
    // instead of failing every request. Never force a redirect — guests
    // are allowed to browse.
    if (error?.response?.status === 401 && getAuthToken()) {
      clearAuthToken()
    }
    return Promise.reject(error)
  },
)
