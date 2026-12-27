import { FALLBACK_CATEGORIES, catalogEntry } from '../data/serviceCatalog.js'
import { PAKISTAN_LOCATIONS } from '../data/pakistanLocations.js'

/**
 * Parse a natural spoken sentence (English / Roman Urdu / Urdu script) like
 * "mujhe plumber chahiye, Lahore Fawara Chowk mein hoon" or
 * "مجھے نلکے والا چاہیے، میں کراچی گلشن میں ہوں"
 * into { categorySlug, province, city, area, leftoverText, score }.
 * Messy speech is fine: filler words are stripped and the longest known
 * service/city/area phrase wins.
 */

const FILLER = [
  // Roman Urdu / English fillers
  'mujhe', 'mujhy', 'muje', 'mujhko', 'chahiye', 'chahye', 'chaiye', 'chahta', 'chahti',
  'mein', 'main', 'hoon', 'hun', 'hai', 'hain', 'ka', 'ki', 'ke', 'ko', 'se', 'par', 'per',
  'ek', 'aik', 'koi', 'wala', 'wali', 'walay', 'dhoond', 'dhoondo', 'dhundo', 'batao',
  'please', 'plz', 'i', 'need', 'want', 'looking', 'for', 'a', 'an', 'the', 'in', 'at',
  'near', 'nearby', 'find', 'search', 'show', 'me', 'my', 'area', 'city', 'ghar', 'ghr',
  'kaam', 'kam', 'karwana', 'karna', 'lagwana', 'bulana', 'bulao', 'bhej', 'bhejo',
  'urgent', 'jaldi', 'abhi', 'aaj', 'kal', 'service', 'services',
  // Urdu script fillers
  'مجھے', 'چاہیے', 'میں', 'ہوں', 'ہے', 'ہیں', 'کا', 'کی', 'کے', 'کو', 'سے', 'پر',
  'ایک', 'کوئی', 'والا', 'والی', 'والے', 'ڈھونڈو', 'بتاؤ', 'گھر', 'کام', 'کروانا',
  'بلاؤ', 'بھیجو', 'جلدی', 'ابھی', 'آج', 'سروس',
]

function normalizeText(text) {
  return ` ${String(text || '')
    .toLowerCase()
    .replace(/[.,!?;:"'()[\]{}|/\\_\-،۔؛]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `
}

const normalizePhrase = (phrase) =>
  String(phrase || '').toLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()

function findPhrase(haystack, phrases) {
  // Longest phrase first so "nalkay wala" beats "nal", "rahim yar khan" beats "khan".
  const sorted = [...phrases].sort((a, b) => b.phrase.length - a.phrase.length)
  for (const candidate of sorted) {
    const needle = ` ${normalizePhrase(candidate.phrase)} `
    const index = haystack.indexOf(needle)
    if (index !== -1) return { ...candidate, index, matched: needle }
  }
  return null
}

export function parseVoiceQuery(transcript, apiCategories = []) {
  let text = normalizeText(transcript)
  const result = {
    transcript: String(transcript || '').trim(),
    categorySlug: '',
    categoryName: '',
    province: '',
    city: '',
    area: '',
    leftoverText: '',
    score: 0,
  }
  if (!result.transcript) return result

  // 1) Service: match aliases of every known category (API list merged with
  //    the fallback catalog so aliases work even for API-only categories).
  const servicePhrases = []
  const seenSlugs = new Set()
  for (const category of [...apiCategories, ...FALLBACK_CATEGORIES]) {
    const slug = String(category.slug || '').toLowerCase()
    if (!slug || seenSlugs.has(slug)) continue
    seenSlugs.add(slug)
    const entry = catalogEntry(slug)
    const phrases = new Set([
      slug.replace(/-/g, ' '),
      String(category.name || '').toLowerCase(),
      ...(entry ? [entry.name.toLowerCase(), entry.ur, entry.roman.toLowerCase(), ...entry.aliases] : []),
    ])
    for (const phrase of phrases) {
      if (phrase && phrase.trim().length >= 2) {
        servicePhrases.push({ phrase: phrase.trim(), slug, name: entry?.name || category.name })
      }
    }
  }
  const service = findPhrase(text, servicePhrases)
  if (service) {
    result.categorySlug = service.slug
    result.categoryName = service.name
    result.score += 3
    text = text.replace(service.matched, ' ')
  }

  // 2) Area first (most specific), then city, then province. Area phrases
  //    also tell us their city/province.
  const areaPhrases = []
  const cityPhrases = []
  const provincePhrases = []
  for (const entry of PAKISTAN_LOCATIONS) {
    provincePhrases.push({ phrase: entry.province.toLowerCase(), province: entry.province })
    for (const alias of entry.aliases) provincePhrases.push({ phrase: alias, province: entry.province })
    for (const city of entry.cities) {
      cityPhrases.push({ phrase: city.name.toLowerCase(), province: entry.province, city: city.name })
      for (const alias of city.aliases) {
        cityPhrases.push({ phrase: alias, province: entry.province, city: city.name })
      }
      for (const area of city.areas) {
        areaPhrases.push({
          phrase: area.toLowerCase(),
          province: entry.province,
          city: city.name,
          area,
        })
      }
    }
  }

  // Same area name exists in several cities (DHA, Cantt, Model Town…):
  // prefer the one whose city is also spoken in the sentence.
  const urduAreaAliases = [
    ['جوہر ٹاؤن', 'Punjab', 'Lahore', 'Johar Town'],
    ['گلبرگ', 'Punjab', 'Lahore', 'Gulberg'],
    ['ماڈل ٹاؤن', 'Punjab', 'Lahore', 'Model Town'],
    ['گلشن اقبال', 'Sindh', 'Karachi', 'Gulshan-e-Iqbal'],
    ['نارتھ ناظم آباد', 'Sindh', 'Karachi', 'North Nazimabad'],
    ['حیات آباد', 'Khyber Pakhtunkhwa', 'Peshawar', 'Hayatabad'],
    ['سیٹلائٹ ٹاؤن', 'Punjab', 'Rawalpindi', 'Satellite Town'],
  ]
  for (const [phrase, province, city, area] of urduAreaAliases) {
    areaPhrases.push({ phrase, province, city, area })
  }
  const areaMatches = areaPhrases
    .filter((candidate) => text.includes(` ${normalizePhrase(candidate.phrase)} `))
    .sort((a, b) => b.phrase.length - a.phrase.length)
  const area =
    areaMatches.find((candidate) =>
      cityPhrases.some(
        (city) => city.city === candidate.city && text.includes(` ${normalizePhrase(city.phrase)} `),
      ),
    ) ||
    (areaMatches[0]
      ? { ...areaMatches[0], matched: ` ${normalizePhrase(areaMatches[0].phrase)} ` }
      : null)
  if (area) {
    area.matched = area.matched || ` ${normalizePhrase(area.phrase)} `
    result.area = area.area
    result.city = area.city
    result.province = area.province
    result.score += 2
    text = text.replace(area.matched, ' ')
  }

  const city = findPhrase(text, cityPhrases)
  if (city) {
    // An explicitly spoken city wins over the area's implied city only when
    // they agree or no area was found; otherwise keep the area's city.
    if (!result.city || result.city === city.city) {
      result.city = city.city
      result.province = city.province
    }
    result.score += 2
    text = text.replace(city.matched, ' ')
  }

  if (!result.province) {
    const province = findPhrase(text, provincePhrases)
    if (province) {
      result.province = province.province
      result.score += 1
      text = text.replace(province.matched, ' ')
    }
  }

  // 3) Whatever meaningful words remain become a free-text search (only used
  //    when no category matched, so "geyser repair" still searches).
  const leftover = text
    .split(' ')
    .map((word) => word.trim())
    .filter((word) => word.length > 1 && !FILLER.includes(word))
    .join(' ')
    .trim()
  result.leftoverText = leftover
  if (leftover) result.score += 1

  return result
}

/** Pick the recognition alternative that parses best. */
export function bestVoiceParse(alternatives, apiCategories = []) {
  let best = null
  for (const alternative of alternatives) {
    const parsed = parseVoiceQuery(alternative, apiCategories)
    if (!best || parsed.score > best.score) best = parsed
  }
  return best
}
