import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../services/api.js'
import { categoryImage } from '../data/serviceCatalog.js'

const SECTIONS = [
  ['overview', 'adminOverview', '📊'], ['pending', 'adminPending', '⏳'], ['providers', 'adminProviders', '🛠️'],
  ['users', 'adminUsers', '👥'], ['requests', 'adminRequests', '📋'], ['reviews', 'adminReviews', '⭐'],
  ['contractors', 'adminContractors', '🏗️'], ['categories', 'adminCategories', '🗂️'], ['staff', 'adminStaff', '🔑'],
  ['settings', 'adminSettings', '⚙️'], ['notifications', 'adminNotifications', '🔔'], ['audit', 'adminAudit', '🧾'],
  ['export', 'adminExport', '⬇️'], ['account', 'adminAccount', '👤'],
]

function EyePassword({ id, label, value, onChange, autoComplete = 'current-password', minLength }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div className="password-field">
        <input id={id} type={visible ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength}
          className="form-control" required value={value} onChange={onChange} />
        <button type="button" className="password-eye" aria-label={visible ? t('hidePassword') : t('showPassword')}
          aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
      </div>
    </div>
  )
}


function CategoryImageEditor({ category, act }) {
  const { t } = useTranslation()
  const [url, setUrl] = useState('')
  const upload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    const body = new FormData(); body.append('image', file)
    act(() => api.post(`/admin/categories/${category.id}/image`, body), t('imageSaved'))
    event.target.value = ''
  }
  return (
    <div className="d-flex gap-3 mt-3 flex-wrap align-items-start">
      <img className="admin-cat-img" src={categoryImage(category.slug, category.image_url)} alt="" loading="lazy" />
      <div className="flex-grow-1" style={{ minWidth: 240 }}>
        <strong>{t('categoryImage')}</strong>{' '}
        <span className="badge bg-secondary">{category.is_custom_image ? t('customImage') : t('defaultImage')}</span>
        <div className="d-flex gap-2 mt-2 flex-wrap align-items-center">
          <label className="btn btn-sm btn-outline-primary mb-0">
            {t('uploadImage')}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
          </label>
          {category.is_custom_image && (
            <button type="button" className="btn btn-sm btn-outline-warning"
              onClick={() => act(() => api.post(`/admin/categories/${category.id}/image`, { reset: true }), t('imageSaved'))}>
              {t('resetDefaultImage')}
            </button>
          )}
        </div>
        <form className="d-flex gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); if (url.trim()) act(() => api.post(`/admin/categories/${category.id}/image`, { image_url: url.trim() }), t('imageSaved')) }}>
          <input className="form-control form-control-sm" type="url" placeholder={t('imageUrl')} value={url} onChange={(e) => setUrl(e.target.value)} />
          <button className="btn btn-sm btn-primary" type="submit">{t('saveImage')}</button>
        </form>
      </div>
    </div>
  )
}

const rowsOf = (data) => { const rows = data?.data?.data ?? data?.data ?? []; return Array.isArray(rows) ? rows : [] }

export default function AdminPanel({ onLogout }) {
  const { t } = useTranslation()
  const [section, setSection] = useState('overview')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [stats, setStats] = useState(null)
  const [pending, setPending] = useState([])
  const [providers, setProviders] = useState([])
  const [users, setUsers] = useState([])
  const [requests, setRequests] = useState([])
  const [reviews, setReviews] = useState([])
  const [reports, setReports] = useState([])
  const [contractors, setContractors] = useState([])
  const [categories, setCategories] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [proposals, setProposals] = useState([])
  const [staff, setStaff] = useState([])
  const [settings, setSettings] = useState({})
  const [auditLogs, setAuditLogs] = useState([])
  const [notifications, setNotifications] = useState({ rows: [], total: 0, unread: 0 })
  const [me, setMe] = useState(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loadingSection, setLoadingSection] = useState(true)
  useEffect(() => { const timer = setTimeout(() => setDebouncedSearch(search), 400); return () => clearTimeout(timer) }, [search])
  const [newCategory, setNewCategory] = useState({ name: '', slug: '', is_active: true })
  const [newSubcategory, setNewSubcategory] = useState({ category_id: '', name: '', slug: '', is_active: true, translations: { en: '', ur: '', roman: '' } })
  const [staffMobile, setStaffMobile] = useState('')
  const [staffRole, setStaffRole] = useState('staff')
  const [pw, setPw] = useState({ current_password: '', password: '', password_confirmation: '' })

  const fail = (e) => setError(e.response?.data?.message || t('error'))
  // Sirf maujooda section ka data load karo taake API rate limit na lage.
  const load = useCallback(() => {
    api.get('/admin/dashboard').then((r) => { setStats(r.data); setError('') }).catch((e) => setError(e.response?.status === 401 || e.response?.status === 403 ? t('adminLoginRequired') : (e.response?.data?.message || t('error'))))
    api.get('/auth/me').then((r) => setMe(r.data)).catch(() => {})
    const bySection = {
      pending: () => api.get('/admin/providers/pending').then((r) => setPending(rowsOf(r.data))),
      providers: () => api.get('/admin/providers', { params: { search: debouncedSearch || undefined } }).then((r) => setProviders(rowsOf(r.data))),
      users: () => api.get('/admin/users', { params: { search: debouncedSearch || undefined } }).then((r) => setUsers(rowsOf(r.data))),
      requests: () => api.get('/admin/service-requests').then((r) => setRequests(rowsOf(r.data))),
      reviews: () => Promise.all([
        api.get('/admin/reviews').then((r) => setReviews(rowsOf(r.data))),
        api.get('/admin/review-reports').then((r) => setReports(rowsOf(r.data))),
      ]),
      contractors: () => api.get('/admin/contractor-inquiries').then((r) => setContractors(rowsOf(r.data))),
      categories: () => Promise.all([
        api.get('/admin/categories').then((r) => setCategories(rowsOf(r.data))),
        api.get('/admin/subcategories').then((r) => setSubcategories(rowsOf(r.data))),
        api.get('/admin/category-proposals').then((r) => setProposals(rowsOf(r.data))),
      ]),
      staff: () => api.get('/admin/staff').then((r) => setStaff(rowsOf(r.data))).catch(() => setStaff([])),
      settings: () => api.get('/admin/settings').then((r) => setSettings(r.data.data || {})),
      notifications: () => api.get('/admin/notifications').then((r) => setNotifications({ rows: rowsOf(r.data), total: r.data.total || 0, unread: r.data.unread || 0 })),
      audit: () => api.get('/admin/audit-logs').then((r) => setAuditLogs(rowsOf(r.data))),
    }
    const run = bySection[section]
    if (run) {
      run().catch((e) => setError(e.response?.data?.message || t('error'))).finally(() => setLoadingSection(false))
    }
  }, [t, debouncedSearch, section])
  useEffect(() => { load() }, [load])

  const act = async (fn, okMessage) => {
    try { await fn(); setError(''); if (okMessage) setNotice(okMessage); load() } catch (e) { fail(e) }
  }
  const moderate = (id, status) => {
    const reason = status === 'approved' ? undefined : (window.prompt('Reason', '') || undefined)
    act(() => api.patch(`/admin/providers/${id}`, { status, reason }))
  }
  const providerStatus = (id, action) => act(() => api.patch(`/admin/providers/${id}/status`, { action }))
  const userStatus = (id, status) => act(() => api.patch(`/admin/users/${id}/status`, { status }))
  const exportRows = async (type) => {
    try {
      const response = await api.get('/admin/export', { params: { type }, responseType: 'blob' })
      if (!String(response.headers?.['content-type'] || '').includes('text/csv')) throw new Error(t('error'))
      const url = window.URL.createObjectURL(response.data)
      const anchor = document.createElement('a')
      anchor.href = url; anchor.download = `${type}-export.csv`; anchor.click()
      window.URL.revokeObjectURL(url)
    } catch (e) { fail(e) }
  }
  const changePassword = async (event) => {
    event.preventDefault()
    try {
      await api.post('/auth/password/change', pw)
      setPw({ current_password: '', password: '', password_confirmation: '' })
      setError(''); setNotice(t('passwordChanged'))
    } catch (e) {
      const errs = e.response?.data?.errors
      setError(errs ? Object.values(errs).flat()[0] : (e.response?.data?.message || t('error')))
    }
  }
  const saveSettings = (patch) => act(() => api.put('/admin/settings', patch))
  const freeMode = settings.free_mode_enabled !== 'false' && settings.payment_mode !== 'paid'

  const statCards = stats ? [
    [t('totalUsers'), stats.users], [t('customers'), stats.customers], [t('adminPending'), stats.pending_providers],
    [t('approvedProviders'), stats.approved_providers], [t('adminCategories'), stats.categories],
    [t('adminRequests'), stats.service_requests], [t('adminReviews'), stats.reviews],
    [t('adminContractors'), stats.contractor_inquiries], [t('adminNotifications'), stats.notifications],
  ] : []

  const providerCard = (p, pendingMode) => (
    <article className="provider-card mb-2" key={p.id}>
      <strong>{p.business_name || p.user_name}</strong> · {p.category_name || ''} · {p.city}{p.area ? `, ${p.area}` : ''}
      <p className="mb-1">{p.user_name} · {p.mobile} · {p.application_status} · {p.is_active ? 'Active' : 'Inactive'}</p>
      {p.skills && <p className="mb-1">🛠️ {p.skills}</p>}
      {p.description && <p className="mb-2">{p.description}</p>}
      <div className="d-flex flex-wrap gap-2">
        {pendingMode ? (<>
          <button className="btn btn-sm btn-success" onClick={() => moderate(p.id, 'approved')}>{t('approve')}</button>
          <button className="btn btn-sm btn-warning" onClick={() => moderate(p.id, 'changes_requested')}>{t('requestChanges')}</button>
          <button className="btn btn-sm btn-danger" onClick={() => moderate(p.id, 'rejected')}>{t('reject')}</button>
        </>) : (<>
          {p.is_active
            ? <button className="btn btn-sm btn-outline-secondary" onClick={() => providerStatus(p.id, 'deactivate')}>{t('deactivate')}</button>
            : <button className="btn btn-sm btn-success" onClick={() => providerStatus(p.id, 'activate')}>{t('activate')}</button>}
          <button className="btn btn-sm btn-danger" onClick={() => providerStatus(p.id, 'suspend')}>{t('suspend')}</button>
        </>)}
      </div>
    </article>
  )

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label={t('adminPanel')}>
        <div className="admin-brand">🛡️<div><strong>{t('adminPanel')}</strong><small>{me?.username || me?.name || ''}</small></div></div>
        <nav className="admin-nav">
          {SECTIONS.map(([key, label, icon]) => (
            <button key={key} type="button" className={section === key ? 'admin-nav-active' : ''}
              onClick={() => { setLoadingSection(true); setSection(key) }} aria-current={section === key ? 'page' : undefined}>
              <span aria-hidden="true">{icon}</span> {t(label)}
              {key === 'pending' && stats?.pending_providers > 0 && <span className="badge text-bg-warning ms-auto">{stats.pending_providers}</span>}
            </button>
          ))}
          {onLogout && (
            <button type="button" className="admin-logout" onClick={onLogout}>
              <span aria-hidden="true">🚪</span> {t('logout')}
            </button>
          )}
        </nav>
      </aside>
      <section className="admin-main">
        <h1>{t(SECTIONS.find(([k]) => k === section)?.[1] || 'adminPanel')}</h1>
        {error && <div className="alert alert-danger">{error}</div>}
        {notice && <div className="alert alert-success">{notice}</div>}
        {loadingSection && !['overview','export','account'].includes(section) && <p role="status">{t('loading')}</p>}

        {section === 'overview' && (<>
          <div className="provider-grid">
            {statCards.map(([label, value]) => <article className="provider-card admin-stat" key={label}><h2>{value ?? 0}</h2><p>{label}</p></article>)}
          </div>
          <h2 className="mt-4">{t('recentActivity')}</h2>
          {(stats?.recent_activity || []).length === 0 ? <p>{t('noData')}</p> : stats.recent_activity.map((a, i) => (
            <article className="provider-card mb-2" key={i}><p className="mb-0">{a.action} · {a.user_name || t('system')} · {a.created_at}</p></article>
          ))}
        </>)}

        {section === 'pending' && (pending.length === 0 ? <p>{t('noPendingProviders')}</p> : pending.map((p) => providerCard(p, true)))}

        {section === 'providers' && (<>
          <input className="form-control mb-3" placeholder={t('searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t('searchPlaceholder')} />
          {providers.length === 0 ? <p>{t('noData')}</p> : providers.map((p) => providerCard(p, false))}
        </>)}

        {section === 'users' && (<>
          <input className="form-control mb-3" placeholder={t('searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} aria-label={t('searchPlaceholder')} />
          {users.length === 0 ? <p>{t('noData')}</p> : users.map((u) => (
            <article className="provider-card mb-2" key={`${u.id}-${u.role || ''}`}>
              <strong>{u.name}</strong>{u.username ? ` · @${u.username}` : ''} · {u.role || '—'} · {u.status}
              <p className="mb-2">{u.mobile} · {u.email}</p>
              <div className="d-flex gap-2">
                {u.status !== 'active' && <button className="btn btn-sm btn-success" onClick={() => userStatus(u.id, 'active')}>{t('activate')}</button>}
                {u.status === 'active' && <button className="btn btn-sm btn-outline-secondary" onClick={() => userStatus(u.id, 'inactive')}>{t('deactivate')}</button>}
                {u.status !== 'suspended' && <button className="btn btn-sm btn-danger" onClick={() => userStatus(u.id, 'suspended')}>{t('suspend')}</button>}
              </div>
            </article>
          ))}
        </>)}

        {section === 'requests' && (requests.length === 0 ? <p>{t('noData')}</p> : requests.map((r) => (
          <article className="provider-card mb-2" key={r.id}>
            <strong>{r.title}</strong> · {r.status}
            <p className="mb-2">{r.customer_name} → {r.provider_name} · {r.location}</p>
            <select className="form-select w-auto" value={r.status} aria-label={t('status')}
              onChange={(e) => act(() => api.patch(`/admin/service-requests/${r.id}/status`, { status: e.target.value }))}>
              {['pending', 'under_review', 'approved', 'rejected', 'contact_unlocked', 'in_progress', 'completed', 'cancelled', 'disputed'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </article>
        )))}

        {section === 'reviews' && (<>
          {reviews.length === 0 ? <p>{t('noData')}</p> : reviews.map((r) => (
            <article className="provider-card mb-2" key={r.id}>
              <strong>{'★'.repeat(r.rating || 0)}</strong> · {r.moderation_status}
              <p className="mb-2">{r.comment} — {r.customer_name} → {r.provider_name}</p>
              {r.moderation_status === 'approved'
                ? <button className="btn btn-sm btn-outline-danger" onClick={() => act(() => api.patch(`/admin/reviews/${r.id}/moderation`, { moderation_status: 'rejected' }))}>{t('hideReview')}</button>
                : <button className="btn btn-sm btn-success" onClick={() => act(() => api.patch(`/admin/reviews/${r.id}/moderation`, { moderation_status: 'approved' }))}>{t('showReview')}</button>}
            </article>
          ))}
          <h3 className="mt-4">{t('reviewReports')}</h3>
          {reports.length === 0 ? <p>{t('noReports')}</p> : reports.map((r) => (
            <article className="provider-card mb-2" key={r.id}><p className="mb-2">{r.reason} · {r.status} · ★{r.rating} {r.comment}</p>
              <button className="btn btn-sm btn-success me-2" onClick={() => act(() => api.patch(`/admin/review-reports/${r.id}`, { status: 'actioned' }))}>{t('actioned')}</button>
              <button className="btn btn-sm btn-secondary" onClick={() => act(() => api.patch(`/admin/review-reports/${r.id}`, { status: 'dismissed' }))}>{t('dismissed')}</button>
            </article>
          ))}
        </>)}

        {section === 'contractors' && (contractors.length === 0 ? <p>{t('noContractors')}</p> : contractors.map((c) => (
          <article className="provider-card mb-2" key={c.id}>
            <strong>{c.name}</strong> · {c.project_type} · {c.status} · {c.location}
            <p className="mb-2">{c.description || ''}</p>
            <button className="btn btn-sm btn-primary me-2" onClick={() => act(() => api.patch(`/contractor-inquiries/${c.id}/status`, { status: 'reviewing' }))}>{t('reviewing')}</button>
            <button className="btn btn-sm btn-success" onClick={() => act(() => api.patch(`/contractor-inquiries/${c.id}/status`, { status: 'completed' }))}>{t('completed')}</button>
          </article>
        )))}

        {section === 'categories' && (<>
          <form className="row g-2 mb-3" onSubmit={(e) => { e.preventDefault(); act(() => api.post('/admin/categories', newCategory)); setNewCategory({ name: '', slug: '', is_active: true }) }}>
            <div className="col-md-5"><input className="form-control" required placeholder={t('categoryName')} value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} /></div>
            <div className="col-md-5"><input className="form-control" placeholder={t('slugOptional')} value={newCategory.slug} onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })} /></div>
            <div className="col-md-2"><button className="btn btn-primary w-100">{t('addCategory')}</button></div>
          </form>
          {categories.map((c) => (
            <article className="provider-card mb-2" key={c.id}>
              <strong>{c.name}</strong> · {c.is_active ? 'Active' : 'Disabled'}
              {c.translations?.ur && <span> · {c.translations.ur}</span>}{c.translations?.roman && <span> · {c.translations.roman}</span>}
              <CategoryImageEditor category={c} act={act} />
              <div className="d-flex gap-2 mt-2">
                <button className="btn btn-sm btn-outline-secondary" onClick={() => act(() => api.patch(`/admin/categories/${c.id}`, { is_active: !c.is_active }))}>{c.is_active ? t('disable') : t('enable')}</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => act(() => api.delete(`/admin/categories/${c.id}`))}>Delete</button>
              </div>
            </article>
          ))}
          <h3 className="mt-4">{t('subcategories')}</h3>
          <form className="row g-2 mb-3" onSubmit={(e) => { e.preventDefault(); act(() => api.post('/admin/subcategories', newSubcategory)); setNewSubcategory({ category_id: '', name: '', slug: '', is_active: true, translations: { en: '', ur: '', roman: '' } }) }}>
            <div className="col-md-3"><select className="form-select" required value={newSubcategory.category_id} onChange={(e) => setNewSubcategory({ ...newSubcategory, category_id: e.target.value })}><option value="">-- {t('category')} --</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="col-md-3"><input className="form-control" required placeholder={t('subcategoryName')} value={newSubcategory.name} onChange={(e) => setNewSubcategory({ ...newSubcategory, name: e.target.value })} /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Urdu name" value={newSubcategory.translations.ur} onChange={(e) => setNewSubcategory({ ...newSubcategory, translations: { ...newSubcategory.translations, ur: e.target.value } })} /></div>
            <div className="col-md-3"><button className="btn btn-primary w-100">{t('addSubcategory')}</button></div>
          </form>
          {subcategories.map((s) => (
            <article className="provider-card mb-2" key={s.id}><strong>{s.name}</strong> · {s.category_name} · {s.is_active ? 'Active' : 'Disabled'}
              <button className="btn btn-sm btn-outline-secondary ms-3" onClick={() => act(() => api.patch(`/admin/subcategories/${s.id}`, { is_active: !s.is_active }))}>{s.is_active ? t('disable') : t('enable')}</button>
            </article>
          ))}
          <h3 className="mt-4">{t('categoryProposals')}</h3>
          {proposals.length === 0 ? <p>{t('noCategoryProposals')}</p> : proposals.map((p) => (
            <article className="provider-card mb-2" key={p.id}><strong>{p.name}</strong><p className="mb-2">{p.subcategory || ''} · {p.status}</p>
              {p.status === 'pending' && (<>
                <button className="btn btn-sm btn-success me-2" onClick={() => act(() => api.patch(`/admin/category-proposals/${p.id}`, { status: 'approved' }))}>{t('approve')}</button>
                <button className="btn btn-sm btn-danger" onClick={() => act(() => api.patch(`/admin/category-proposals/${p.id}`, { status: 'rejected', reason: window.prompt('Reason', '') || undefined }))}>{t('reject')}</button>
              </>)}
            </article>
          ))}
        </>)}

        {section === 'staff' && (<>
          <form className="row g-2 mb-3" onSubmit={(e) => { e.preventDefault(); act(() => api.post('/admin/staff', { mobile: staffMobile, role: staffRole })); setStaffMobile('') }}>
            <div className="col-md-5"><input className="form-control" required placeholder={t('mobile')} value={staffMobile} onChange={(e) => setStaffMobile(e.target.value)} /></div>
            <div className="col-md-3"><select className="form-select" value={staffRole} onChange={(e) => setStaffRole(e.target.value)}><option value="staff">Staff</option><option value="super_admin">Super Admin</option></select></div>
            <div className="col-md-4"><button className="btn btn-primary w-100">{t('assignRole')}</button></div>
          </form>
          {staff.length === 0 ? <p>{t('noData')}</p> : staff.map((u) => (
            <article className="provider-card mb-2" key={u.id}><strong>{u.name}</strong>{u.username ? ` · @${u.username}` : ''} · {u.role} · {u.mobile}
              <button className="btn btn-sm btn-danger ms-3" onClick={() => act(() => api.delete(`/admin/staff/${u.id}`))}>{t('removeRole')}</button>
            </article>
          ))}
        </>)}

        {section === 'settings' && (<>
          <div className="provider-card mb-3">
            <h3>{t('freeMode')}</h3><p>{t('freeModeNote')}</p>
            <button className="btn btn-success" onClick={() => saveSettings({ free_mode_enabled: true, payment_mode: 'free_manual', paid_gateway_enabled: false, contact_unlock_fee: 0, lead_fee: 0, commission_percent: 0, subscription_enabled: false, featured_listings_enabled: false, premium_profiles_enabled: false, contractor_project_fee: 0, contact_unlock_manual_approval: true })}>{t('activateFreeMode')}</button>
            <p className="mt-2 mb-0">{freeMode ? '✅ Free mode ON' : 'Free mode OFF'}</p>
          </div>
          <div className="provider-card mb-3">
            <h3>Demo OTP</h3>
            <div className="alert alert-warning">{t('demoOtpWarning')}</div>
            <div className="form-check form-switch">
              <input className="form-check-input" type="checkbox" id="demoOtp" checked={settings.demo_otp_enabled === 'true'}
                onChange={(e) => saveSettings({ demo_otp_enabled: e.target.checked })} />
              <label className="form-check-label" htmlFor="demoOtp">Demo OTP</label>
            </div>
          </div>
          <div className="provider-grid">
            {Object.entries(settings).map(([key, value]) => <article className="provider-card" key={key}><strong>{key}</strong><p className="mb-0">{String(value)}</p></article>)}
          </div>
        </>)}

        {section === 'notifications' && (<>
          <p>{t('adminNotifications')}: {notifications.total} · {t('unread')}: {notifications.unread}</p>
          {notifications.rows.length === 0 ? <p>{t('noData')}</p> : notifications.rows.map((n) => (
            <article className="provider-card mb-2" key={n.id}><strong>{n.type}</strong> · {n.user_name || ''} · {n.read_at ? 'Read' : t('unread')}
              <p className="mb-0">{n.data?.message?.en || n.data?.message?.roman || ''} <small>{n.created_at}</small></p>
            </article>
          ))}
        </>)}

        {section === 'audit' && (auditLogs.length === 0 ? <p>{t('noAuditLogs')}</p> : auditLogs.map((a) => (
          <article className="provider-card mb-2" key={a.id}><p className="mb-0">{a.action} · {a.user_name || t('system')} · {a.created_at}</p></article>
        )))}

        {section === 'export' && (
          <div className="d-flex flex-wrap gap-2">
            {['users', 'providers', 'requests', 'contractor_inquiries', 'reviews'].map((type) => (
              <button className="btn btn-outline-primary" key={type} onClick={() => exportRows(type)}>⬇️ {type}</button>
            ))}
          </div>
        )}

        {section === 'account' && (
          <form className="form-card" onSubmit={changePassword}>
            <h2>{t('changePassword')}</h2>
            {me && <p>{me.name}{me.username ? ` · @${me.username}` : ''} · {me.mobile} · {(me.roles || []).join(', ')}</p>}
            <div className="row g-3">
              <div className="col-12"><EyePassword id="currentPassword" label={t('currentPassword')} value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></div>
              <div className="col-md-6"><EyePassword id="newPassword" label={t('newPassword')} autoComplete="new-password" minLength="8" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /><small>{t('passwordMin12')}</small></div>
              <div className="col-md-6"><EyePassword id="confirmNewPassword" label={t('confirmPassword')} autoComplete="new-password" minLength="8" value={pw.password_confirmation} onChange={(e) => setPw({ ...pw, password_confirmation: e.target.value })} /></div>
              <div className="col-12"><button className="btn btn-primary" type="submit">{t('changePassword')}</button></div>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
