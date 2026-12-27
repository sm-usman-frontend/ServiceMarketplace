import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, apiConfigError, clearAuthToken, getAuthToken, setAuthToken } from './services/api.js'
import { FALLBACK_CATEGORIES, LOGO_SRC, catalogEntry, categoryImage, localizedCategoryName } from './data/serviceCatalog.js'
import { PROVINCE_NAMES, areasForCity, citiesForProvince, findCity, findProvince, locationFromNominatim, nearestCity } from './data/pakistanLocations.js'
import { bestVoiceParse } from './utils/voiceSearch.js'
import ServiceBot from './components/ServiceBot.jsx'
import './App.css'

function LanguageSelector() {
  const { t, i18n } = useTranslation()
  const changeLanguage = useCallback((language) => {
    i18n.changeLanguage(language)
    localStorage.setItem('locale', language)
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr'
  }, [i18n])
  useEffect(() => changeLanguage(i18n.language), [changeLanguage, i18n.language])
  return (
    <select className="form-select language-select" value={i18n.language} onChange={e => changeLanguage(e.target.value)} aria-label={t('language')}>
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
      .then((r) => { if (!cancelled && r.data.data) setPopup(r.data.data) })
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
  const logout = async () => {
    try { await api.post('/auth/logout') } catch { /* token cleared below regardless */ }
    clearAuthToken()
    window.location.href = '/'
  }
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
            {token ? <><NavLink to="/dashboard">{t('dashboard')}</NavLink><NavLink to="/notifications">{t('notifications')}</NavLink><button onClick={logout}>{t('logout')}</button></> : <NavLink to="/login">{t('login')}</NavLink>}
          </nav>
        </div>
      </header>
      {apiConfigError && (
        <div className="config-banner" role="alert">
          <strong>{t('configErrorTitle')}:</strong> {apiConfigError}
        </div>
      )}
      <main className="page-content">{children}</main>
      <footer className="app-footer">
        <img className="footer-logo" src={LOGO_SRC} alt="" />
        <span>{t('footerNote')}</span>
      </footer>
      <NotificationPopup />
      <ServiceBot />
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/"><span className="nav-icon">⌂</span><span>{t('find')}</span></NavLink>
        <NavLink to="/contractor"><span className="nav-icon">◫</span><span>{t('contractor')}</span></NavLink>
        {token ? <NavLink to="/dashboard"><span className="nav-icon">◉</span><span>{t('dashboard')}</span></NavLink> : <NavLink to="/login"><span className="nav-icon">○</span><span>{t('login')}</span></NavLink>}
        <NavLink to="/notifications"><span className="nav-icon">♢</span><span>{t('notifications')}</span></NavLink>
      </nav>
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
      <div className="provider-card-head">
        <img className="provider-thumb" src={categoryImage(provider.category)} alt="" loading="lazy" />
        <div>
          <h3><NavLink to={`/providers/${provider.id}`}>{provider.business_name || provider.name}</NavLink></h3>
          <p className="provider-meta">{provider.category}{place ? ` · ${place}` : ''}</p>
        </div>
        <span className="status-chip">{provider.is_verified ? t('verifiedProvider') : t('registeredProvider')}</span>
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
  const widenRef = useRef(false)
  const resultsRef = useRef(null)
  const isGuest = !getAuthToken()

  const categories = useMemo(() => {
    const source = apiCategories.length > 0 ? apiCategories : FALLBACK_CATEGORIES
    return source.map((item) => ({
      id: item.id ?? item.slug,
      slug: item.slug,
      name: localizedCategoryName(item, i18n.language),
      image: categoryImage(item.slug),
    }))
  }, [apiCategories, i18n.language])

  useEffect(() => {
    let cancelled = false
    api.get('/categories', { params: { locale: i18n.language } })
      .then((r) => { if (!cancelled) setApiCategories(Array.isArray(r.data.data) ? r.data.data : []) })
      .catch(() => { if (!cancelled) setApiCategories([]) })
    return () => { cancelled = true }
  }, [i18n.language])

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
        setSearchError(error?.code === 'API_NOT_CONFIGURED' ? error.message : t('searchError'))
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

      <section ref={resultsRef} className="results-section" aria-live="polite">
        <div className="results-head">
          <h2 className="section-title mb-0">{t('resultsTitle')}{total != null ? ` (${total})` : ''}</h2>
          {coords && <span className="status-chip">{t('resultsNearYou')}</span>}
        </div>
        {widened && <div className="search-notice mb-3" role="status">{t('noProvidersWidened')}</div>}
        {loading ? (
          <div className="provider-card text-center"><p className="mb-0">{t('searching')}</p></div>
        ) : searchError ? (
          <div className="provider-card text-center">
            <p>{searchError}</p>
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
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login')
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
      navigate('/')
    } catch (error) {
      const responseErrors = error.response?.data?.errors
      const firstError = responseErrors ? Object.values(responseErrors).flat()[0] : null
      setMessage(firstError || error.response?.data?.message || t('serverUnreachable'))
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
      <div className="form-card">
        <h1>{mode === 'login' ? t('login') : t('register')}</h1>
        {message && <div className="alert alert-info">{message}</div>}
        {mode === 'login' ? (
          <form onSubmit={loginSubmit} className="row g-3">
            <div className="col-md-6"><label className="form-label" htmlFor="loginMobile">{t('mobile')}</label><input id="loginMobile" type="text" inputMode="tel" autoComplete="username" className="form-control" required value={login.mobile} onChange={(e) => setLogin({ ...login, mobile: e.target.value })} /></div>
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
  const isGuest=!getAuthToken()
  useEffect(()=>{api.get(`/providers/${id}`).then(r=>setProvider(r.data.data)).catch(e=>setError(e.response?.data?.message||t('providerNotFound')))},[id,t])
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
  return <Layout>{error&&<div className="alert alert-danger">{error}</div>}<div className="form-card">{provider&&<>
    <div className="provider-detail-head">
      <img className="provider-detail-img" src={categoryImage(provider.category)} alt="" />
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
  const { t }=useTranslation()
  const [requests,setRequests]=useState([])
  const [provider,setProvider]=useState(null)
  const [error,setError]=useState('')
  const [providerForm,setProviderForm]=useState(null)
  const [saveMessage,setSaveMessage]=useState('')
  const [domain,setDomain]=useState({skills:[],areas:[],availability:[]})
  const [domainSkills,setDomainSkills]=useState('')
  const [reviews,setReviews]=useState([])
  useEffect(()=>{
    api.get('/service-requests').then(r=>setRequests(r.data.data||[])).catch(e=>setError(e.response?.data?.message||t('loginRequired')))
    api.get('/providers/me').then(r=>{setProvider(r.data.data);setProviderForm(r.data.data)}).catch(()=>{setProvider(null);setProviderForm(null)})
    api.get('/providers/me/domain').then(r=>{setDomain(r.data.data||{skills:[],areas:[],availability:[]});setDomainSkills((r.data.data?.skills||[]).map(s=>s.name).join(', '))}).catch(()=>{})
    api.get('/reviews/mine').then(r=>setReviews(r.data.data||[])).catch(()=>setReviews([]))
  },[t])
  const saveProvider=async event=>{
    event.preventDefault()
    try{await api.patch('/providers/me',providerForm);setSaveMessage(t('profileSaved'))}catch(e){setSaveMessage(e.response?.data?.message||t('error'))}
  }
  const transition=async(requestId,status)=>{
    try{await api.patch(`/service-requests/${requestId}`,{status});const r=await api.get('/service-requests');setRequests(r.data.data||[])}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const saveDomain=async event=>{
    event.preventDefault()
    try{
      await api.put('/providers/me/domain',{
        skills:domainSkills.split(',').map(s=>s.trim()).filter(Boolean),
        areas:domain.areas,
        availability:domain.availability,
      })
      setSaveMessage(t('domainSaved'))
    }catch(e){setSaveMessage(e.response?.data?.message||t('error'))}
  }
  const submitReview=async(requestId)=>{
    const rating=window.prompt(t('reviewRating'),'5')
    if(!rating) return
    const comment=window.prompt(t('reviewComment'),'')||''
    try{
      await api.post('/reviews',{service_request_id:requestId,rating:Number(rating),comment})
      setSaveMessage(t('reviewSubmitted'))
    }catch(e){setSaveMessage(e.response?.data?.message||t('error'))}
  }
  const respondReview=async(reviewId)=>{
    const provider_response=window.prompt(t('reviewResponse'),'')
    if(!provider_response)return
    try{await api.patch(`/reviews/${reviewId}/respond`,{provider_response});const r=await api.get('/reviews/mine');setReviews(r.data.data||[])}catch(e){setSaveMessage(e.response?.data?.message||t('error'))}
  }
  return (
    <Layout>
      <h1>{t('dashboard')}</h1>
      {error&&<div className="alert alert-danger">{error}</div>}
      {saveMessage&&<div className="alert alert-info">{saveMessage}</div>}
      <div className="row g-3">
        {provider&&<div className="col-12"><div className="form-card">
          <h2>{t('providerStatus')}</h2><p>{provider.application_status}</p>
          <form onSubmit={saveProvider} className="row g-3">
            <div className="col-md-6"><label className="form-label">{t('businessName')}</label><input className="form-control" value={providerForm?.business_name||''} onChange={e=>setProviderForm({...providerForm,business_name:e.target.value})}/></div>
            <div className="col-md-6"><label className="form-label">{t('city')}</label><input className="form-control" required value={providerForm?.city||''} onChange={e=>setProviderForm({...providerForm,city:e.target.value})}/></div>
            <div className="col-md-4"><label className="form-label">{t('province')}</label><input className="form-control" value={providerForm?.province||''} onChange={e=>setProviderForm({...providerForm,province:e.target.value})}/></div>
            <div className="col-md-4"><label className="form-label">{t('area')}</label><input className="form-control" value={providerForm?.area||''} onChange={e=>setProviderForm({...providerForm,area:e.target.value})}/></div>
            <div className="col-md-4"><label className="form-label">{t('latitude')}</label><input type="number" step="0.0000001" className="form-control" value={providerForm?.latitude||''} onChange={e=>setProviderForm({...providerForm,latitude:e.target.value})}/></div>
            <div className="col-md-4"><label className="form-label">{t('longitude')}</label><input type="number" step="0.0000001" className="form-control" value={providerForm?.longitude||''} onChange={e=>setProviderForm({...providerForm,longitude:e.target.value})}/></div>
            <div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" required value={providerForm?.description||''} onChange={e=>setProviderForm({...providerForm,description:e.target.value})}/></div>
            <div className="col-12"><button className="btn btn-primary">{t('saveProfile')}</button></div>
          </form>
          <hr/><h3>{t('providerDomain')}</h3>
          <form onSubmit={saveDomain} className="row g-3">
            <div className="col-12"><label className="form-label">{t('skills')}</label><input className="form-control" value={domainSkills} onChange={e=>setDomainSkills(e.target.value)} placeholder="AC repair, Gas refill"/></div>
            <div className="col-12"><button className="btn btn-primary">{t('saveDomain')}</button></div>
          </form>
        </div></div>}
        <div className="col-12"><h2>{t('serviceRequests')}</h2>
          {requests.length===0?<p>{t('noRequests')}</p>:requests.map(r=>
            <article className="provider-card mb-2" key={r.id}>
              <h3>{r.title}</h3><p>{r.status} - {r.location}</p>
              {provider&&<>
                <button className="btn btn-sm btn-warning me-2" onClick={()=>transition(r.id,'under_review')}>{t('underReview')}</button>
                <button className="btn btn-sm btn-primary me-2" onClick={()=>transition(r.id,'in_progress')}>{t('inProgress')}</button>
                <button className="btn btn-sm btn-success" onClick={()=>transition(r.id,'completed')}>{t('completed')}</button>
              </>}
              {!provider&&r.status==='completed'&&<button className="btn btn-sm btn-primary" onClick={()=>submitReview(r.id)}>{t('submitReview')}</button>}
            </article>
          )}
        </div>
        {provider&&<div className="col-12"><h2>{t('reviews')}</h2>
          {reviews.length===0?<p>{t('noReviews')}</p>:reviews.map(r=>
            <article className="provider-card mb-2" key={r.id}>
              <p>{r.rating}/5 - {r.comment}</p>
              {!r.provider_response&&<button className="btn btn-sm btn-primary" onClick={()=>respondReview(r.id)}>{t('respond')}</button>}
              {r.provider_response&&<p>{r.provider_response}</p>}
            </article>
          )}
        </div>}
      </div>
    </Layout>
  )
}
function NotificationsPage() {
  const { t }=useTranslation()
  const [notifications,setNotifications]=useState([])
  const load=()=>api.get('/notifications').then(r=>setNotifications(r.data.data||[])).catch(()=>setNotifications([]))
  useEffect(()=>load(),[])
  const markRead=async id=>{await api.patch(`/notifications/${id}/read`);load()}
  const { i18n }=useTranslation()
  const language=['en','ur','roman'].includes(i18n.language)?i18n.language:'en'
  return <Layout><h1>{t('notifications')}</h1>{notifications.length===0?<p>{t('noNotifications')}</p>:notifications.map(n=><article className="provider-card mb-2" key={n.id}><h3>{n.data?.title?.[language]||n.data?.title?.en||n.type}</h3><p>{n.data?.message?.[language]||n.data?.message?.en||''}</p>{!n.read_at&&<button className="btn btn-sm btn-primary" onClick={()=>markRead(n.id)}>{t('markRead')}</button>}</article>)}</Layout>
}
function NotificationPreferencesPage() {
  const { t }=useTranslation()
  const [prefs,setPrefs]=useState({in_app:true,email:false,sms:false,locale:'en'})
  const [message,setMessage]=useState('')
  useEffect(()=>{api.get('/notification-preferences').then(r=>{if(r.data.data)setPrefs(current=>({...current,...r.data.data}))}).catch(()=>{})},[])
  const save=async e=>{e.preventDefault();try{await api.put('/notification-preferences',prefs);setMessage(t('preferencesSaved'))}catch(e){setMessage(e.response?.data?.message||t('error'))}}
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
    try{await api.post('/auth/provider/activate',{mobile,password,password_confirmation:confirmation});setMessage(t('providerActivated'))}catch(e){setMessage(e.response?.data?.message||t('error'))}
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
  return <Layout><div className="form-card"><h1>{t('accountDeletion')}</h1>{message&&<div className="alert alert-warning">{message}</div>}<form onSubmit={requestDeletion}><label className="form-label">{t('typeDelete')}</label><input className="form-control mb-3" value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/><button className="btn btn-danger">{t('requestDeletion')}</button></form></div></Layout>
}
function AdminPage() {
  const { t }=useTranslation()
  const [stats,setStats]=useState(null)
  const [error,setError]=useState('')
  const [pending,setPending]=useState([])
  const [settings,setSettings]=useState({})
  const [reports,setReports]=useState([])
  const [contractors,setContractors]=useState([])
  const [categories,setCategories]=useState([])
  const [auditLogs,setAuditLogs]=useState([])
  const [categoryProposals,setCategoryProposals]=useState([])
  const [newCategory,setNewCategory]=useState({name:'',slug:'',is_active:true})
  const [subcategories,setSubcategories]=useState([])
  const [newSubcategory,setNewSubcategory]=useState({category_id:'',name:'',slug:'',is_active:true,translations:{en:'',ur:'',roman:''}})
  const [staff,setStaff]=useState([])
  const [staffMobile,setStaffMobile]=useState('')
  const [staffRole,setStaffRole]=useState('staff')
  const load=useCallback(()=>{
    api.get('/admin/dashboard').then(r=>setStats(r.data)).catch(e=>setError(e.response?.data?.message||t('loginRequired')))
    api.get('/admin/providers/pending').then(r=>setPending(r.data.data||[])).catch(()=>setPending([]))
    api.get('/admin/settings').then(r=>setSettings(r.data.data||{})).catch(()=>setSettings({}))
    api.get('/admin/review-reports').then(r=>setReports(r.data.data||[])).catch(()=>setReports([]))
    api.get('/admin/contractor-inquiries').then(r=>setContractors(r.data.data||[])).catch(()=>setContractors([]))
    api.get('/admin/categories').then(r=>setCategories(r.data.data||[])).catch(()=>setCategories([]))
    api.get('/admin/audit-logs').then(r=>setAuditLogs(r.data.data||[])).catch(()=>setAuditLogs([]))
    api.get('/admin/category-proposals').then(r=>setCategoryProposals(r.data.data||[])).catch(()=>setCategoryProposals([]))
    api.get('/admin/subcategories').then(r=>setSubcategories(r.data.data||[])).catch(()=>setSubcategories([]))
    api.get('/admin/staff').then(r=>setStaff(r.data.data||[])).catch(()=>setStaff([]))
  },[t])
  useEffect(()=>load(),[load])
  const moderate=async(provider,status)=>{
    const reason=status==='rejected'?window.prompt('Reason for rejection',''):undefined
    try{await api.patch(`/admin/providers/${provider}`,{status,reason});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const updateContractor=async(inquiry,status)=>{
    try{await api.patch(`/contractor-inquiries/${inquiry}/status`,{status});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const exportRows=async type=>{
    const response=await api.get('/admin/export',{params:{type},responseType:'blob'})
    const url=window.URL.createObjectURL(response.data)
    const anchor=document.createElement('a')
    anchor.href=url
    anchor.download=`${type}-export.csv`
    anchor.click()
    window.URL.revokeObjectURL(url)
  }
  const createCategory=async event=>{
    event.preventDefault()
    try{await api.post('/admin/categories',newCategory);setNewCategory({name:'',slug:'',is_active:true});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const toggleCategory=async category=>{
    try{await api.patch(`/admin/categories/${category.id}`,{is_active:!category.is_active});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const createSubcategory=async event=>{
    event.preventDefault()
    try{
      await api.post('/admin/subcategories',newSubcategory)
      setNewSubcategory({category_id:'',name:'',slug:'',is_active:true,translations:{en:'',ur:'',roman:''}})
      load()
    }catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const toggleSubcategory=async subcategory=>{
    try{await api.patch(`/admin/subcategories/${subcategory.id}`,{is_active:!subcategory.is_active});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const savePaymentMode=async event=>{
    event.preventDefault()
    try{
      await api.put('/admin/settings',{
        payment_mode:'free_manual',
        paid_gateway_enabled:false,
        contact_unlock_manual_approval:true,
        contact_unlock_fee:0,
        lead_fee:0,
        commission_percent:0,
        subscription_enabled:false,
        featured_listings_enabled:false,
        premium_profiles_enabled:false,
        contractor_project_fee:0,
      })
      load()
    }catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const assignStaff=async event=>{
    event.preventDefault()
    try{
      await api.post('/admin/staff',{mobile:staffMobile,role:staffRole})
      setStaffMobile('')
      load()
    }catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const removeStaff=async staffId=>{
    try{await api.delete(`/admin/staff/${staffId}`);load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const editSubcategory=async subcategory=>{
    const name=window.prompt(t('subcategoryName'),subcategory.name)
    if(name===null||name.trim()==='') return
    const enAnswer=window.prompt('English name',subcategory.translations?.en||name)
    const urAnswer=window.prompt('Urdu name',subcategory.translations?.ur||'')
    const romanAnswer=window.prompt('Roman Urdu name',subcategory.translations?.roman||'')
    const en=enAnswer===null?(subcategory.translations?.en||name):enAnswer
    const ur=urAnswer===null?(subcategory.translations?.ur||''):urAnswer
    const roman=romanAnswer===null?(subcategory.translations?.roman||''):romanAnswer
    try{
      await api.patch(`/admin/subcategories/${subcategory.id}`,{name:name.trim(),translations:{en,ur,roman}})
      load()
    }catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const updateReport=async (reportId,status)=>{
    try{await api.patch(`/admin/review-reports/${reportId}`,{status});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  const moderateProposal=async(proposal,status)=>{
    const reason=status==='rejected'?window.prompt('Reason for rejection',''):undefined
    try{await api.patch(`/admin/category-proposals/${proposal}`,{status,reason});load()}catch(e){setError(e.response?.data?.message||t('error'))}
  }
  return (
    <Layout>
      <h1>{t('adminDashboard')}</h1>
      {error&&<div className="alert alert-danger">{error}</div>}
      <div className="provider-grid">
        {stats&&Object.entries(stats).map(([key,value])=><article className="provider-card" key={key}><h2>{value}</h2><p>{key.replaceAll('_',' ')}</p></article>)}
      </div>
      <h2 className="mt-4">{t('pendingProviders')}</h2>
      {pending.length===0?<p>{t('noPendingProviders')}</p>:pending.map(p=>
        <article className="provider-card mb-2" key={p.id}>
          <h3>{p.business_name||p.user_id}</h3><p>{p.city} - {p.description}</p>
          <button className="btn btn-success me-2" onClick={()=>moderate(p.id,'approved')}>{t('approve')}</button>
          <button className="btn btn-warning me-2" onClick={()=>moderate(p.id,'changes_requested')}>{t('requestChanges')}</button>
          <button className="btn btn-danger" onClick={()=>moderate(p.id,'rejected')}>{t('reject')}</button>
        </article>
      )}
      <h2 className="mt-4">{t('contractorInquiries')}</h2>
      {contractors.length===0?<p>{t('noContractors')}</p>:contractors.map(c=>
        <article className="provider-card mb-2" key={c.id}>
          <h3>{c.name}</h3><p>{c.project_type} - {c.status} - {c.location}</p>
          <button className="btn btn-sm btn-primary me-2" onClick={()=>updateContractor(c.id,'reviewing')}>{t('reviewing')}</button>
          <button className="btn btn-sm btn-success" onClick={()=>updateContractor(c.id,'completed')}>{t('completed')}</button>
        </article>
      )}
      <h2 className="mt-4">{t('platformSettings')}</h2>
      <div className="provider-grid">
        {Object.entries(settings).map(([key,value])=><article className="provider-card" key={key}><strong>{key}</strong><p>{String(value)}</p></article>)}
      </div>
      <form onSubmit={savePaymentMode} className="form-card mt-3">
        <h3>{t('freeMode')}</h3>
        <p>{t('freeModeDescription')}</p>
        <button className="btn btn-success">{t('activateFreeMode')}</button>
      </form>
      <h2 className="mt-4">{t('categories')}</h2>
      <form onSubmit={createCategory} className="row g-2 mb-3">
        <div className="col-md-5"><input className="form-control" required placeholder={t('categoryName')} value={newCategory.name} onChange={e=>setNewCategory({...newCategory,name:e.target.value})}/></div>
        <div className="col-md-5"><input className="form-control" placeholder={t('slugOptional')} value={newCategory.slug} onChange={e=>setNewCategory({...newCategory,slug:e.target.value})}/></div>
        <div className="col-md-2"><button className="btn btn-primary w-100">{t('addCategory')}</button></div>
      </form>
      {categories.map(c=><article className="provider-card mb-2" key={c.id}><strong>{c.name}</strong> - {c.is_active?'Active':'Disabled'} - order {c.sort_order}<button className="btn btn-sm btn-outline-secondary ms-3" onClick={()=>toggleCategory(c)}>{c.is_active?t('disable'):t('enable')}</button></article>)}
      <h3 className="mt-3">{t('subcategories')}</h3>
      <form onSubmit={createSubcategory} className="row g-2 mb-3">
        <div className="col-md-3">
          <select className="form-select" required value={newSubcategory.category_id} onChange={e=>setNewSubcategory({...newSubcategory,category_id:e.target.value})}>
            <option value="">-- {t('category')} --</option>
            {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="col-md-3"><input className="form-control" required placeholder={t('subcategoryName')} value={newSubcategory.name} onChange={e=>setNewSubcategory({...newSubcategory,name:e.target.value})}/></div>
        <div className="col-md-2"><input className="form-control" placeholder={t('slugOptional')} value={newSubcategory.slug} onChange={e=>setNewSubcategory({...newSubcategory,slug:e.target.value})}/></div>
        <div className="col-md-4"><button className="btn btn-primary w-100">{t('addSubcategory')}</button></div>
        <div className="col-md-4"><input className="form-control" placeholder="English name" value={newSubcategory.translations.en} onChange={e=>setNewSubcategory({...newSubcategory,translations:{...newSubcategory.translations,en:e.target.value}})}/></div>
        <div className="col-md-4"><input className="form-control" placeholder="Urdu name" value={newSubcategory.translations.ur} onChange={e=>setNewSubcategory({...newSubcategory,translations:{...newSubcategory.translations,ur:e.target.value}})}/></div>
        <div className="col-md-4"><input className="form-control" placeholder="Roman Urdu name" value={newSubcategory.translations.roman} onChange={e=>setNewSubcategory({...newSubcategory,translations:{...newSubcategory.translations,roman:e.target.value}})}/></div>
      </form>
      {subcategories.map(s=><article className="provider-card mb-2" key={s.id}>
        <strong>{s.name}</strong> - {s.category_name} - {s.is_active?'Active':'Disabled'}
        {s.translations?.en&&<p className="mb-1">EN: {s.translations.en}</p>}
        {s.translations?.ur&&<p className="mb-1">UR: {s.translations.ur}</p>}
        {s.translations?.roman&&<p className="mb-1">Roman: {s.translations.roman}</p>}
        <button className="btn btn-sm btn-primary me-2" onClick={()=>editSubcategory(s)}>{t('edit')}</button>
        <button className="btn btn-sm btn-outline-secondary" onClick={()=>toggleSubcategory(s)}>{s.is_active?t('disable'):t('enable')}</button>
      </article>)}
      <h3 className="mt-3">{t('categoryProposals')}</h3>
      {categoryProposals.length===0?<p>{t('noCategoryProposals')}</p>:categoryProposals.map(p=><article className="provider-card mb-2" key={p.id}><strong>{p.name}</strong><p>{p.subcategory||''} - {p.status}</p>{p.status==='pending'&&<><button className="btn btn-sm btn-success me-2" onClick={()=>moderateProposal(p.id,'approved')}>{t('approve')}</button><button className="btn btn-sm btn-danger" onClick={()=>moderateProposal(p.id,'rejected')}>{t('reject')}</button></>}</article>)}
      <h2 className="mt-4">{t('reviewReports')}</h2>
      {reports.length===0?<p>{t('noReports')}</p>:reports.map(r=><article className="provider-card mb-2" key={r.id}><p>{r.reason} - {r.status}</p><button className="btn btn-sm btn-success me-2" onClick={()=>updateReport(r.id,'actioned')}>{t('actioned')}</button><button className="btn btn-sm btn-secondary" onClick={()=>updateReport(r.id,'dismissed')}>{t('dismissed')}</button></article>)}
      <h2 className="mt-4">{t('staffRoles')}</h2>
      <form onSubmit={assignStaff} className="row g-2 mb-3">
        <div className="col-md-5"><input className="form-control" required placeholder={t('mobile')} value={staffMobile} onChange={e=>setStaffMobile(e.target.value)}/></div>
        <div className="col-md-3"><select className="form-select" value={staffRole} onChange={e=>setStaffRole(e.target.value)}><option value="staff">Staff</option><option value="super_admin">Super Admin</option></select></div>
        <div className="col-md-4"><button className="btn btn-primary w-100">{t('assignRole')}</button></div>
      </form>
      {staff.map(user=><article className="provider-card mb-2" key={user.id}><strong>{user.name}</strong> - {user.role} - {user.mobile}<button className="btn btn-sm btn-danger ms-3" onClick={()=>removeStaff(user.id)}>{t('removeRole')}</button></article>)}
      <h2 className="mt-4">{t('exports')}</h2>
      <div className="d-flex flex-wrap gap-2">
        {['users','providers','requests','contractor_inquiries','reviews'].map(type=><button className="btn btn-outline-primary" key={type} onClick={()=>exportRows(type)}>{type}</button>)}
      </div>
      <h2 className="mt-4">{t('auditLogs')}</h2>
      {auditLogs.length===0?<p>{t('noAuditLogs')}</p>:auditLogs.slice(0,20).map(a=><article className="provider-card mb-2" key={a.id}><p>{a.action} - {a.user_name||t('system')} - {a.created_at}</p></article>)}
    </Layout>
  )
}

function SplashOverlay() {
  const [visible,setVisible]=useState(true)
  useEffect(()=>{const timer=window.setTimeout(()=>setVisible(false),900);return()=>window.clearTimeout(timer)},[])
  if(!visible) return null
  return <div className="app-splash" role="status" aria-label="Loading ServiceMarketplace"><img className="app-splash-logo" src={LOGO_SRC} alt="" /><strong>ServiceMarketplace</strong><span>Local services, made simple</span></div>
}

export default function App() {
  return <><SplashOverlay/><BrowserRouter><Routes><Route path="/" element={<SearchPage/>}/><Route path="/login" element={<AuthPage/>}/><Route path="/provider/apply" element={<Navigate to="/login?mode=register&role=provider" replace />}/><Route path="/provider/activate" element={<ProviderActivationPage/>}/><Route path="/providers/:id" element={<ProviderDetailPage/>}/><Route path="/contractor" element={<ContractorPage/>}/><Route path="/office" element={<OfficePage/>}/><Route path="/admin" element={<AdminPage/>}/><Route path="/dashboard" element={<DashboardPage/>}/><Route path="/notifications" element={<NotificationsPage/>}/><Route path="/notification-preferences" element={<NotificationPreferencesPage/>}/><Route path="/otp" element={<OtpPage/>}/><Route path="/password/reset" element={<PasswordResetPage/>}/><Route path="/media" element={<MediaPage/>}/><Route path="/account/delete" element={<AccountDeletionPage/>}/></Routes></BrowserRouter></>
}
