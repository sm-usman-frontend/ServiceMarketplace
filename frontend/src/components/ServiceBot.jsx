import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api } from '../services/api.js'
import { categoryImage } from '../data/serviceCatalog.js'
import { parseVoiceQuery } from '../utils/voiceSearch.js'

/**
 * Free local rule-based assistant (no paid AI API).
 * Samajhta hai English / Urdu script / Roman Urdu, usi language mein
 * jawab deta hai, aur "mujhe plumber chahiye Lahore mein" jaisi baat par
 * registered approved providers chat ke andar cards mein dikhata hai.
 */

const ROMAN_HINTS = ['mujhe', 'chahiye', 'chaiye', 'kaise', 'kese', 'kahan', 'wala', 'wali', 'karoon', 'karna', 'batao', 'dhoond', 'mein hoon', 'register kaise']
const INTENTS = [
  { key: 'botRegisterHelp', words: ['register', 'registration', 'provider banna', 'become a provider', 'رجسٹر', 'فراہم کنندہ بننا', 'sign up', 'signup', 'account banana'] },
  { key: 'botLoginHelp', words: ['login', 'log in', 'لاگ ان', 'password bhool', 'forgot password', 'پاس ورڈ'] },
  { key: 'botLocationHelp', words: ['use my location', 'location', 'لوکیشن', 'gps', 'mera area', 'qareeb kaise'] },
  { key: 'botReviewHelp', words: ['review', 'comment', 'rating', 'جائزہ', 'تبصرہ'] },
  { key: 'botPriceHelp', words: ['price', 'rate', 'charges', 'kitne paise', 'qeemat', 'قیمت', 'ریٹ', 'cost'] },
  { key: 'botHelp', words: ['help', 'madad', 'guide', 'مدد', 'رہنمائی', 'kya kar sakte', 'assalam', 'salam', 'hello', 'hi'] },
]

function detectLanguage(text, fallback) {
  if (/[\u0600-\u06FF]/.test(text)) return 'ur'
  const lower = ` ${text.toLowerCase()} `
  if (ROMAN_HINTS.some((hint) => lower.includes(hint))) return 'roman'
  return fallback === 'ur' ? 'roman' : fallback
}

export default function ServiceBot() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState([])
  const scrollRef = useRef(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, open])

  const replyIn = (language, key) => i18n.getFixedT(language)(key)

  const answer = async (rawText) => {
    const text = String(rawText || '').trim()
    if (!text || busy) return
    const language = detectLanguage(text, i18n.language)
    setMessages((current) => [...current, { from: 'user', text }])
    setInput('')
    setBusy(true)
    try {
      const parsed = parseVoiceQuery(text, [])
      const lower = text.toLowerCase()
      const intent = INTENTS.find((item) => item.words.some((word) => lower.includes(word)))
      // Service manga hai to providers dhoondo (intent help se pehle,
      // lekin sirf registration/login wale sawal par nahi).
      const wantsProvider = parsed.categorySlug || parsed.leftoverText
      const isHelpQuestion = intent && ['botRegisterHelp', 'botLoginHelp', 'botLocationHelp', 'botReviewHelp', 'botPriceHelp'].includes(intent.key)
      if (wantsProvider && !isHelpQuestion) {
        const response = await api.get('/providers', {
          params: {
            category: parsed.categorySlug || undefined,
            search: !parsed.categorySlug && parsed.leftoverText ? parsed.leftoverText : undefined,
            province: parsed.province || undefined,
            city: parsed.city || undefined,
            area: parsed.area || undefined,
            per_page: 5,
          },
        })
        let rows = Array.isArray(response.data.data) ? response.data.data : []
        if (rows.length === 0 && (parsed.area || parsed.city)) {
          // Area/sheher mein na mile to sirf service ke providers dikhao.
          const wider = await api.get('/providers', {
            params: { category: parsed.categorySlug || undefined, per_page: 5 },
          })
          rows = Array.isArray(wider.data.data) ? wider.data.data : []
        }
        setMessages((current) => [...current, {
          from: 'bot',
          text: rows.length ? replyIn(language, 'botFound') : replyIn(language, 'botNone'),
          providers: rows,
        }])
      } else if (intent) {
        setMessages((current) => [...current, { from: 'bot', text: replyIn(language, intent.key) }])
      } else {
        setMessages((current) => [...current, { from: 'bot', text: replyIn(language, 'botFallback') }])
      }
    } catch {
      setMessages((current) => [...current, { from: 'bot', text: replyIn(language, 'botNone') }])
    } finally {
      setBusy(false)
    }
  }

  const startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) {
      setMessages((current) => [...current, { from: 'bot', text: t('voiceUnsupported') }])
      return
    }
    const recognition = new Recognition()
    recognition.lang = i18n.language === 'en' ? 'en-PK' : 'ur-PK'
    recognition.interimResults = false
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => {
      setListening(false)
      setMessages((current) => [...current, { from: 'bot', text: t('voiceNoSpeech') }])
    }
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || ''
      if (transcript) answer(transcript)
    }
    try { recognition.start() } catch { setListening(false) }
  }

  return (
    <>
      <button
        type="button"
        className="service-bot-fab"
        onClick={() => { if (!open && messages.length === 0) setMessages([{ from: 'bot', text: t('botHello') }]); setOpen((value) => !value) }}
        aria-label={t('botTitle')}
        aria-expanded={open}
      >
        <span className="service-bot-face" aria-hidden="true">🤖</span>
        <span className="service-bot-fab-label">{t('botTitle')}</span>
      </button>
      {open && (
        <section className="service-bot-panel" aria-label={t('botTitle')}>
          <header className="service-bot-head">
            <span aria-hidden="true">🤖</span>
            <strong>{t('botTitle')}</strong>
            <button type="button" className="service-bot-close" onClick={() => setOpen(false)} aria-label={t('close')}>×</button>
          </header>
          <div className="service-bot-messages" ref={scrollRef}>
            {messages.map((message, index) => (
              <div key={index} className={`bot-bubble bot-bubble-${message.from}`}>
                <p>{message.text}</p>
                {message.providers?.map((provider) => (
                  <NavLink key={provider.id} className="bot-provider-card" to={`/providers/${provider.id}`} onClick={() => setOpen(false)}>
                    <img src={categoryImage(provider.category_slug || provider.category, provider.category_image_url)} alt="" loading="lazy" />
                    <span>
                      <strong>{provider.business_name || provider.name}</strong>
                      <small>{provider.category}{provider.city ? ` · ${[provider.area, provider.city].filter(Boolean).join(', ')}` : ''}</small>
                      {(provider.skills_list || provider.skills) && <small>{provider.skills_list || provider.skills}</small>}
                    </span>
                  </NavLink>
                ))}
              </div>
            ))}
            {busy && <div className="bot-bubble bot-bubble-bot"><p>…</p></div>}
          </div>
          <div className="service-bot-quick">
            {[t('botQuickPlumber'), t('botQuickRegister'), t('botQuickLocation')].map((quick) => (
              <button key={quick} type="button" onClick={() => answer(quick)}>{quick}</button>
            ))}
          </div>
          <form
            className="service-bot-form"
            onSubmit={(event) => { event.preventDefault(); answer(input) }}
          >
            <input
              className="form-control"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t('botPlaceholder')}
              aria-label={t('botPlaceholder')}
            />
            <button type="button" className={`mic-button bot-mic${listening ? ' mic-listening' : ''}`} onClick={startVoice} aria-label={t('botVoice')} title={t('botVoice')}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="19" x2="12" y2="22" />
              </svg>
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{t('botSend')}</button>
          </form>
        </section>
      )}
    </>
  )
}
