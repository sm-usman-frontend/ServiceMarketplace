import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from './services/api'
import './App.css'

function LanguageSelector() {
  const { i18n } = useTranslation()
  const changeLanguage = useCallback((language) => {
    i18n.changeLanguage(language)
    localStorage.setItem('locale', language)
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr'
  }, [i18n])
  useEffect(() => changeLanguage(i18n.language), [changeLanguage, i18n.language])
  return (
    <select className="form-select language-select" value={i18n.language} onChange={e => changeLanguage(e.target.value)} aria-label="Language">
      <option value="en">English</option><option value="ur">اردو</option><option value="roman">Roman Urdu</option>
    </select>
  )
}

function Layout({ children }) {
  const { t } = useTranslation()
  const token=localStorage.getItem('token')
  const logout=async()=>{try{await api.post('/auth/logout')}catch{};localStorage.removeItem('token');delete api.defaults.headers.common.Authorization;window.location.href='/'}
  return (
    <div className="app-shell">
      <header className="topbar sticky-top">
        <div className="topbar-inner page-content py-0">
          <NavLink className="brand" to="/"><span className="brand-mark">SM</span><span>ServiceMarketplace</span></NavLink>
          <div className="mobile-language"><LanguageSelector /></div>
          <nav className="desktop-nav" aria-label="Main navigation">
            <NavLink to="/">{t('find')}</NavLink>
            <NavLink to="/contractor">{t('contractor')}</NavLink>
            <NavLink to="/provider/apply">{t('provider')}</NavLink>
            {token ? <><NavLink to="/dashboard">{t('dashboard')}</NavLink><NavLink to="/notifications">{t('notifications')}</NavLink><button onClick={logout}>{t('logout')}</button></> : <NavLink to="/login">{t('login')}</NavLink>}
          </nav>
        </div>
      </header>
      <main className="page-content">{children}</main>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/"><span className="nav-icon">⌂</span><span>{t('find')}</span></NavLink>
        <NavLink to="/contractor"><span className="nav-icon">◫</span><span>{t('contractor')}</span></NavLink>
        {token ? <NavLink to="/dashboard"><span className="nav-icon">◉</span><span>{t('dashboard')}</span></NavLink> : <NavLink to="/login"><span className="nav-icon">○</span><span>{t('login')}</span></NavLink>}
        <NavLink to="/notifications"><span className="nav-icon">♢</span><span>{t('notifications')}</span></NavLink>
      </nav>
    </div>
  )
}

function SearchPage() {
  const { t, i18n } = useTranslation()
  const [categories, setCategories] = useState([])
  const [providers, setProviders] = useState([])
  const [city, setCity] = useState('')
  const [category, setCategory] = useState('')
  const [province,setProvince]=useState('')
  const [area,setArea]=useState('')
  const [searchText,setSearchText]=useState('')
  const [location,setLocation]=useState({lat:'',lng:'',radius:''})
  const [voiceSupported]=useState(()=>Boolean(window.SpeechRecognition||window.webkitSpeechRecognition))
  const startVoice=()=>{
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
    if (!Recognition) return
    const recognition=new Recognition()
    recognition.lang=i18n.language==='ur'?'ur-PK':'en-PK'
    recognition.onresult=(event)=>{
      const spoken=event.results[0][0].transcript
      setSearchText(spoken)
      setCity('')
    }
    recognition.onerror=()=>setSearchText(current=>current||'')
    recognition.start()
  }
  useEffect(() => {
    api.get('/categories', { params: { locale: i18n.language } }).then(r => setCategories(r.data.data)).catch(() => setCategories([]))
  }, [i18n.language])
  const search = async (event) => {
    event.preventDefault()
    try {
      const response = await api.get('/providers', { params: { search:searchText||undefined, city:city||undefined, province:province||undefined, area:area||undefined, category:category||undefined, lat:location.lat||undefined, lng:location.lng||undefined, radius:location.radius||undefined } })
      setProviders(response.data.data || [])
    } catch { setProviders([]) }
  }
  return (
    <Layout>
      <section className="hero">
        <span className="status-chip mb-3">Trusted local services</span>
        <h1>{t('findProvider')}</h1>
        <p>Verified professionals, clear requests, and secure communication in one simple place.</p>
        <form className="row g-2 search-panel" onSubmit={search}>
          <div className="col-md-6"><label className="form-label" htmlFor="searchText">{t('searchService')}</label><input id="searchText" className="form-control" placeholder="Plumber, electrician, AC repair..." value={searchText} onChange={e=>setSearchText(e.target.value)} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="category">{t('category')}</label><select id="category" className="form-select" value={category} onChange={e=>{const value=e.target.value;setCategory(value);api.get('/providers',{params:value?{category:value}:{}}).then(r=>setProviders(r.data.data||[])).catch(()=>setProviders([]))}}><option value="">All services</option>{categories.map(item=><option key={item.id} value={item.slug}>{item.name}</option>)}</select></div>
          <div className="col-md-3"><label className="form-label" htmlFor="province">{t('province')}</label><input id="province" className="form-control" placeholder="Punjab" value={province} onChange={e=>setProvince(e.target.value)} /></div>
          <div className="col-md-3"><label className="form-label" htmlFor="city">{t('city')}</label><input id="city" className="form-control" placeholder="Lahore" value={city} onChange={e=>setCity(e.target.value)} /></div>
          <div className="col-md-3"><label className="form-label" htmlFor="area">{t('area')}</label><input id="area" className="form-control" placeholder="Johar Town" value={area} onChange={e=>setArea(e.target.value)} /></div>
          <div className="col-md-3 d-flex align-items-end"><button type="button" className="btn btn-light w-100" onClick={()=>navigator.geolocation?.getCurrentPosition(position=>setLocation({...location,lat:String(position.coords.latitude),lng:String(position.coords.longitude)}))}>{t('useLocation')}</button></div>
          {voiceSupported&&<div className="col-md-6 d-grid"><button type="button" className="btn btn-outline-primary" onClick={startVoice}>🎙 {t('voiceSearch')}</button></div>}
          <div className="col-md-3 d-grid"><button className="btn btn-primary" type="submit">{t('find')}</button></div>
          <div className="col-md-3 d-grid"><button type="button" className="btn btn-outline-secondary" onClick={()=>{setSearchText('');setProvince('');setCity('');setArea('');setCategory('');setLocation({lat:'',lng:'',radius:''});api.get('/providers').then(r=>setProviders(r.data.data||[])).catch(()=>setProviders([]))}}>{t('clearSearch')}</button></div>
          <div className="col-6 col-md-4"><label className="form-label">{t('latitude')}</label><input type="number" step="0.0000001" className="form-control" value={location.lat} onChange={e=>setLocation({...location,lat:e.target.value})}/></div>
          <div className="col-6 col-md-4"><label className="form-label">{t('longitude')}</label><input type="number" step="0.0000001" className="form-control" value={location.lng} onChange={e=>setLocation({...location,lng:e.target.value})}/></div>
          <div className="col-md-4"><label className="form-label">{t('radiusKm')}</label><input type="number" min="1" className="form-control" value={location.radius} onChange={e=>setLocation({...location,radius:e.target.value})}/></div>
        </form>
      </section>
      <section className="provider-grid" aria-live="polite">{providers.length === 0 ? <div className="provider-card"><h2>Start your search</h2><p>Choose a city or service to find verified professionals.</p></div> : providers.map(provider => <article className="provider-card" key={provider.id}><span className="status-chip mb-2">Verified</span><h2><NavLink to={`/providers/${provider.id}`}>{provider.business_name || provider.name}</NavLink></h2><p className="mb-1">{provider.category} · {provider.city}</p><p>{provider.description}</p>{provider.distance_km!=null&&<p className="fw-bold">{provider.distance_km} km away</p>}</article>)}</section>
    </Layout>
  )
}

function AuthPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [mode,setMode]=useState('login')
  const [login,setLogin]=useState({mobile:'',password:''})
  const [form, setForm] = useState({ name:'', mobile:'', email:'', password:'', password_confirmation:'', role:'customer', province:'', city:'', area:'', consent:false })
  const [message, setMessage] = useState('')
  const loginSubmit=async event=>{
    event.preventDefault()
    try {
      const response=await api.post('/auth/login',login)
      localStorage.setItem('token',response.data.token)
      api.defaults.headers.common.Authorization=`Bearer ${response.data.token}`
      navigate('/')
    } catch(error){
        const responseErrors=error.response?.data?.errors
        const firstError=responseErrors?Object.values(responseErrors).flat()[0]:null
        setMessage(firstError||error.response?.data?.message||(!error.response?'Unable to reach server. Check your connection and try again.':t('error')))
    }
  }
  const register = async (event) => {
    event.preventDefault()
    try {
      const response = await api.post('/auth/register', form)
      localStorage.setItem('token', response.data.token)
      api.defaults.headers.common.Authorization = `Bearer ${response.data.token}`
      setMessage(t('registered'))
      navigate('/')
    } catch (error) {
        const responseErrors=error.response?.data?.errors
        const firstError=responseErrors?Object.values(responseErrors).flat()[0]:null
        setMessage(firstError||error.response?.data?.message||(!error.response?'Unable to reach server. Check your connection and try again.':t('error')))
    }
  }
  return (
    <Layout>
      <div className="form-card">
        <div className="d-flex gap-2 mb-3"><button className="btn btn-outline-primary" type="button" onClick={()=>setMode('login')}>{t('login')}</button><button className="btn btn-outline-primary" type="button" onClick={()=>setMode('register')}>{t('register')}</button></div>
        <h1>{mode==='login'?t('login'):t('register')}</h1>
        {message && <div className="alert alert-info">{message}</div>}
        {mode==='login' ? (
          <form onSubmit={loginSubmit} className="row g-3">
            <div className="col-md-6"><label className="form-label" htmlFor="loginMobile">{t('mobile')}</label><input id="loginMobile" type="tel" inputMode="tel" autoComplete="tel" className="form-control" required value={login.mobile} onChange={e=>setLogin({...login,mobile:e.target.value})}/></div>
            <div className="col-md-6"><label className="form-label" htmlFor="loginPassword">{t('password')}</label><input id="loginPassword" type="password" autoComplete="current-password" className="form-control" required value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></div>
            <div className="col-12"><button className="btn btn-primary" type="submit">{t('login')}</button></div>
          </form>
        ) : (
        <form onSubmit={register} className="row g-3">
          <div className="col-md-6"><label className="form-label" htmlFor="registerName">{t('name')}</label><input id="registerName" autoComplete="name" className="form-control" required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="registerMobile">{t('mobile')}</label><input id="registerMobile" type="tel" inputMode="tel" autoComplete="tel" className="form-control" required value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="registerEmail">Email (optional)</label><input id="registerEmail" type="email" autoComplete="email" className="form-control" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="registerPassword">{t('password')}</label><input id="registerPassword" type="password" minLength="8" autoComplete="new-password" className="form-control" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="registerConfirmation">{t('confirmPassword')}</label><input id="registerConfirmation" type="password" minLength="8" autoComplete="new-password" className="form-control" required value={form.password_confirmation} onChange={e=>setForm({...form,password_confirmation:e.target.value})} /></div>
          <div className="col-md-4"><label className="form-label" htmlFor="registerRole">{t('role')}</label><select id="registerRole" className="form-select" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="customer">{t('customer')}</option><option value="provider">{t('provider')}</option></select></div>
          <div className="col-md-4"><label className="form-label" htmlFor="registerProvince">{t('province')}</label><input id="registerProvince" className="form-control" value={form.province} onChange={e=>setForm({...form,province:e.target.value})} /></div>
          <div className="col-md-4"><label className="form-label" htmlFor="registerCity">{t('city')}</label><input id="registerCity" autoComplete="address-level2" className="form-control" required value={form.city} onChange={e=>setForm({...form,city:e.target.value})} /></div>
          <div className="col-md-4"><label className="form-label" htmlFor="registerArea">{t('area')}</label><input id="registerArea" className="form-control" value={form.area} onChange={e=>setForm({...form,area:e.target.value})} /></div>
          <div className="col-12 form-check ms-2"><input id="registrationConsent" type="checkbox" className="form-check-input" required checked={form.consent} onChange={e=>setForm({...form,consent:e.target.checked})}/><label className="form-check-label" htmlFor="registrationConsent">{t('consent')}</label></div>
          <div className="col-12"><button className="btn btn-primary" type="submit">{t('register')}</button></div>
        </form>
        )}
      </div>
    </Layout>
  )
}

function ProviderApplyPage() {
  const { t } = useTranslation()
  const [categories,setCategories]=useState([])
  const [form,setForm]=useState({category_id:'',description:'',province:'',city:'',area:'',business_name:'',skills:'',experience_years:'',service_radius_km:'',languages:['English','Urdu'],latitude:'',longitude:''})
  const [message,setMessage]=useState('')
  const [proposal,setProposal]=useState({name:'',subcategory:'',description:''})
  useEffect(()=>{api.get('/categories').then(r=>setCategories(r.data.data)).catch(()=>{})},[])
  const submit=async event=>{
    event.preventDefault()
    try { await api.post('/providers/apply', form); setMessage(t('applicationSubmitted')) } catch(error){setMessage(error.response?.data?.message||t('loginRequired'))}
  }
  const propose=async event=>{
    event.preventDefault()
    try{await api.post('/providers/category-proposals',proposal);setMessage(t('proposalSubmitted'))}catch(e){setMessage(e.response?.data?.message||t('loginRequired'))}
  }
  return <Layout><div className="form-card"><h1>{t('providerApplication')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={submit} className="row g-3"><div className="col-md-6"><label className="form-label">{t('category')}</label><select className="form-select" required value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">--</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div className="col-md-6"><label className="form-label">{t('businessName')}</label><input className="form-control" value={form.business_name} onChange={e=>setForm({...form,business_name:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('province')}</label><input className="form-control" value={form.province} onChange={e=>setForm({...form,province:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('city')}</label><input className="form-control" required value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('area')}</label><input className="form-control" value={form.area} onChange={e=>setForm({...form,area:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('languages')}</label><input className="form-control" value={(form.languages||[]).join(', ')} onChange={e=>setForm({...form,languages:e.target.value.split(',').map(v=>v.trim()).filter(Boolean)})}/></div><div className="col-md-4"><label className="form-label">{t('latitude')}</label><input type="number" step="0.0000001" className="form-control" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('longitude')}</label><input type="number" step="0.0000001" className="form-control" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('experience')}</label><input type="number" min="0" className="form-control" value={form.experience_years} onChange={e=>setForm({...form,experience_years:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('serviceRadius')}</label><input type="number" min="1" className="form-control" value={form.service_radius_km} onChange={e=>setForm({...form,service_radius_km:e.target.value})}/></div><div className="col-md-4"><label className="form-label">{t('skills')}</label><input className="form-control" value={form.skills} onChange={e=>setForm({...form,skills:e.target.value})}/></div><div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" required rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div><div className="col-12"><button className="btn btn-primary" type="submit">{t('submitApplication')}</button></div></form><hr/><h2>{t('proposeCategory')}</h2><form onSubmit={propose} className="row g-3"><div className="col-md-6"><label className="form-label">{t('categoryName')}</label><input className="form-control" required value={proposal.name} onChange={e=>setProposal({...proposal,name:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('subcategoryOptional')}</label><input className="form-control" value={proposal.subcategory} onChange={e=>setProposal({...proposal,subcategory:e.target.value})}/></div><div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" value={proposal.description} onChange={e=>setProposal({...proposal,description:e.target.value})}/></div><div className="col-12"><button className="btn btn-outline-primary">{t('submitProposal')}</button></div></form></div></Layout>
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
  useEffect(()=>{api.get(`/providers/${id}`).then(r=>setProvider(r.data.data)).catch(e=>setError(e.response?.data?.message||t('noProviders')))},[id,t])
  const submitRequest=async event=>{
    event.preventDefault()
    try{
      await api.post('/service-requests',{...requestForm,provider_id:provider.user_id})
      setMessage(t('requestSubmitted'))
    }catch(e){setMessage(e.response?.data?.message||t('loginRequired'))}
  }
  return <Layout>{error&&<div className="alert alert-danger">{error}</div>}<div className="form-card">{provider&&<><h1>{provider.business_name||provider.name}</h1><p>{provider.category} - {provider.city}{provider.area?`, ${provider.area}`:''}</p><p>{provider.description}</p>{provider.indicative_rate&&<p>{t('indicativeRate')}: Rs. {provider.indicative_rate}</p>}<hr/><h2>{t('sendRequest')}</h2>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={submitRequest} className="row g-3"><div className="col-md-6"><label className="form-label">{t('requestTitle')}</label><input className="form-control" required value={requestForm.title} onChange={e=>setRequestForm({...requestForm,title:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('preferredDate')}</label><input type="datetime-local" className="form-control" value={requestForm.preferred_at} onChange={e=>setRequestForm({...requestForm,preferred_at:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('location')}</label><input className="form-control" required value={requestForm.location} onChange={e=>setRequestForm({...requestForm,location:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('contactPreference')}</label><select className="form-select" value={requestForm.contact_preference} onChange={e=>setRequestForm({...requestForm,contact_preference:e.target.value})}><option value="chat">Chat</option><option value="phone">Phone</option><option value="email">Email</option></select></div><div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" required value={requestForm.description} onChange={e=>setRequestForm({...requestForm,description:e.target.value})}/></div><div className="col-12 form-check ms-2"><input id="requestConsent" type="checkbox" className="form-check-input" required checked={requestForm.consent} onChange={e=>setRequestForm({...requestForm,consent:e.target.checked})}/><label className="form-check-label" htmlFor="requestConsent">{t('consent')}</label></div><div className="col-12"><button className="btn btn-primary">{t('submitRequest')}</button></div></form></>}</div></Layout>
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
  return <Layout><h1>{t('notifications')}</h1>{notifications.length===0?<p>{t('noNotifications')}</p>:notifications.map(n=><article className="provider-card mb-2" key={n.id}><p>{n.type}</p>{!n.read_at&&<button className="btn btn-sm btn-primary" onClick={()=>markRead(n.id)}>{t('markRead')}</button>}</article>)}</Layout>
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
  return <Layout><div className="form-card"><h1>{t('providerActivation')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={sendOtp} className="row g-3"><div className="col-md-8"><label className="form-label">{t('mobile')}</label><input className="form-control" required value={mobile} onChange={e=>setMobile(e.target.value)}/></div><div className="col-md-4 d-flex align-items-end"><button className="btn btn-primary w-100">{t('sendOtp')}</button></div></form><div className="row g-3 mt-2"><div className="col-md-8"><label className="form-label">{t('otpCode')}</label><input className="form-control" value={code} onChange={e=>setCode(e.target.value)}/></div><div className="col-md-4 d-flex align-items-end"><button type="button" className="btn btn-success w-100" onClick={verifyOtp}>{t('verifyOtp')}</button></div></div><form onSubmit={activate} className="row g-3 mt-2"><div className="col-md-6"><label className="form-label">{t('password')}</label><input type="password" className="form-control" required value={password} onChange={e=>setPassword(e.target.value)}/></div><div className="col-md-6"><label className="form-label">{t('confirmPassword')}</label><input type="password" className="form-control" required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></div><div className="col-12"><button className="btn btn-primary">{t('activateProvider')}</button></div></form></div></Layout>
}
function PasswordResetPage() {
  const { t }=useTranslation()
  const [form,setForm]=useState({mobile:'',password:'',password_confirmation:''})
  const [message,setMessage]=useState('')
  const reset=async event=>{event.preventDefault();try{await api.post('/auth/password/reset',form);setMessage(t('passwordReset'))}catch(e){setMessage(e.response?.data?.message||t('error'))}}
  return <Layout><div className="form-card"><h1>{t('passwordResetTitle')}</h1>{message&&<div className="alert alert-info">{message}</div>}<form onSubmit={reset} className="row g-3"><div className="col-12"><label className="form-label">{t('mobile')}</label><input className="form-control" required value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('password')}</label><input type="password" className="form-control" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div><div className="col-md-6"><label className="form-label">{t('confirmPassword')}</label><input type="password" className="form-control" required value={form.password_confirmation} onChange={e=>setForm({...form,password_confirmation:e.target.value})}/></div><div className="col-12"><button className="btn btn-primary">{t('resetPassword')}</button></div></form></div></Layout>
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
    try{await api.delete('/auth/account',{data:{confirmation}});setMessage(t('deletionRequested'));localStorage.removeItem('token')}catch(e){setMessage(e.response?.data?.message||t('error'))}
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
  useEffect(()=>{const timer=window.setTimeout(()=>setVisible(false),1200);return()=>window.clearTimeout(timer)},[])
  if(!visible) return null
  return <div className="app-splash" role="status" aria-label="Loading ServiceMarketplace"><div className="app-splash-mark">SM</div><strong>ServiceMarketplace</strong><span>Local services, made simple</span></div>
}

export default function App() {
  return <><SplashOverlay/><BrowserRouter><Routes><Route path="/" element={<SearchPage/>}/><Route path="/login" element={<AuthPage/>}/><Route path="/provider/apply" element={<ProviderApplyPage/>}/><Route path="/provider/activate" element={<ProviderActivationPage/>}/><Route path="/providers/:id" element={<ProviderDetailPage/>}/><Route path="/contractor" element={<ContractorPage/>}/><Route path="/office" element={<OfficePage/>}/><Route path="/admin" element={<AdminPage/>}/><Route path="/dashboard" element={<DashboardPage/>}/><Route path="/notifications" element={<NotificationsPage/>}/><Route path="/notification-preferences" element={<NotificationPreferencesPage/>}/><Route path="/otp" element={<OtpPage/>}/><Route path="/password/reset" element={<PasswordResetPage/>}/><Route path="/media" element={<MediaPage/>}/><Route path="/account/delete" element={<AccountDeletionPage/>}/></Routes></BrowserRouter></>
}
