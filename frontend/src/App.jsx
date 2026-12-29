import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, apiConfigError, clearAuthToken, currentServerAddress, getAuthToken, isNativeApp, normalizeServerAddress, saveServerAddress, setAuthToken, testServerConnection } from './services/api.js'
import { FALLBACK_CATEGORIES, LOGO_SRC, catalogEntry, categoryImage, localizedCategoryName } from './data/serviceCatalog.js'
import { PROVINCE_NAMES, areasForCity, citiesForProvince, findCity, findProvince, locationFromNominatim, nearestCity } from './data/pakistanLocations.js'
import { bestVoiceParse } from './utils/voiceSearch.js'
import ServiceBot from './components/ServiceBot.jsx'
import AdminPanel from './components/AdminPanel.jsx'
import './App.css'

const CURRENT_YEAR = new Date().getFullYear()

function LanguageSelector() {
  const { t, i18n } = useTranslation()
  const changeLanguage = useCallback((rawLanguage) => {
    const language = ['en', 'ur', 'roman'].includes(rawLanguage) ? rawLanguage : 'en'
    i18n.changeLanguage(language)
    try { localStorage.setItem('locale', language) } catch { /* storage band ho to bhi app chale */ }
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr'
  }, [i18n])
  useEffect(() => changeLanguage(i18n.language), [changeLanguage, i18n.language])
  return (
    <select className="form-select language-select" value={['en','ur','roman'].includes(i18n.language) ? i18n.language : 'en'} onChange={e => changeLanguage(e.target.value)} aria-label={t('language')}>
      <option value="en">English</option><option value="ur">اردو</option><option value="roman">Roman Urdu</option>
    </select>
  )
}


function PasswordInput({ id, label, value, onChange, autoComplete = 'current-password', minLength, required = true }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div className="password-field">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={minLength}
          className="form-control"
          required={required}
          value={value}
          onChange={onChange}
        />
        <button
          type="button"
          className="password-eye"
          aria-label={visible ? t('hidePassword') : t('showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          )}
        </button>
      </div>
    </div>
  )
}

function NotificationPopup() {
  const { t, i18n } = useTranslation()
  const [popup, setPopup] = useState(null)
  useEffect(() => {
    if (!getAuthToken()) return
    let cancelled = false
    api.get('/notifications/unread-popup')
      .then((r) => {
        if (cancelled || !r.data.data) return
        try {
          const shown = JSON.parse(sessionStorage.getItem('shownPopups') || '[]')
          if (shown.includes(r.data.data.id)) return
          sessionStorage.setItem('shownPopups', JSON.stringify([...shown, r.data.data.id]))
        } catch { /* session storage na ho to popup normal dikhe */ }
        setPopup(r.data.data)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  if (!popup) return null
  const language = ['en', 'ur', 'roman'].includes(i18n.language) ? i18n.language : 'en'
  const title = popup.data?.title?.[language] || popup.data?.title?.en || t('notifications')
  const message = popup.data?.message?.[language] || popup.data?.message?.en || ''
  const close = async () => {
    setPopup(null)
    try { await api.patch(`/notifications/${popup.id}/read`) } catch { /* list mein phir bhi rahega */ }
  }
  return (
    <div className="app-popup-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="app-popup">
        <div className="app-popup-icon" aria-hidden="true">{popup.type === 'provider_approved' ? '🎉' : '🔔'}</div>
        <h2>{title}</h2>
        <p>{message}</p>
        <button type="button" className="btn btn-primary w-100" onClick={close}>{t('popupOk')}</button>
      </div>
    </div>
  )
}

function Layout({ children }) {
  const { t } = useTranslation()
  const token = getAuthToken()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const logout = async () => {
    try { await api.post('/auth/logout') } catch { /* token cleared below regardless */ }
    clearAuthToken()
    window.location.href = '/'
  }
  useEffect(() => {
    if (!menuOpen) return undefined
    const close = (event) => { if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false) }
    const escape = (event) => { if (event.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape) }
  }, [menuOpen])
  const menuLinks = [
    ['/', t('find')],
    ['/contractor', t('contractor')],
    ['/office', t('office')],
    ['/dashboard', t('dashboard')],
    ['/notifications', t('notifications')],
    ['/provider/apply', t('provider')],
    ['/admin', t('adminPanel')],
  ]
  return (
    <div className="app-shell">
      <header className="topbar sticky-top">
        <div className="topbar-inner page-content py-0">
          <NavLink className="brand" to="/">
            <img className="brand-logo" src={LOGO_SRC} alt="" />
            <span>ServiceMarketplace</span>
          </NavLink>
          <div className="mobile-language"><LanguageSelector /></div>
          <nav className="desktop-nav" aria-label="Main navigation">
            <NavLink to="/">{t('find')}</NavLink>
            <NavLink to="/contractor">{t('contractor')}</NavLink>
            {token ? <><NavLink to="/dashboard">{t('dashboard')}</NavLink><NavLink to="/notifications">{t('notifications')}</NavLink><button onClick={logout}>{t('logout')}</button></> : null}
          </nav>
          <div className="dots-menu-wrap" ref={menuRef}>
            <button type="button" className="dots-menu-button" aria-label={t('moreMenu')} aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>⋮</button>
            {menuOpen && (
              <div className="dots-menu" role="menu" aria-label={t('moreMenu')}>
                {menuLinks.map(([to, label]) => <NavLink key={to} role="menuitem" to={to} onClick={() => setMenuOpen(false)}>{label}</NavLink>)}
                {!token && <><NavLink role="menuitem" to="/login?mode=register" onClick={() => setMenuOpen(false)}>{t('signUp')}</NavLink><NavLink role="menuitem" to="/login" onClick={() => setMenuOpen(false)}>{t('login')}</NavLink></>}
                {token && <button type="button" role="menuitem" onClick={logout}>{t('logout')}</button>}
              </div>
            )}
          </div>
        </div>
      </header>
      <ServerAddressSettings />
      <main className="page-content"><ErrorBoundary message={t('pageError')} retryLabel={t('retry')} homeLabel={t('backToHome')}>{children}</ErrorBoundary></main>
      <footer className="app-footer">
        <div className="footer-brand"><img className="footer-logo" src={LOGO_SRC} alt="" /><strong>ServiceMarketplace</strong><span>{t('footerNote')}</span></div>
        <nav className="footer-links" aria-label="Footer">
          <NavLink to="/">{t('find')}</NavLink>
          <NavLink to="/contractor">{t('contractor')}</NavLink>
          <NavLink to="/office">{t('office')}</NavLink>
          {token ? <NavLink to="/dashboard">{t('dashboard')}</NavLink> : <><NavLink to="/login?mode=register">{t('signUp')}</NavLink><NavLink to="/login">{t('login')}</NavLink></>}
        </nav>
        <small>© {CURRENT_YEAR} ServiceMarketplace</small>
      </footer>
      <NotificationPopup />
      <ServiceBot />
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/"><span className="nav-icon">⌂</span><span>{t('find')}</span></NavLink>
        <NavLink to="/contractor"><span className="nav-icon">◫</span><span>{t('contractor')}</span></NavLink>
        {token ? <NavLink to="/dashboard"><span className="nav-icon">◉</span><span>{t('dashboard')}</span></NavLink> : <NavLink to="/login?mode=register"><span className="nav-icon">✎</span><span>{t('signUp')}</span></NavLink>}
        <NavLink to="/notifications"><span className="nav-icon">♢</span><span>{t('notifications')}</span></NavLink>
      </nav>
    </div>
  )
}

class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { /* white screen ki jagah neeche wala message */ }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="form-card text-center" role="alert">
        <h1>⚠️</h1>
        <p>{this.props.message}</p>
        <div className="d-flex gap-2 justify-content-center flex-wrap">
          <button type="button" className="btn btn-primary" onClick={() => this.setState({ failed: false })}>{this.props.retryLabel}</button>
          <button type="button" className="btn btn-outline-primary" onClick={() => { window.location.href = '/' }}>{this.props.homeLabel}</button>
        </div>
      </div>
    )
  }
}

function ServerAddressSettings({ alwaysOpen = false }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(alwaysOpen || Boolean(apiConfigError))
  const [address, setAddress] = useState(currentServerAddress || '')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  if (!isNativeApp && !apiConfigError) return null
  const test = async () => {
    if (!normalizeServerAddress(address)) { setStatus('invalid'); return }
    setBusy(true); setStatus('testing')
    const result = await testServerConnection(address)
    setBusy(false)
    setStatus(result.ok ? 'ok' : 'fail')
  }
  const save = async () => {
    if (!normalizeServerAddress(address)) { setStatus('invalid'); return }
    setBusy(true); setStatus('testing')
    const result = await testServerConnection(address)
    setBusy(false)
    if (!result.ok) { setStatus('fail'); return }
    saveServerAddress(address)
    setStatus('saved')
    window.setTimeout(() => window.location.reload(), 600)
  }
  return (
    <div className="config-banner" role="alert">
      <button type="button" className="btn btn-link p-0 fw-bold text-decoration-none" onClick={() => setOpen(!open)} aria-expanded={open}>
        ⚙️ {t('serverAddressTitle')} {currentServerAddress ? `(${currentServerAddress})` : ''}
      </button>
      {open && (
        <>
          <div>{t('serverAddressText')}</div>
          <div className="small mt-1">{t('serverAddressHelp')}</div>
          <div className="d-flex gap-2 mt-2 flex-wrap">
            <input className="form-control" style={{ minWidth: 220, flex: 1 }} placeholder="http://192.168.1.10:8000" value={address} onChange={(e) => setAddress(e.target.value)} inputMode="url" aria-label={t('serverAddressTitle')} />
            <button type="button" className="btn btn-outline-primary" onClick={test} disabled={busy}>{t('serverTest')}</button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>{t('serverAddressSave')}</button>
          </div>
          {status === 'testing' && <div className="mt-2">⏳ {t('serverTesting')}</div>}
          {status === 'ok' && <div className="mt-2 text-success fw-bold">🟢 {t('serverConnected')}</div>}
          {status === 'saved' && <div className="mt-2 text-success fw-bold">🟢 {t('serverSaved')}</div>}
          {status === 'fail' && <div className="mt-2 text-danger fw-bold">🔴 {t('serverNotConnected')}</div>}
          {status === 'invalid' && <div className="mt-2 text-danger fw-bold">🔴 {t('serverAddressInvalid')}</div>}
        </>
      )}
    </div>
  )
}

function LocationInputs({ province, city, area, onChange, idPrefix = 'loc', cityRequired = false }) {
  const { t } = useTranslation()
  const cityOptions = citiesForProvince(province)
  const areaOptions = areasForCity(city, province)
  const handleProvince = (value) => {
    const entry = findProvince(value)
    const cityKnown = city ? findCity(city) : null
    const keepCity = !entry || !cityKnown || cityKnown.province === entry.province
    onChange({
      province: value,
      city: keepCity ? city : '',
      area: keepCity ? area : '',
    })
  }
  const handleCity = (value) => {
    const found = findCity(value, province)
    const keepArea = !found || !area || found.city.areas.some((item) => item.toLowerCase() === area.toLowerCase())
    onChange({
      province: found ? found.province : province,
      city: value,
      area: keepArea ? area : '',
    })
  }
  return (
    <>
      <div className="col-md-4">
        <label className="form-label" htmlFor={`${idPrefix}-province`}>{t('province')}</label>
        <input id={`${idPrefix}-province`} className="form-control" list={`${idPrefix}-province-list`} placeholder={t('selectProvince')} autoComplete="address-level1" value={province} onChange={(e) => handleProvince(e.target.value)} />
        <datalist id={`${idPrefix}-province-list`}>{PROVINCE_NAMES.map((name) => <option key={name} value={name} />)}</datalist>
      </div>
      <div className="col-md-4">
        <label className="form-label" htmlFor={`${idPrefix}-city`}>{t('city')}</label>
        <input id={`${idPrefix}-city`} className="form-control" list={`${idPrefix}-city-list`} placeholder={t('selectCity')} autoComplete="address-level2" required={cityRequired} value={city} onChange={(e) => handleCity(e.target.value)} />
        <datalist id={`${idPrefix}-city-list`}>{cityOptions.map((item) => <option key={item.name} value={item.name} />)}</datalist>
      </div>
      <div className="col-md-4">
        <label className="form-label" htmlFor={`${idPrefix}-area`}>{t('area')}</label>
        <input id={`${idPrefix}-area`} className="form-control" list={`${idPrefix}-area-list`} placeholder={t('typeArea')} autoComplete="address-level3" value={area} onChange={(e) => onChange({ province, city, area: e.target.value })} />
        <datalist id={`${idPrefix}-area-list`}>{areaOptions.map((name) => <option key={name} value={name} />)}</datalist>
      </div>
    </>
  )
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <line x1="12" y1="19" x2="12" y2="22" />
    </svg>
  )
}

function ProviderCard({ provider }) {
  const { t } = useTranslation()
  const place = [provider.area, provider.city, provider.province].filter(Boolean).join(', ')
  return (
    <article className="provider-card">
      <div className="provider-card-bg" style={{ backgroundImage: `url(${categoryImage(provider.category_slug || provider.category, provider.category_image_url)})` }} aria-hidden="true" />
      <div className="provider-card-head">
        <img className="provider-thumb" src={provider.profile_photo_url ? categoryImage(null, provider.profile_photo_url) : categoryImage(provider.category_slug || provider.category, provider.category_image_url)} alt="" loading="lazy" />
        <div>
          <h3><NavLink to={`/providers/${provider.id}`}>{provider.business_name || provider.name}</NavLink></h3>
          <p className="provider-meta">{provider.category}{place ? ` · ${place}` : ''}</p>
        </div>
        <span className="status-chip verified-chip">✓ {provider.is_verified ? t('verifiedProvider') : t('registeredProvider')}</span>
      </div>
      {provider.description && <p className="provider-desc">{provider.description}</p>}
      {(provider.skills_list || provider.skills) && (
        <div className="skill-chips">
          {String(provider.skills_list || provider.skills).split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 6).map((skill) => (
            <span key={skill} className="skill-chip">{skill}</span>
          ))}
        </div>
      )}
      <div className="provider-facts">
        {provider.distance_km != null && <span className="fact fact-distance">📍 {provider.distance_km} {t('kmAway')}</span>}
        {provider.experience_years != null && provider.experience_years !== '' && <span className="fact">{provider.experience_years} {t('yearsExperience')}</span>}
        {provider.indicative_rate != null && provider.indicative_rate !== '' && <span className="fact">{t('indicativeRate')}: Rs. {provider.indicative_rate}</span>}
        {Number(provider.reviews_count) > 0 ? <span className="fact fact-rating">★ {provider.rating_average} ({provider.reviews_count} {t('reviews')})</span> : <span className="fact">{t('noRatingYet')}</span>}
      </div>
      <NavLink className="btn btn-outline-primary btn-sm provider-view" to={`/providers/${provider.id}`}>{t('viewProfile')}</NavLink>
    </article>
  )
}

function SearchPage() {
  const { t, i18n } = useTranslation()
  const [apiCategories, setApiCategories] = useState([])
  const [providers, setProviders] = useState([])
  const [total, setTotal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [searchError, setSearchError] = useState('')
  const [notice, setNotice] = useState('')
  const [widened, setWidened] = useState(false)
  const [serviceText, setServiceText] = useState('')
  const [category, setCategory] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [serviceDirty, setServiceDirty] = useState(false)
  const [province, setProvince] = useState('')
  const [city, setCity] = useState('')
  const [area, setArea] = useState('')
  const [coords, setCoords] = useState(null)
  const [locating, setLocating] = useState(false)
  const [listening, setListening] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [showAllCategories, setShowAllCategories] = useState(false)
  const [verifiedProviders, setVerifiedProviders] = useState([])
  const [verifiedLoading, setVerifiedLoading] = useState(true)
  const [verifiedError, setVerifiedError] = useState(false)
  const widenRef = useRef(false)
  const resultsRef = useRef(null)
  const isGuest = !getAuthToken()

  const categories = useMemo(() => {
    const source = apiCategories.length > 0 ? apiCategories : FALLBACK_CATEGORIES
    return source.map((item) => ({
      id: item.id ?? item.slug,
      slug: item.slug,
      name: localizedCategoryName(item, i18n.language),
      image: categoryImage(item.slug, item.image_url),
    }))
  }, [apiCategories, i18n.language])

  useEffect(() => {
    let cancelled = false
    api.get('/categories', { params: { locale: i18n.language } })
      .then((r) => { if (!cancelled) setApiCategories(Array.isArray(r.data.data) ? r.data.data : []) })
      .catch(() => { if (!cancelled) setApiCategories([]) })
    return () => { cancelled = true }
  }, [i18n.language])

  useEffect(() => {
    let cancelled = false
    api.get('/providers', { params: { verified: 1, per_page: 8 } })
      .then((r) => { if (!cancelled) { setVerifiedProviders(Array.isArray(r.data.data) ? r.data.data : []); setVerifiedError(false) } })
      .catch(() => { if (!cancelled) { setVerifiedProviders([]); setVerifiedError(true) } })
      .finally(() => { if (!cancelled) setVerifiedLoading(false) })
    return () => { cancelled = true }
  }, [reloadNonce])

  const selectCategory = useCallback((slug, name) => {
    widenRef.current = true
    setCategory(slug)
    setServiceText(slug ? name : '')
    setServiceDirty(false)
    setDropdownOpen(false)
  }, [])

  // Live search: runs as the user types/selects — no Search/Clear buttons.
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      const baseParams = {
        category: category || undefined,
        search: !category && serviceText.trim() ? serviceText.trim() : undefined,
        lat: coords?.lat,
        lng: coords?.lng,
      }
      const attempts = [
        { province, city, area },
        ...(widenRef.current && area ? [{ province, city, area: '' }] : []),
        ...(widenRef.current && city ? [{ province, city: '', area: '' }] : []),
        ...(widenRef.current && province ? [{ province: '', city: '', area: '' }] : []),
      ]
      try {
        let rows = []
        let totalCount = null
        let usedWidening = false
        for (let index = 0; index < attempts.length; index += 1) {
          const attempt = attempts[index]
          const response = await api.get('/providers', {
            signal: controller.signal,
            params: {
              ...baseParams,
              province: attempt.province || undefined,
              city: attempt.city || undefined,
              area: attempt.area || undefined,
            },
          })
          rows = Array.isArray(response.data.data) ? response.data.data : []
          totalCount = response.data.total ?? rows.length
          usedWidening = index > 0
          if (rows.length > 0) break
        }
        const rank = (provider) => {
          if (coords && provider.distance_km != null) return provider.distance_km
          if (area && provider.area?.toLowerCase() === area.toLowerCase()) return 0
          if (city && provider.city?.toLowerCase() === city.toLowerCase()) return 1
          if (province && provider.province?.toLowerCase() === province.toLowerCase()) return 2
          return 3
        }
        rows = [...rows].sort((a, b) => rank(a) - rank(b))
        setProviders(rows)
        setTotal(totalCount)
        setWidened(usedWidening && rows.length > 0)
        setSearchError('')
      } catch (error) {
        if (error?.code === 'ERR_CANCELED' || controller.signal.aborted) return
        setProviders([])
        setTotal(null)
        setWidened(false)
        setSearchError(error?.code === 'API_NOT_CONFIGURED' ? error.message : (!error?.response ? t('providersBackendError') : t('searchError')))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 350)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [serviceText, category, province, city, area, coords, reloadNonce, t])

  const filteredCategories = useMemo(() => {
    if (!serviceDirty || !serviceText.trim()) return categories
    const needle = serviceText.trim().toLowerCase()
    return categories.filter((item) => {
      const entry = catalogEntry(item.slug)
      return (
        item.name.toLowerCase().includes(needle) ||
        item.slug.replace(/-/g, ' ').includes(needle) ||
        (entry?.aliases || []).some((alias) => alias.toLowerCase().includes(needle))
      )
    })
  }, [categories, serviceDirty, serviceText])

  const handleServiceChange = (value) => {
    widenRef.current = false
    setServiceText(value)
    setServiceDirty(true)
    setDropdownOpen(true)
    const selected = categories.find((item) => item.slug === category)
    if (!selected || selected.name !== value) setCategory('')
  }

  const handleLocationChange = ({ province: nextProvince, city: nextCity, area: nextArea }) => {
    widenRef.current = false
    setProvince(nextProvince)
    setCity(nextCity)
    setArea(nextArea)
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setNotice(t('locationUnavailable'))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        setCoords({ lat, lng })
        widenRef.current = true
        let filled = null
        try {
          // Free reverse geocoding (OpenStreetMap Nominatim).
          const controller = new AbortController()
          const timeout = window.setTimeout(() => controller.abort(), 6000)
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14&accept-language=en`,
            { signal: controller.signal, headers: { Accept: 'application/json' } },
          )
          window.clearTimeout(timeout)
          if (response.ok) {
            const data = await response.json()
            filled = locationFromNominatim(data.address)
          }
        } catch {
          filled = null
        }
        if (filled && (filled.city || filled.province)) {
          setProvince(filled.province || '')
          setCity(filled.city || '')
          setArea(filled.area || '')
          setNotice(t('locationFilled'))
        } else {
          const nearest = nearestCity(lat, lng)
          if (nearest) {
            setProvince(nearest.province)
            setCity(nearest.city)
            setArea('')
          }
          setNotice(t('locationNearestCity'))
        }
        setLocating(false)
      },
      (error) => {
        setLocating(false)
        setNotice(error?.code === 1 ? t('locationDenied') : t('locationUnavailable'))
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    )
  }

  const startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setNotice(t('voiceUnsupported'))
      return
    }
    const recognition = new Recognition()
    recognition.lang = i18n.language === 'en' ? 'en-PK' : 'ur-PK'
    recognition.interimResults = false
    recognition.maxAlternatives = 3
    recognition.onstart = () => { setListening(true); setNotice(t('voiceListening')) }
    recognition.onend = () => setListening(false)
    recognition.onerror = (event) => {
      setListening(false)
      setNotice(event?.error === 'not-allowed' || event?.error === 'service-not-allowed'
        ? t('voiceUnsupported')
        : t('voiceNoSpeech'))
    }
    recognition.onresult = (event) => {
      const alternatives = Array.from(event.results[0] || []).map((item) => item.transcript)
      const parsed = bestVoiceParse(alternatives, apiCategories)
      if (!parsed || !parsed.transcript) {
        setNotice(t('voiceNoSpeech'))
        return
      }
      widenRef.current = true
      if (parsed.categorySlug) {
        const match = categories.find((item) => item.slug === parsed.categorySlug)
        setCategory(parsed.categorySlug)
        setServiceText(match ? match.name : parsed.categoryName)
      } else if (parsed.leftoverText) {
        setCategory('')
        setServiceText(parsed.leftoverText)
      } else {
        setCategory('')
        setServiceText(parsed.transcript)
      }
      setServiceDirty(false)
      if (parsed.province) setProvince(parsed.province)
      if (parsed.city) setCity(parsed.city)
      if (parsed.area) setArea(parsed.area)
      setNotice(parsed.score > 0
        ? `${t('voiceHeard')}: “${parsed.transcript}”`
        : `${t('voiceHeard')}: “${parsed.transcript}” — ${t('voiceNotUnderstood')}`)
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    try {
      recognition.start()
    } catch {
      setListening(false)
      setNotice(t('voiceUnsupported'))
    }
  }

  const scrollToResults = () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <Layout>
      <section className="hero">
        <span className="status-chip status-chip-light mb-3">{t('trustedChip')}</span>
        <h1>{t('findProvider')}</h1>
        <p>{t('heroSubtitle')}</p>
        <div className="search-panel">
          <div className="row g-2">
            <div className="col-12">
              <label className="form-label" htmlFor="serviceSearch">{t('searchService')}</label>
              <div className="service-combobox">
                <input
                  id="serviceSearch"
                  className="form-control service-input"
                  role="combobox"
                  aria-expanded={dropdownOpen}
                  aria-controls="serviceListbox"
                  aria-autocomplete="list"
                  autoComplete="off"
                  placeholder={t('searchServicePlaceholder')}
                  value={serviceText}
                  onChange={(e) => handleServiceChange(e.target.value)}
                  onFocus={() => setDropdownOpen(true)}
                  onClick={() => setDropdownOpen(true)}
                  onBlur={() => window.setTimeout(() => setDropdownOpen(false), 150)}
                  onKeyDown={(e) => { if (e.key === 'Escape') setDropdownOpen(false) }}
                />
                <button
                  type="button"
                  className={`mic-button${listening ? ' mic-listening' : ''}`}
                  onClick={startVoice}
                  aria-label={t('voiceSearch')}
                  title={t('voiceSearch')}
                >
                  <MicIcon />
                </button>
                {dropdownOpen && (
                  <ul className="service-dropdown" id="serviceListbox" role="listbox" aria-label={t('searchService')}>
                    <li>
                      <button
                        type="button"
                        role="option"
                        aria-selected={category === '' && serviceText === ''}
                        className={`service-option${category === '' && serviceText === '' ? ' service-option-active' : ''}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => selectCategory('', '')}
                      >
                        <img src={LOGO_SRC} alt="" />
                        <span><strong>{t('allServices')}</strong><small>{t('allServicesHint')}</small></span>
                      </button>
                    </li>
                    {filteredCategories.map((item) => (
                      <li key={item.slug}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={category === item.slug}
                          className={`service-option${category === item.slug ? ' service-option-active' : ''}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => selectCategory(item.slug, item.name)}
                        >
                          <img src={item.image} alt="" loading="lazy" />
                          <span><strong>{item.name}</strong></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <LocationInputs province={province} city={city} area={area} onChange={handleLocationChange} idPrefix="search" />
            <div className="col-12 d-flex flex-wrap align-items-center gap-2">
              <button type="button" className="btn btn-location" onClick={useMyLocation} disabled={locating}>
                📍 {locating ? t('locating') : t('useLocation')}
              </button>
              {isGuest && <span className="guest-note">{t('guestBrowseNote')}</span>}
            </div>
            <div className="col-12 hero-auth">
              {isGuest ? (<>
                <NavLink className="hero-auth-btn hero-auth-signup" to="/login?mode=register">✎ {t('signUp')}</NavLink>
                <NavLink className="hero-auth-btn hero-auth-login" to="/login">➜ {t('login')}</NavLink>
              </>) : (
                <NavLink className="hero-auth-btn hero-auth-login" to="/dashboard">◉ {t('dashboard')}</NavLink>
              )}
            </div>
            {notice && <div className="col-12"><div className="search-notice" role="status">{notice}</div></div>}
          </div>
        </div>
        <p className="osm-attribution">Location names © OpenStreetMap contributors</p>
      </section>

      <section aria-label={t('popularServices')}>
        <h2 className="section-title">{t('popularServices')}</h2>
        <div className="category-grid">
          <button
            type="button"
            className={`category-card${category === '' ? ' category-card-active' : ''}`}
            onClick={() => { selectCategory('', ''); scrollToResults() }}
          >
            <img src={LOGO_SRC} alt="" loading="lazy" />
            <span>{t('allServices')}</span>
          </button>
          {(showAllCategories ? categories : categories.slice(0, 11)).map((item) => (
            <button
              type="button"
              key={item.slug}
              className={`category-card${category === item.slug ? ' category-card-active' : ''}`}
              onClick={() => { selectCategory(item.slug, item.name); scrollToResults() }}
            >
              <img src={item.image} alt="" loading="lazy" />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        {categories.length > 11 && (
          <div className="text-center mt-3">
            <button type="button" className="btn btn-outline-primary" onClick={() => setShowAllCategories((value) => !value)}>
              {showAllCategories ? t('showLessServices') : `${t('showAllServices')} (${categories.length})`}
            </button>
          </div>
        )}
      </section>

      <section className="verified-section" aria-label={t('verifiedProviders')}>
        <div className="results-head">
          <h2 className="section-title mb-0">✓ {t('verifiedProviders')}</h2>
          <span className="status-chip">{t('verifiedProvidersHint')}</span>
        </div>
        {verifiedLoading ? (
          <div className="provider-card text-center"><p className="mb-0">{t('searching')}</p></div>
        ) : verifiedError ? (
          <div className="provider-card provider-error-card text-center"><p>⚠️ {t('providersBackendError')}</p><button type="button" className="btn btn-primary" onClick={() => setReloadNonce((value) => value + 1)}>{t('retry')}</button></div>
        ) : verifiedProviders.length === 0 ? (
          <div className="provider-card text-center"><p className="mb-0">{t('noVerifiedProviders')}</p></div>
        ) : (
          <div className="provider-grid">
            {verifiedProviders.map((provider) => <ProviderCard key={`verified-${provider.id}`} provider={provider} />)}
          </div>
        )}
      </section>

      <section ref={resultsRef} className="results-section" aria-live="polite">
        <div className="results-head">
          <h2 className="section-title mb-0">{t('resultsTitle')}{total != null ? ` (${total})` : ''}</h2>
          <span className="status-chip">{t('registeredProvidersHint')}</span>
          {coords && <span className="status-chip">{t('resultsNearYou')}</span>}
        </div>
        {widened && <div className="search-notice mb-3" role="status">{t('noProvidersWidened')}</div>}
        {loading ? (
          <div className="provider-card text-center"><p className="mb-0">{t('searching')}</p></div>
        ) : searchError ? (
          <div className="provider-card provider-error-card text-center">
            <p>⚠️ {searchError}</p>
            <button type="button" className="btn btn-primary" onClick={() => setReloadNonce((value) => value + 1)}>{t('retry')}</button>
          </div>
        ) : providers.length === 0 ? (
          <div className="provider-card text-center"><p className="mb-0">{t('noProviders')}</p></div>
        ) : (
          <div className="provider-grid">
            {providers.map((provider) => <ProviderCard key={provider.id} provider={provider} />)}
          </div>
        )}
      </section>
    </Layout>
  )
}

function AuthPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedMode = searchParams.get('mode') === 'register' ? 'register' : 'login'
  const [mode, setMode] = useState(requestedMode)
  const [lastRequestedMode, setLastRequestedMode] = useState(requestedMode)
  if (requestedMode !== lastRequestedMode) { setLastRequestedMode(requestedMode); setMode(requestedMode) }
  const [login, setLogin] = useState({ mobile: '', password: '' })
  const [form, setForm] = useState({
    name: '', mobile: '', email: '', password: '', password_confirmation: '',
    role: searchParams.get('role') === 'provider' ? 'provider' : 'customer',
    province: '', city: '', area: '', consent: false,
    category_slug: '', business_name: '', description: '', experience_years: '',
  })
  const [skills, setSkills] = useState([])
  const [skillInput, setSkillInput] = useState('')
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES)
  const [message, setMessage] = useState('')
  const [popup, setPopup] = useState(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    api.get('/categories', { params: { locale: i18n.language } })
      .then((r) => { if (Array.isArray(r.data.data) && r.data.data.length) setCategories(r.data.data) })
      .catch(() => {})
  }, [i18n.language])

  const addSkill = () => {
    const skill = skillInput.trim()
    if (!skill) return
    setSkills((current) => (current.some((item) => item.toLowerCase() === skill.toLowerCase()) ? current : [...current, skill].slice(0, 30)))
    setSkillInput('')
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) { setMessage(t('locationUnavailable')); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(async (position) => {
      const lat = position.coords.latitude
      const lng = position.coords.longitude
      let filled = null
      try {
        const controller = new AbortController()
        const timeout = window.setTimeout(() => controller.abort(), 6000)
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=14&accept-language=en`,
          { signal: controller.signal, headers: { Accept: 'application/json' } },
        )
        window.clearTimeout(timeout)
        if (response.ok) filled = locationFromNominatim((await response.json()).address)
      } catch { filled = null }
      if (filled && (filled.city || filled.province)) {
        setForm((current) => ({ ...current, province: filled.province || '', city: filled.city || '', area: filled.area || '' }))
        setMessage(t('locationFilled'))
      } else {
        const nearest = nearestCity(lat, lng)
        if (nearest) setForm((current) => ({ ...current, province: nearest.province, city: nearest.city, area: '' }))
        setMessage(t('locationNearestCity'))
      }
      setLocating(false)
    }, (error) => {
      setLocating(false)
      setMessage(error?.code === 1 ? t('locationDenied') : t('locationUnavailable'))
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 })
  }

  const loginSubmit = async (event) => {
    event.preventDefault()
    try {
      const response = await api.post('/auth/login', { mobile: login.mobile.trim(), password: login.password })
      setAuthToken(response.data.token)
      const roles = response.data.roles || []
      navigate(roles.includes('super_admin') || roles.includes('staff') ? '/admin' : '/')
    } catch (error) {
      const responseErrors = error.response?.data?.errors
      const firstError = responseErrors ? Object.values(responseErrors).flat()[0] : null
      setMessage(firstError || error.response?.data?.message || t('serverNotConnected'))
    }
  }

  const register = async (event) => {
    event.preventDefault()
    const pendingSkill = skillInput.trim()
    const allSkills = pendingSkill && !skills.some((item) => item.toLowerCase() === pendingSkill.toLowerCase())
      ? [...skills, pendingSkill] : skills
    try {
      const response = await api.post('/auth/register', {
        ...form,
        email: form.email.trim() || undefined,
        experience_years: form.experience_years === '' ? undefined : Number(form.experience_years),
        skills: form.role === 'provider' ? allSkills : undefined,
        locale: i18n.language,
      })
      setAuthToken(response.data.token)
      setPopup(form.role === 'provider' ? 'provider' : 'customer')
    } catch (error) {
      const responseErrors = error.response?.data?.errors
      const firstError = responseErrors ? Object.values(responseErrors).flat()[0] : null
      setMessage(firstError || error.response?.data?.message || t('serverUnreachable'))
    }
  }

  return (
    <Layout>
      {popup && (
        <div className="app-popup-backdrop" role="dialog" aria-modal="true">
          <div className="app-popup">
            <div className="app-popup-icon" aria-hidden="true">{popup === 'provider' ? '📨' : '🎉'}</div>
            <h2>{popup === 'provider' ? t('applicationSentTitle') : t('welcomeTitle')}</h2>
            <p>{popup === 'provider' ? t('applicationSentMessage') : t('welcomeMessage')}</p>
            <button type="button" className="btn btn-primary w-100" onClick={() => navigate('/')}>{t('popupOk')}</button>
          </div>
        </div>
      )}
      <ServerAddressSettings alwaysOpen={Boolean(apiConfigError)} />
      <div className="form-card">
        <h1>{mode === 'login' ? t('login') : t('register')}</h1>
        {message && <div className="alert alert-info">{message}</div>}
        {mode === 'login' ? (
          <form onSubmit={loginSubmit} className="row g-3">
            <div className="col-md-6"><label className="form-label" htmlFor="loginMobile">{t('loginIdentifier')}</label><input id="loginMobile" type="text" inputMode="tel" autoComplete="username" className="form-control" required value={login.mobile} onChange={(e) => setLogin({ ...login, mobile: e.target.value })} /></div>
            <div className="col-md-6"><PasswordInput id="loginPassword" label={t('password')} autoComplete="current-password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></div>
            <div className="col-12 d-flex flex-wrap align-items-center gap-3">
              <button className="btn btn-primary" type="submit">{t('login')}</button>
              <NavLink to="/password/reset">{t('forgotPassword')}</NavLink>
            </div>
            <div className="col-12 auth-switch">
              <span>{t('noAccount')}</span>{' '}
              <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => setMode('register')}>{t('registerNow')}</button>
              {' · '}
              <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => { setForm((current) => ({ ...current, role: 'provider' })); setMode('register') }}>{t('providerRegister')}</button>
            </div>
          </form>
        ) : (
          <form onSubmit={register} className="row g-3">
            <div className="col-md-6"><label className="form-label" htmlFor="registerName">{t('name')}</label><input id="registerName" autoComplete="name" className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label" htmlFor="registerMobile">{t('mobile')}</label><input id="registerMobile" type="tel" inputMode="tel" autoComplete="tel" className="form-control" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label" htmlFor="registerEmail">{t('emailOptional')}</label><input id="registerEmail" type="email" autoComplete="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-md-6"><PasswordInput id="registerPassword" label={t('password')} minLength="8" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div className="col-md-6"><PasswordInput id="registerConfirmation" label={t('confirmPassword')} minLength="8" autoComplete="new-password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label" htmlFor="registerRole">{t('role')}</label><select id="registerRole" className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="customer">{t('customer')}</option><option value="provider">{t('providerRegister')}</option></select></div>
            {form.role === 'provider' && (<>
              <div className="col-md-6">
                <label className="form-label" htmlFor="registerCategory">{t('mainService')}</label>
                <select id="registerCategory" className="form-select" required value={form.category_slug} onChange={(e) => setForm({ ...form, category_slug: e.target.value })}>
                  <option value="">--</option>
                  {categories.map((category) => (
                    <option key={category.slug} value={category.slug}>{localizedCategoryName(category, i18n.language)}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-6"><label className="form-label" htmlFor="registerBusiness">{t('businessNameOptional')}</label><input id="registerBusiness" className="form-control" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} /></div>
              <div className="col-12">
                <label className="form-label" htmlFor="registerSkill">{t('yourSkills')}</label>
                <div className="skill-input-row">
                  <input
                    id="registerSkill"
                    className="form-control"
                    placeholder={t('skillsHint')}
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
                  />
                  <button type="button" className="btn btn-outline-primary" onClick={addSkill}>{t('addSkill')}</button>
                </div>
                {skills.length > 0 && (
                  <div className="skill-chips mt-2">
                    {skills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                        <button type="button" aria-label={`Remove ${skill}`} onClick={() => setSkills(skills.filter((item) => item !== skill))}>×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="col-md-6"><label className="form-label" htmlFor="registerExperience">{t('experienceOptional')}</label><input id="registerExperience" type="number" min="0" max="70" className="form-control" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
              <div className="col-12"><label className="form-label" htmlFor="registerDescription">{t('aboutYourWork')}</label><textarea id="registerDescription" className="form-control" rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            </>)}
            <LocationInputs cityRequired idPrefix="register" province={form.province} city={form.city} area={form.area} onChange={({ province, city, area }) => setForm({ ...form, province, city, area })} />
            <div className="col-12">
              <button type="button" className="btn btn-location" onClick={useMyLocation} disabled={locating}>
                📍 {locating ? t('locating') : t('useLocation')}
              </button>
            </div>
            <div className="col-12 form-check ms-2"><input id="registrationConsent" type="checkbox" className="form-check-input" required checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} /><label className="form-check-label" htmlFor="registrationConsent">{t('consent')}</label></div>
            <div className="col-12"><button className="btn btn-primary" type="submit">{t('register')}</button></div>
            <div className="col-12 auth-switch">
              <span>{t('haveAccount')}</span>{' '}
              <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => setMode('login')}>{t('login')}</button>
            </div>
          </form>
        )}
      </div>
    </Layout>
  )
}

function ContractorPage() {
  const { t }=useTranslation()
  const [form,setForm]=useState({name:'',phone:'',email:'',project_type:'',location:'',description:'',budget_range:'',size:'',timeline:'',consent:false})
  const [message,setMessage]=useState('')
  const submit=async e=>{e.preventDefault();try{await api.post('/contractor-inquiries',form);setMessage(t('inquirySubmitted'))}catch(error){setMessage(error.response?.data?.message||t('error'))}}
  return <Layout><div className="form-card"><h1>{t('contractor')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={submit} className="row g-3"><div className="col-md-6"><label className="form-label">{t('name')}</label><input className="form-control" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('phone')}</label><input className="form-control" required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('projectType')}</label><input className="form-control" required value={form.project_type} onChange={e=>setForm({...form,project_type:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('location')}</label><input className="form-control" required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></div><div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" required value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div><div className="col-12 form-check ms-2"><input id="consent" type="checkbox" className="form-check-input" required checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})}/><label className="form-check-label" htmlFor="consent">{t('consent')}</label></div><div className="col-12"><button className="btn btn-primary">{t('submit')}</button></div></form></div></Layout>
}

function OfficePage() { const { t }=useTranslation(); return <Layout><h1>{t('office')}</h1><div className="office-box"><p>{t('officeSoon')}</p></div></Layout> }
function ProviderDetailPage() {
  const { t }=useTranslation()
  const { id }=useParams()
  const [provider,setProvider]=useState(null)
  const [error,setError]=useState('')
  const [requestForm,setRequestForm]=useState({title:'',description:'',location:'',preferred_at:'',contact_preference:'chat',consent:false})
  const [message,setMessage]=useState('')
  const [eligibleRequest,setEligibleRequest]=useState(null)
  const [reviewForm,setReviewForm]=useState({rating:5,comment:''})
  const [reviewDone,setReviewDone]=useState(false)
  const [reviews,setReviews]=useState([])
  const [loading,setLoading]=useState(true)
  const isGuest=!getAuthToken()
  useEffect(()=>{api.get(`/providers/${id}`).then(r=>setProvider(r.data.data)).catch(e=>setError(e.response?.data?.message||t('providerNotFound'))).finally(()=>setLoading(false))},[id,t])
  useEffect(()=>{api.get(`/providers/${id}/reviews`).then(r=>setReviews(Array.isArray(r.data.data)?r.data.data:[])).catch(()=>setReviews([]))},[id])
  useEffect(()=>{
    if(isGuest||!provider) return
    api.get('/service-requests').then(r=>{
      const completed=(r.data.data||[]).find(item=>item.provider_id===provider.user_id&&item.status==='completed')
      setEligibleRequest(completed||null)
    }).catch(()=>setEligibleRequest(null))
  },[isGuest,provider])
  const submitRequest=async event=>{
    event.preventDefault()
    try{
      await api.post('/service-requests',{...requestForm,provider_id:provider.user_id})
      setMessage(t('requestSubmitted'))
    }catch(e){setMessage(e.response?.data?.message||t('loginRequired'))}
  }
  const submitReview=async event=>{
    event.preventDefault()
    if(!eligibleRequest) return
    try{
      await api.post('/reviews',{service_request_id:eligibleRequest.id,rating:Number(reviewForm.rating),comment:reviewForm.comment})
      setReviewDone(true)
      setMessage(t('reviewSubmitted'))
    }catch(e){setMessage(e.response?.data?.message||t('error'))}
  }
  const place=provider?[provider.area,provider.city,provider.province].filter(Boolean).join(', '):''
  return <Layout>{error&&<div className="alert alert-danger">{error}</div>}{loading&&<div className="form-card text-center" role="status"><div className="spinner-border text-primary" aria-hidden="true" /><p>{t('loading')}</p></div>}<div className="form-card">{provider&&<>
    <div className="provider-detail-head" style={{ backgroundImage: `linear-gradient(rgba(8,32,48,.55),rgba(8,32,48,.55)), url(${categoryImage(provider.category_slug || provider.category, provider.category_image_url)})` }}>
      <img className="provider-detail-img" src={provider.profile_photo_url ? categoryImage(null, provider.profile_photo_url) : categoryImage(provider.category_slug || provider.category, provider.category_image_url)} alt="" />
      <div>
        <h1>{provider.business_name||provider.name}</h1>
        <p className="provider-meta">{provider.category}{place?` · ${place}`:''}</p>
        <span className="status-chip">{provider.is_verified?t('verifiedProvider'):t('registeredProvider')}</span>
      </div>
    </div>
    <p className="mt-3">{provider.description}</p>
    {(provider.skills_list||provider.skills)&&<><h2>{t('yourSkills')}</h2><div className="skill-chips">{String(provider.skills_list||provider.skills).split(',').map(skill=>skill.trim()).filter(Boolean).map(skill=><span key={skill} className="skill-chip">{skill}</span>)}</div></>}
    <div className="provider-facts">
      {provider.experience_years!=null&&provider.experience_years!==''&&<span className="fact">{provider.experience_years} {t('yearsExperience')}</span>}
      {provider.indicative_rate&&<span className="fact">{t('indicativeRate')}: Rs. {provider.indicative_rate}</span>}
      {provider.rating_average!=null&&<span className="fact">★ {provider.rating_average} ({provider.reviews_count||0})</span>}
      {provider.availability_status&&<span className="fact">{provider.availability_status}</span>}
    </div>
    {message&&<div className="alert alert-info mt-3">{message}</div>}
    {isGuest ? (
      <div className="guest-prompt">
        <h2>{t('sendRequest')}</h2>
        <p>{t('loginToContinue')}</p>
        <NavLink className="btn btn-primary" to="/login">{t('loginNow')}</NavLink>
      </div>
    ) : (<>
      <hr/><h2>{t('sendRequest')}</h2>
      <form onSubmit={submitRequest} className="row g-3"><div className="col-md-6"><label className="form-label">{t('requestTitle')}</label><input className="form-control" required value={requestForm.title} onChange={e=>setRequestForm({...requestForm,title:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('preferredDate')}</label><input type="datetime-local" className="form-control" value={requestForm.preferred_at} onChange={e=>setRequestForm({...requestForm,preferred_at:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('location')}</label><input className="form-control" required value={requestForm.location} onChange={e=>setRequestForm({...requestForm,location:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('contactPreference')}</label><select className="form-select" value={requestForm.contact_preference} onChange={e=>setRequestForm({...requestForm,contact_preference:e.target.value})}><option value="chat">Chat</option><option value="phone">Phone</option><option value="email">Email</option></select></div><div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" required value={requestForm.description} onChange={e=>setRequestForm({...requestForm,description:e.target.value})}/></div><div className="col-12 form-check ms-2"><input id="requestConsent" type="checkbox" className="form-check-input" required checked={requestForm.consent} onChange={e=>setRequestForm({...requestForm,consent:e.target.checked})}/><label className="form-check-label" htmlFor="requestConsent">{t('consent')}</label></div><div className="col-12"><button className="btn btn-primary">{t('submitRequest')}</button></div></form>
    </>)}
    <hr/><h2>{t('reviewsAndComments')}</h2>
    {reviews.length>0 ? <div className="review-list">{reviews.map(review=><article key={review.id} className="review-item"><strong>{'★'.repeat(Math.max(0,Math.min(5,Number(review.rating)||0)))}</strong> <span>{review.customer_name}</span>{review.comment&&<p>{review.comment}</p>}{review.provider_response&&<p className="provider-response">{review.provider_response}</p>}</article>)}</div> : <p>{t('noRatingYet')}</p>}
    {isGuest ? (
      <div className="guest-prompt">
        <p>{t('loginToContinue')}</p>
        <NavLink className="btn btn-outline-primary" to="/login">{t('loginNow')}</NavLink>
      </div>
    ) : eligibleRequest && !reviewDone ? (
      <form onSubmit={submitReview} className="row g-3">
        <div className="col-md-4"><label className="form-label" htmlFor="reviewRating">{t('yourRating')}</label><select id="reviewRating" className="form-select" value={reviewForm.rating} onChange={e=>setReviewForm({...reviewForm,rating:e.target.value})}>{[5,4,3,2,1].map(value=><option key={value} value={value}>{'★'.repeat(value)} ({value}/5)</option>)}</select></div>
        <div className="col-md-8"><label className="form-label" htmlFor="reviewComment">{t('yourComment')}</label><textarea id="reviewComment" className="form-control" rows="3" value={reviewForm.comment} onChange={e=>setReviewForm({...reviewForm,comment:e.target.value})}/></div>
        <div className="col-12"><button className="btn btn-primary">{t('submitReview')}</button></div>
      </form>
    ) : (
      <p>{t('reviewEligibleNote')} <NavLink to="/dashboard">{t('dashboard')}</NavLink></p>
    )}
  </>}</div></Layout>
}

function DashboardPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(null)
  const [skills, setSkills] = useState([])
  const [newSkill, setNewSkill] = useState('')
  const [responses, setResponses] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const language = ['en', 'ur', 'roman'].includes(i18n.language) ? i18n.language : 'en'

  const applyData = (raw) => {
    const safe = raw && typeof raw === 'object' ? raw : {}
    const normalized = {
      ...safe,
      user: safe.user && typeof safe.user === 'object' ? safe.user : { name: '' },
      stats: safe.stats && typeof safe.stats === 'object' ? safe.stats : {},
      recent_requests: Array.isArray(safe.recent_requests) ? safe.recent_requests : [],
      reviews: Array.isArray(safe.reviews) ? safe.reviews : [],
      notifications: Array.isArray(safe.notifications) ? safe.notifications : [],
    }
    setData(normalized)
    if (normalized.provider) {
      setForm({ ...normalized.provider })
      const rawSkills = normalized.provider.skills
      setSkills(Array.isArray(rawSkills) ? rawSkills : String(rawSkills || '').split(',').map(x => x.trim()).filter(Boolean))
    }
  }
  const load = async () => {
    try {
      const r = await api.get('/me/dashboard')
      applyData(r.data.data)
    } catch (e) {
      if (e.response?.status === 401) { navigate('/login'); return }
      setError(e.response?.data?.message || t('loginRequired'))
    }
  }
  useEffect(() => {
    if (!getAuthToken()) { navigate('/login'); return }
    api.get('/me/dashboard').then(r => applyData(r.data.data)).catch(e => {
      if (e.response?.status === 401) navigate('/login')
      else setError(e.response?.data?.message || t('error'))
    })
    api.get('/categories').then(r => setCategories(r.data.data || [])).catch(() => setCategories([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!data && !error) return <Layout><div className="dash-loading"><div className="spinner-border text-primary" role="status" /><p>{t('loadingDashboard')}</p></div></Layout>
  if (!data) return <Layout><div className="alert alert-danger">{error}</div></Layout>

  const provider = data.provider
  const stats = data.stats || {}
  const statusLabel = (s) => ({
    pending: t('statusPending'), under_review: t('statusUnderReview'), approved: t('statusApproved'),
    contact_unlocked: t('statusApproved'), in_progress: t('statusInProgress'), completed: t('statusCompleted'),
    cancelled: t('statusCancelled'), rejected: t('statusRejected'), disputed: t('statusUnderReview'),
  }[s] || s)
  const statusClass = (s) => ({
    pending: 'bg-warning text-dark', under_review: 'bg-warning text-dark', approved: 'bg-success',
    contact_unlocked: 'bg-success', in_progress: 'bg-primary', completed: 'bg-success',
    cancelled: 'bg-secondary', rejected: 'bg-danger', disputed: 'bg-danger',
  }[s] || 'bg-secondary')

  const transition = async (id, status) => {
    try { await api.patch(`/service-requests/${id}`, { status }); await load() }
    catch (e) { setError(e.response?.data?.message || t('error')) }
  }
  const setAvailability = async (value) => {
    try {
      await api.patch('/providers/me', { business_name: form.business_name, description: form.description || '', city: form.city, province: form.province, area: form.area, category_id: form.category_id, availability_status: value, skills })
      setMessage(t('profileSaved')); await load()
    } catch (e) { setError(e.response?.data?.message || t('error')) }
  }
  const saveProfile = async (event) => {
    event.preventDefault()
    try {
      await api.patch('/providers/me', {
        business_name: form.business_name, description: form.description || '',
        category_id: form.category_id, province: form.province, city: form.city, area: form.area,
        experience_years: form.experience_years === '' ? null : Number(form.experience_years),
        availability_status: form.availability_status, skills,
      })
      setMessage(t('profileSaved')); await load()
    } catch (e) { setError(e.response?.data?.message || t('error')) }
  }
  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const body = new FormData(); body.append('photo', file)
    try { await api.post('/providers/me/photo', body); setMessage(t('photoSaved')); await load() }
    catch (e) { setError(e.response?.data?.message || t('error')) }
  }
  const addSkill = () => {
    const value = newSkill.trim()
    if (value && !skills.includes(value)) setSkills([...skills, value])
    setNewSkill('')
  }
  const respond = async (reviewId) => {
    const provider_response = (responses[reviewId] || '').trim()
    if (!provider_response) return
    try { await api.patch(`/reviews/${reviewId}/respond`, { provider_response }); await load() }
    catch (e) { setError(e.response?.data?.message || t('error')) }
  }
  const submitReview = async (requestId) => {
    const rating = window.prompt(t('reviewRating'), '5')
    if (!rating || ![1,2,3,4,5].includes(Number(rating))) return
    const comment = window.prompt(t('reviewComment'), '') || ''
    try { await api.post('/reviews', { service_request_id: requestId, rating: Number(rating), comment }); setMessage(t('reviewSubmitted')); await load() }
    catch (e) { setError(e.response?.data?.message || t('error')) }
  }

  const statCards = [
    ['📋', t('totalRequests'), stats.total_requests],
    ['⏳', t('pendingRequests'), stats.pending],
    ['✅', t('acceptedRequests'), stats.accepted],
    ['🔧', t('inProgressRequests'), stats.in_progress],
    ['🏁', t('completedRequests'), stats.completed],
    ['⭐', t('averageRating'), stats.rating_average ?? t('noRatingYet')],
    ['💬', t('reviews'), stats.reviews_count],
    ['🔔', t('notifications'), stats.unread_notifications],
  ]

  return (
    <Layout>
      <section className="dash-hero" style={provider?.category ? { backgroundImage: `linear-gradient(rgba(8,32,48,.68),rgba(8,32,48,.68)), url(${categoryImage(provider.category.slug, provider.category.image_url)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        <div className="dash-hero-main">
          {provider?.profile_photo_url
            ? <img className="dash-avatar" src={provider.profile_photo_url} alt="" />
            : <div className="dash-avatar dash-avatar-fallback" aria-hidden="true">{(data.user.name || '?').trim().charAt(0).toUpperCase()}</div>}
          <div>
            <p className="dash-welcome">{t('welcomeBack')}</p>
            <h1>{provider?.business_name || data.user.name}</h1>
            <p className="dash-subtitle">
              {provider ? `${provider.category?.name || ''} · ${provider.city || ''}${provider.area ? ', ' + provider.area : ''}` : data.user.name}
            </p>
            {provider && (
              <span className={`badge ${provider.application_status === 'approved' ? 'bg-success' : 'bg-warning text-dark'}`}>
                {provider.application_status === 'approved' ? t('statusApproved') : t('statusPending')}
              </span>
            )}
          </div>
        </div>
        {provider && (
          <div className="dash-availability">
            <span>{t('availability')}</span>
            <div className="btn-group" role="group" aria-label={t('availability')}>
              {[['available', t('availableNow')], ['busy', t('busyNow')], ['offline', t('offlineNow')]].map(([value, label]) => (
                <button key={value} type="button"
                  className={`btn btn-sm ${provider.availability_status === value ? 'btn-light fw-bold' : 'btn-outline-light'}`}
                  onClick={() => setAvailability(value)}>{label}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {provider && provider.application_status !== 'approved' && (
        <div className="alert alert-warning">⏳ {t('pendingApprovalNote')}{provider.admin_reason ? ` (${provider.admin_reason})` : ''}</div>
      )}
      {provider && provider.application_status === 'approved' && (
        <div className="alert alert-success">✅ {t('approvedLiveNote')}</div>
      )}

      {provider && (
        <section className="dash-card">
          <div className="d-flex justify-content-between align-items-center">
            <h2>{t('profileCompleteness')}</h2><strong>{provider.profile_completeness}%</strong>
          </div>
          <div className="progress dash-progress" role="progressbar" aria-valuenow={provider.profile_completeness} aria-valuemin="0" aria-valuemax="100">
            <div className="progress-bar" style={{ width: `${provider.profile_completeness}%` }} />
          </div>
          {provider.profile_completeness < 100 && <p className="text-muted mb-0 mt-2">{t('completeProfileHint')}</p>}
        </section>
      )}

      <section className="dash-stats">
        {statCards.map(([icon, label, value]) => (
          <article className="dash-stat" key={label}>
            <span className="dash-stat-icon" aria-hidden="true">{icon}</span>
            <strong>{value}</strong><span>{label}</span>
          </article>
        ))}
      </section>

      <section className="dash-card">
        <h2>{t('quickActions')}</h2>
        <div className="d-flex flex-wrap gap-2">
          <NavLink className="btn btn-outline-primary" to="/notifications">🔔 {t('viewNotifications')}{stats.unread_notifications ? ` (${stats.unread_notifications})` : ''}</NavLink>
          <NavLink className="btn btn-outline-primary" to="/">🔍 {t('findServices')}</NavLink>
          {provider && <a className="btn btn-outline-primary" href="#dash-edit-profile">✏️ {t('editProfile')}</a>}
        </div>
      </section>

      <section className="dash-card">
        <h2>{t('recentRequests')}</h2>
        {data.recent_requests.length === 0 ? <p className="text-muted mb-0">{t('noRequests')}</p> : data.recent_requests.map(r => (
          <article className="dash-request" key={r.id}>
            <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
              <div>
                <h3>{r.title}</h3>
                <p className="text-muted mb-1">
                  {provider ? `${t('customerName')}: ${r.customer_name || ''}` : `${t('providerName')}: ${r.provider_name || ''}`}
                  {r.location ? ` · 📍 ${r.location}` : ''}
                </p>
                {r.description && <p className="mb-1">{r.description}</p>}
              </div>
              <span className={`badge ${statusClass(r.status)}`}>{statusLabel(r.status)}</span>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-2">
              {provider && ['pending', 'under_review'].includes(r.status) && <>
                <button className="btn btn-sm btn-success" onClick={() => transition(r.id, 'approved')}>✅ {t('acceptRequest')}</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => transition(r.id, 'rejected')}>{t('rejectRequest')}</button>
              </>}
              {provider && ['approved', 'contact_unlocked'].includes(r.status) && (
                <button className="btn btn-sm btn-primary" onClick={() => transition(r.id, 'in_progress')}>🔧 {t('markInProgress')}</button>
              )}
              {provider && r.status === 'in_progress' && (
                <button className="btn btn-sm btn-success" onClick={() => transition(r.id, 'completed')}>🏁 {t('markCompleted')}</button>
              )}
              {!['completed', 'cancelled', 'rejected'].includes(r.status) && (
                <button className="btn btn-sm btn-outline-secondary" onClick={() => transition(r.id, 'cancelled')}>{t('cancelRequest')}</button>
              )}
              {!provider && r.status === 'completed' && (
                <button className="btn btn-sm btn-primary" onClick={() => submitReview(r.id)}>⭐ {t('submitReview')}</button>
              )}
            </div>
          </article>
        ))}
      </section>

      <div className="row g-3">
        <section className="col-lg-6"><div className="dash-card h-100">
          <h2>{t('myReviews')}</h2>
          {data.reviews.length === 0 ? <p className="text-muted mb-0">{t('noReviews')}</p> : data.reviews.map(r => (
            <article className="dash-request" key={r.id}>
              <p className="mb-1"><strong>{'⭐'.repeat(Math.max(1, Math.min(5, r.rating)))}</strong> {r.rating}/5
                {r.customer_name ? ` · ${r.customer_name}` : ''}{r.provider_name ? ` · ${r.provider_name}` : ''}</p>
              {r.comment && <p className="mb-1">{r.comment}</p>}
              {r.provider_response
                ? <p className="dash-response mb-0">↩ {r.provider_response}</p>
                : provider && (
                  <div className="d-flex gap-2 mt-2">
                    <input className="form-control" placeholder={t('writeResponse')}
                      value={responses[r.id] || ''} onChange={e => setResponses({ ...responses, [r.id]: e.target.value })} />
                    <button className="btn btn-sm btn-primary text-nowrap" onClick={() => respond(r.id)}>{t('sendResponse')}</button>
                  </div>
                )}
            </article>
          ))}
        </div></section>

        <section className="col-lg-6"><div className="dash-card h-100">
          <h2>{t('recentNotifications')}</h2>
          {data.notifications.length === 0 ? <p className="text-muted mb-0">{t('noNotifications')}</p> : data.notifications.map(n => (
            <article className="dash-request" key={n.id}>
              <p className="mb-0">{n.read_at ? '' : '🔵 '}<strong>{n.data?.title?.[language] || n.data?.title?.en || n.type}</strong></p>
              {(n.data?.message?.[language] || n.data?.message?.en) && <p className="text-muted mb-0">{n.data?.message?.[language] || n.data?.message?.en}</p>}
            </article>
          ))}
          <NavLink className="btn btn-sm btn-outline-primary mt-2" to="/notifications">{t('viewNotifications')}</NavLink>
        </div></section>
      </div>

      {provider && form && (
        <section className="dash-card" id="dash-edit-profile">
          <h2>✏️ {t('editProfile')}</h2>
          <div className="mb-3">
            <label className="form-label" htmlFor="dashPhoto">{t('uploadPhoto')}</label>
            <input id="dashPhoto" type="file" accept="image/jpeg,image/png,image/webp" className="form-control" onChange={uploadPhoto} />
          </div>
          <form onSubmit={saveProfile} className="row g-3">
            <div className="col-md-6"><label className="form-label">{t('businessName')}</label>
              <input className="form-control" value={form.business_name || ''} onChange={e => setForm({ ...form, business_name: e.target.value })} /></div>
            <div className="col-md-6"><label className="form-label">{t('mainService')}</label>
              <select className="form-select" value={form.category_id || ''} onChange={e => setForm({ ...form, category_id: Number(e.target.value) })}>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
            <div className="col-md-4"><label className="form-label">{t('province')}</label>
              <input className="form-control" value={form.province || ''} onChange={e => setForm({ ...form, province: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label">{t('city')}</label>
              <input className="form-control" required value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label">{t('area')}</label>
              <input className="form-control" value={form.area || ''} onChange={e => setForm({ ...form, area: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label">{t('experienceYears')}</label>
              <input type="number" min="0" max="70" className="form-control" value={form.experience_years ?? ''} onChange={e => setForm({ ...form, experience_years: e.target.value })} /></div>
            <div className="col-12"><label className="form-label">{t('skills')}</label>
              <div className="d-flex flex-wrap gap-2 mb-2">
                {skills.map(skill => (
                  <span className="badge bg-primary dash-skill" key={skill}>{skill}
                    <button type="button" aria-label={`Remove ${skill}`} onClick={() => setSkills(skills.filter(s => s !== skill))}>×</button>
                  </span>
                ))}
              </div>
              <div className="d-flex gap-2">
                <input className="form-control" placeholder={t('addSkillPlaceholder')} value={newSkill}
                  onChange={e => setNewSkill(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }} />
                <button type="button" className="btn btn-outline-primary text-nowrap" onClick={addSkill}>+ {t('addSkill')}</button>
              </div></div>
            <div className="col-12"><label className="form-label">{t('description')}</label>
              <textarea className="form-control" required value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            <div className="col-12"><button className="btn btn-primary">{t('saveProfile')}</button></div>
          </form>
        </section>
      )}
    </Layout>
  )
}
function NotificationsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [state, setState] = useState(() => (getAuthToken() ? 'loading' : 'guest'))
  const language = ['en', 'ur', 'roman'].includes(i18n.language) ? i18n.language : 'en'
  const load = useCallback(() => {
    if (!getAuthToken()) return
    api.get('/notifications')
      .then((r) => {
        const rows = Array.isArray(r.data?.data) ? r.data.data : []
        setNotifications(rows.filter(Boolean))
        setState('ready')
      })
      .catch((error) => setState(error?.response?.status === 401 ? 'guest' : 'error'))
  }, [])
  useEffect(() => { load() }, [load])
  const markRead = async (id) => {
    try { await api.patch(`/notifications/${id}/read`) } catch { /* list waisi rahegi */ }
    load()
  }
  const textOf = (value, fallback) => {
    if (!value) return fallback
    if (typeof value === 'string') return value
    return value[language] || value.en || fallback
  }
  return (
    <Layout>
      <h1>{t('notifications')}</h1>
      {state === 'loading' && <p>{t('loading')}</p>}
      {state === 'guest' && (
        <div className="form-card text-center">
          <p>{t('loginRequired')}</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/login')}>{t('login')}</button>
        </div>
      )}
      {state === 'error' && (
        <div className="form-card text-center" role="alert">
          <p>🔴 {t('serverNotConnected')}</p>
          <button type="button" className="btn btn-primary" onClick={() => { setState('loading'); load() }}>{t('retry')}</button>
        </div>
      )}
      {state === 'ready' && (notifications.length === 0
        ? <p>{t('noNotifications')}</p>
        : notifications.map((n) => (
          <article className="provider-card mb-2" key={n.id}>
            <h3>{textOf(n.data?.title, n.type || t('notifications'))}</h3>
            <p>{textOf(n.data?.message, '')}</p>
            {!n.read_at && <button type="button" className="btn btn-sm btn-primary" onClick={() => markRead(n.id)}>{t('markRead')}</button>}
          </article>
        )))}
    </Layout>
  )
}
function GuestLoginPrompt() {
  const { t } = useTranslation()
  return <Layout><div className="form-card text-center"><h1>{t('login')}</h1><p>{t('loginToContinue')}</p><NavLink className="btn btn-primary" to="/login">{t('loginNow')}</NavLink></div></Layout>
}
function NotificationPreferencesPage() {
  const { t }=useTranslation()
  const [prefs,setPrefs]=useState({in_app:true,email:false,sms:false,locale:'en'})
  const [message,setMessage]=useState('')
  useEffect(()=>{api.get('/notification-preferences').then(r=>{if(r.data.data)setPrefs(current=>({...current,...r.data.data}))}).catch(()=>{})},[])
  const save=async e=>{e.preventDefault();try{await api.put('/notification-preferences',prefs);setMessage(t('preferencesSaved'))}catch(e){setMessage(e.response?.data?.message||t('error'))}}
  if (!getAuthToken()) return <GuestLoginPrompt />
  return <Layout><div className="form-card"><h1>{t('notificationPreferences')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={save} className="row g-3"><div className="col-12 form-check ms-2"><input id="inApp" type="checkbox" className="form-check-input" checked={!!prefs.in_app} onChange={e=>setPrefs({...prefs,in_app:e.target.checked})}/><label className="form-check-label" htmlFor="inApp">{t('inAppNotifications')}</label></div><div className="col-12 form-check ms-2"><input id="emailPref" type="checkbox" className="form-check-input" checked={!!prefs.email} onChange={e=>setPrefs({...prefs,email:e.target.checked})}/><label className="form-check-label" htmlFor="emailPref">{t('emailNotifications')}</label></div><div className="col-12 form-check ms-2"><input id="smsPref" type="checkbox" className="form-check-input" checked={!!prefs.sms} onChange={e=>setPrefs({...prefs,sms:e.target.checked})}/><label className="form-check-label" htmlFor="smsPref">{t('smsNotifications')}</label></div><div className="col-12"><button className="btn btn-primary">{t('save')}</button></div></form></div></Layout>
}
function OtpPage() {
  const { t }=useTranslation()
  const [mobile,setMobile]=useState('')
  const [code,setCode]=useState('')
  const [message,setMessage]=useState('')
  const send=async e=>{e.preventDefault();try{const r=await api.post('/otp/send',{mobile,purpose:'registration'});setMessage(r.data.demo_otp?`${t('demoOtp')}: ${r.data.demo_otp}`:t('otpSent'))}catch(e){setMessage(e.response?.data?.message||t('error'))}}
  const verify=async e=>{e.preventDefault();try{await api.post('/otp/verify',{mobile,purpose:'registration',code});setMessage(t('otpVerified'))}catch(e){setMessage(e.response?.data?.message||t('error'))}}
  return <Layout><div className="form-card"><h1>{t('mobileVerification')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={send} className="row g-3"><div className="col-md-8"><label className="form-label">{t('mobile')}</label><input className="form-control" value={mobile} onChange={e=>setMobile(e.target.value)} required/></div><div className="col-md-4 d-flex align-items-end"><button className="btn btn-primary w-100">{t('sendOtp')}</button></div></form><form onSubmit={verify} className="row g-3 mt-2"><div className="col-md-8"><label className="form-label">{t('otpCode')}</label><input className="form-control" value={code} onChange={e=>setCode(e.target.value)} pattern="[0-9]{6}" required/></div><div className="col-md-4 d-flex align-items-end"><button className="btn btn-success w-100">{t('verifyOtp')}</button></div></form></div></Layout>
}
function ProviderActivationPage() {
  const { t }=useTranslation()
  const [mobile,setMobile]=useState('')
  const [code,setCode]=useState('')
  const [password,setPassword]=useState('')
  const [confirmation,setConfirmation]=useState('')
  const [message,setMessage]=useState('')
  const sendOtp=async event=>{
    event.preventDefault()
    try{const r=await api.post('/otp/send',{mobile,purpose:'provider_activation'});setMessage(r.data.demo_otp?`${t('demoOtp')}: ${r.data.demo_otp}`:t('otpSent'))}catch(e){setMessage(e.response?.data?.message||t('error'))}
  }
  const verifyOtp=async()=>{
    try{await api.post('/otp/verify',{mobile,purpose:'provider_activation',code});setMessage(t('otpVerified'))}catch(e){setMessage(e.response?.data?.message||t('error'))}
  }
  const activate=async event=>{
    event.preventDefault()
    try{await api.post('/auth/provider/activate',{mobile,code,password,password_confirmation:confirmation});setMessage(t('providerActivated'))}catch(e){setMessage(e.response?.data?.message||t('error'))}
  }
  return <Layout><div className="form-card"><h1>{t('providerActivation')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={sendOtp} className="row g-3"><div className="col-md-8"><label className="form-label">{t('mobile')}</label><input className="form-control" required value={mobile} onChange={e=>setMobile(e.target.value)}/></div><div className="col-md-4 d-flex align-items-end"><button className="btn btn-primary w-100">{t('sendOtp')}</button></div></form><div className="row g-3 mt-2"><div className="col-md-8"><label className="form-label">{t('otpCode')}</label><input className="form-control" value={code} onChange={e=>setCode(e.target.value)}/></div><div className="col-md-4 d-flex align-items-end"><button type="button" className="btn btn-success w-100" onClick={verifyOtp}>{t('verifyOtp')}</button></div></div><form onSubmit={activate} className="row g-3 mt-2"><div className="col-md-6"><PasswordInput id="activatePassword" label={t('password')} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></div><div className="col-md-6"><PasswordInput id="activateConfirmation" label={t('confirmPassword')} autoComplete="new-password" value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></div><div className="col-12"><button className="btn btn-primary">{t('activateProvider')}</button></div></form></div></Layout>
}
function PasswordResetPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [mobile, setMobile] = useState('')
  const [code, setCode] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = window.setTimeout(() => setCooldown((current) => current - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const sendCode = async (event) => {
    event?.preventDefault()
    setBusy(true)
    try {
      const response = await api.post('/otp/send', { mobile: mobile.trim(), purpose: 'password_reset' })
      setDemoCode(response.data.demo_otp || '')
      setMessage(t('codeSent'))
      setStep(2)
      setCooldown(60)
    } catch (error) {
      if (error.response?.status === 429) {
        setMessage(t('waitBeforeResend'))
        setCooldown(error.response?.data?.retry_after || 60)
        setStep(2)
      } else {
        setMessage(error.response?.data?.message || t('serverUnreachable'))
      }
    } finally {
      setBusy(false)
    }
  }

  const reset = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      await api.post('/auth/password/reset', {
        mobile: mobile.trim(), code: code.trim(),
        password, password_confirmation: confirmation,
      })
      setMessage(t('passwordResetDone'))
      window.setTimeout(() => navigate('/login'), 1200)
    } catch (error) {
      const status = error.response?.status
      setMessage(status === 422 || status === 429 ? t('codeInvalid') : (error.response?.data?.message || t('serverUnreachable')))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Layout>
      <div className="form-card">
        <h1>{t('forgotPassword')}</h1>
        {message && <div className="alert alert-info">{message}</div>}
        {step === 1 ? (
          <form onSubmit={sendCode} className="row g-3">
            <div className="col-12"><p className="mb-0">{t('forgotIntro')}</p></div>
            <div className="col-12">
              <label className="form-label" htmlFor="forgotMobile">{t('mobile')}</label>
              <input id="forgotMobile" type="tel" inputMode="tel" autoComplete="tel" className="form-control" required value={mobile} onChange={(e) => setMobile(e.target.value)} />
            </div>
            <div className="col-12 d-flex flex-wrap align-items-center gap-3">
              <button className="btn btn-primary" type="submit" disabled={busy}>{t('sendCode')}</button>
              <NavLink to="/login">{t('backToLogin')}</NavLink>
            </div>
          </form>
        ) : (
          <form onSubmit={reset} className="row g-3">
            {demoCode && (
              <div className="col-12">
                <div className="alert alert-warning mb-0">{t('demoCodeNotice')} <strong>{demoCode}</strong></div>
              </div>
            )}
            <div className="col-12">
              <label className="form-label" htmlFor="forgotCode">{t('enterCode')}</label>
              <input
                id="forgotCode" className="form-control code-input" required
                inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6"
                value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              />
            </div>
            <div className="col-md-6">
              <PasswordInput id="forgotPassword" label={t('newPassword')} minLength="8" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="col-md-6">
              <PasswordInput id="forgotConfirmation" label={t('confirmPassword')} minLength="8" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
            </div>
            <div className="col-12 d-flex flex-wrap align-items-center gap-3">
              <button className="btn btn-primary" type="submit" disabled={busy}>{t('resetPassword')}</button>
              <button type="button" className="btn btn-link p-0" disabled={busy || cooldown > 0} onClick={() => sendCode()}>
                {cooldown > 0 ? t('resendIn', { seconds: cooldown }) : t('resendCode')}
              </button>
              <NavLink to="/login">{t('backToLogin')}</NavLink>
            </div>
          </form>
        )}
      </div>
    </Layout>
  )
}
function MediaPage() {
  const { t }=useTranslation()
  const [file,setFile]=useState(null)
  const [collection,setCollection]=useState('documents')
  const [message,setMessage]=useState('')
  const upload=async event=>{
    event.preventDefault()
    if(!file)return
    const form=new FormData()
    form.append('file',file)
    form.append('collection',collection)
    try{
      await api.post('/media',form,{headers:{'Content-Type':'multipart/form-data'}})
      setMessage(t('uploadSuccess'))
    }catch(e){setMessage(e.response?.data?.message||t('error'))}
  }
  if (!getAuthToken()) return <GuestLoginPrompt />
  return <Layout><div className="form-card"><h1>{t('privateUpload')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={upload} className="row g-3"><div className="col-md-6"><label className="form-label">{t('file')}</label><input type="file" className="form-control" accept=".jpg,.jpeg,.png,.pdf" onChange={e=>setFile(e.target.files?.[0]||null)} required/></div><div className="col-md-6"><label className="form-label">{t('collection')}</label><select className="form-select" value={collection} onChange={e=>setCollection(e.target.value)}><option value="profile">Profile</option><option value="portfolio">Portfolio</option><option value="documents">Documents</option><option value="service">Service</option></select></div><div className="col-12"><button className="btn btn-primary">{t('upload')}</button></div></form></div></Layout>
}
function AccountDeletionPage() {
  const { t }=useTranslation()
  const [confirmation,setConfirmation]=useState('')
  const [message,setMessage]=useState('')
  const requestDeletion=async event=>{
    event.preventDefault()
    try{await api.delete('/auth/account',{data:{confirmation}});setMessage(t('deletionRequested'));clearAuthToken()}catch(e){setMessage(e.response?.data?.message||t('error'))}
  }
  if (!getAuthToken()) return <GuestLoginPrompt />
  return <Layout><div className="form-card"><h1>{t('accountDeletion')}</h1>{message&&<div className="alert alert-warning">{message}</div>}<form onSubmit={requestDeletion}><label className="form-label">{t('typeDelete')}</label><input className="form-control mb-3" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/><button className="btn btn-danger">{t('requestDeletion')}</button></form></div></Layout>
}
function AdminSetupScreen({ onAdminLogin }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({ username: 'Admin07', email: '', mobile: '', password: '', password_confirmation: '' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setMessage('')
    try {
      const response = await api.post('/admin/setup', form)
      setAuthToken(response.data.token)
      setMessage(t('adminSetupDone'))
      onAdminLogin()
    } catch (error) {
      const data = error.response?.data
      setMessage(data?.message || (error.response ? t('error') : t('serverUnreachable')))
    } finally { setBusy(false) }
  }
  return (
    <div className="admin-login-page">
      <div className="admin-login-orb admin-login-orb-a" aria-hidden="true" />
      <div className="admin-login-orb admin-login-orb-b" aria-hidden="true" />
      <div className="admin-login-card">
        <div className="admin-login-lang"><LanguageSelector /></div>
        <img className="admin-login-logo" src={LOGO_SRC} alt="" />
        <div className="admin-login-shield" aria-hidden="true">🛡️</div>
        <h1>{t('adminSetupTitle')}</h1>
        <p className="admin-login-subtitle">{t('adminSetupSubtitle')}</p>
        {message && <div className="alert alert-info" role="alert">{message}</div>}
        <form onSubmit={submit} className="admin-login-form">
          <div>
            <label className="form-label" htmlFor="setupUsername">{t('username')}</label>
            <input id="setupUsername" type="text" autoComplete="username" className="form-control" required value={form.username} onChange={set('username')} />
          </div>
          <div>
            <label className="form-label" htmlFor="setupEmail">{t('email')}</label>
            <input id="setupEmail" type="email" autoComplete="email" className="form-control" required value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className="form-label" htmlFor="setupMobile">{t('mobileNumber')}</label>
            <input id="setupMobile" type="tel" autoComplete="tel" className="form-control" required value={form.mobile} onChange={set('mobile')} />
          </div>
          <PasswordInput id="setupPassword" label={t('password')} autoComplete="new-password" minLength={8} value={form.password} onChange={set('password')} />
          <PasswordInput id="setupPasswordConfirm" label={t('confirmPassword')} autoComplete="new-password" minLength={8} value={form.password_confirmation} onChange={set('password_confirmation')} />
          <button className="btn btn-primary w-100 admin-login-btn" type="submit" disabled={busy}>
            {busy ? t('adminChecking') : t('adminSetupButton')}
          </button>
        </form>
        <NavLink className="admin-login-home" to="/">{t('backToHome')}</NavLink>
      </div>
    </div>
  )
}

function AdminLoginScreen({ onAdminLogin }) {
  const { t } = useTranslation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true); setMessage('')
    try {
      const response = await api.post('/auth/login', { mobile: username.trim(), password })
      const roles = response.data.roles || []
      if (!roles.includes('super_admin') && !roles.includes('staff')) {
        // Customer/provider credentials se panel kabhi nahi khulega, aur
        // woh token bhi save nahi karte taake switch saaf rahe.
        clearAuthToken()
        setMessage(t('adminNotAdminAccount'))
        return
      }
      setAuthToken(response.data.token)
      onAdminLogin()
    } catch (error) {
      clearAuthToken()
      setMessage(error.response ? t('adminWrongCredentials') : t('serverUnreachable'))
    } finally { setBusy(false) }
  }
  return (
    <div className="admin-login-page">
      <div className="admin-login-orb admin-login-orb-a" aria-hidden="true" />
      <div className="admin-login-orb admin-login-orb-b" aria-hidden="true" />
      <div className="admin-login-card">
        <div className="admin-login-lang"><LanguageSelector /></div>
        <img className="admin-login-logo" src={LOGO_SRC} alt="" />
        <div className="admin-login-shield" aria-hidden="true">🛡️</div>
        <h1>{t('adminLoginTitle')}</h1>
        <p className="admin-login-subtitle">{t('adminLoginSubtitle')}</p>
        {message && <div className="alert alert-danger" role="alert">{message}</div>}
        <form onSubmit={submit} className="admin-login-form">
          <div>
            <label className="form-label" htmlFor="adminUsername">{t('username')}</label>
            <input id="adminUsername" type="text" autoComplete="username" className="form-control"
              required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Admin07" />
          </div>
          <PasswordInput id="adminPassword" label={t('password')} autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn btn-primary w-100 admin-login-btn" type="submit" disabled={busy}>
            {busy ? t('adminChecking') : t('login')}
          </button>
        </form>
        <NavLink className="admin-login-home" to="/">{t('backToHome')}</NavLink>
      </div>
    </div>
  )
}

function AdminPage() {
  const { t } = useTranslation()
  // checking | guest | denied | admin — panel sirf 'admin' par render hota hai,
  // is liye baghair login sidebar/stats/data ka flash bhi nahi aata.
  const [state, setState] = useState('checking')
  useEffect(() => {
    if (!getAuthToken()) {
      // Pehli dafa hai aur Super Admin nahi bana to setup screen, warna login.
      let cancelled = false
      api.get('/admin/setup-status')
        .then((r) => { if (!cancelled) setState(r.data.setup_required ? 'setup' : 'guest') })
        .catch(() => { if (!cancelled) setState('guest') })
      return () => { cancelled = true }
    }
    let cancelled = false
    api.get('/auth/me')
      .then((response) => {
        if (cancelled) return
        const roles = response.data.roles || []
        setState(roles.includes('super_admin') || roles.includes('staff') ? 'admin' : 'denied')
      })
      .catch(() => { if (!cancelled) { clearAuthToken(); setState('guest') } })
    return () => { cancelled = true }
  }, [])
  const logout = async () => {
    try { await api.post('/auth/logout') } catch { /* token cleared below regardless */ }
    clearAuthToken()
    setState('guest')
  }
  if (state === 'checking') {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card admin-checking" role="status">
          <img className="admin-login-logo" src={LOGO_SRC} alt="" />
          <div className="spinner-border text-primary" aria-hidden="true" />
          <p>{t('adminChecking')}</p>
        </div>
      </div>
    )
  }
  if (state === 'setup') return <AdminSetupScreen onAdminLogin={() => setState('admin')} />
  if (state === 'guest') return <AdminLoginScreen onAdminLogin={() => setState('admin')} />
  if (state === 'denied') {
    return (
      <div className="admin-login-page">
        <div className="admin-login-orb admin-login-orb-a" aria-hidden="true" />
        <div className="admin-login-orb admin-login-orb-b" aria-hidden="true" />
        <div className="admin-login-card">
          <div className="admin-login-lang"><LanguageSelector /></div>
          <img className="admin-login-logo" src={LOGO_SRC} alt="" />
          <div className="admin-login-shield" aria-hidden="true">🔒</div>
          <h1>{t('adminAccessDenied')}</h1>
          <p className="admin-login-subtitle">{t('adminAccessDeniedText')}</p>
          <button type="button" className="btn btn-primary w-100 admin-login-btn" onClick={logout}>{t('adminSwitchAccount')}</button>
          <NavLink className="admin-login-home" to="/">{t('backToHome')}</NavLink>
        </div>
      </div>
    )
  }
  return <Layout><AdminPanel onLogout={logout} /></Layout>
}

function NotFoundPage() {
  const { t } = useTranslation()
  return <Layout><div className="form-card text-center"><h1>{t('pageNotFound')}</h1><p>{t('pageNotFoundText')}</p><NavLink className="btn btn-primary" to="/">{t('backToHome')}</NavLink></div></Layout>
}

function SplashOverlay() {
  const [visible,setVisible]=useState(true)
  useEffect(()=>{const timer=window.setTimeout(()=>setVisible(false),900);return()=>window.clearTimeout(timer)},[])
  if(!visible) return null
  return <div className="app-splash" role="status" aria-label="Loading ServiceMarketplace"><img className="app-splash-logo" src={LOGO_SRC} alt="" /><strong>ServiceMarketplace</strong><span>Local services, made simple</span></div>
}

export default function App() {
  const { t } = useTranslation()
  return <ErrorBoundary message={t('pageError')} retryLabel={t('retry')} homeLabel={t('backToHome')}><SplashOverlay/><BrowserRouter><Routes><Route path="/" element={<SearchPage/>}/><Route path="/login" element={<AuthPage/>}/><Route path="/provider/apply" element={<Navigate to="/login?mode=register&role=provider" replace />}/><Route path="/provider/activate" element={<ProviderActivationPage/>}/><Route path="/providers/:id" element={<ProviderDetailPage/>}/><Route path="/contractor" element={<ContractorPage/>}/><Route path="/office" element={<OfficePage/>}/><Route path="/admin" element={<AdminPage/>}/><Route path="/dashboard" element={<DashboardPage/>}/><Route path="/notifications" element={<NotificationsPage/>}/><Route path="/notification-preferences" element={<NotificationPreferencesPage/>}/><Route path="/otp" element={<OtpPage/>}/><Route path="/password/reset" element={<PasswordResetPage/>}/><Route path="/media" element={<MediaPage/>}/><Route path="/account/delete" element={<AccountDeletionPage/>}/><Route path="*" element={<NotFoundPage/>}/></Routes></BrowserRouter></ErrorBoundary>
}
