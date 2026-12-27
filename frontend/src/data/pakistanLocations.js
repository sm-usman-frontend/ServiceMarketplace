/**
 * Pakistan Province > City > Area data for the cascading location fields.
 * Major provinces/cities/areas are listed for dropdown suggestions and for
 * nearest-city matching from GPS coordinates; every field still accepts
 * free-typed values, so unlisted towns/areas keep working.
 */

export const PAKISTAN_LOCATIONS = [
  {
    province: 'Punjab',
    aliases: ['punjab', 'پنجاب'],
    cities: [
      { name: 'Lahore', lat: 31.5497, lng: 74.3436, aliases: ['lahore', 'لاہور'], areas: ['Johar Town', 'DHA', 'Gulberg', 'Model Town', 'Wapda Town', 'Bahria Town', 'Iqbal Town', 'Samanabad', 'Cantt', 'Fawara Chowk', 'Shahdara', 'Mughalpura', 'Township', 'Valencia Town', 'Askari'] },
      { name: 'Faisalabad', lat: 31.4504, lng: 73.135, aliases: ['faisalabad', 'فیصل آباد'], areas: ['Madina Town', 'Peoples Colony', 'Gulberg', 'D Ground', 'Jinnah Colony', 'Samanabad'] },
      { name: 'Rawalpindi', lat: 33.5651, lng: 73.0169, aliases: ['rawalpindi', 'pindi', 'راولپنڈی'], areas: ['Satellite Town', 'Bahria Town', 'DHA', 'Cantt', 'Chaklala', 'Westridge', 'Saddar'] },
      { name: 'Multan', lat: 30.1575, lng: 71.5249, aliases: ['multan', 'ملتان'], areas: ['Cantt', 'Gulgasht Colony', 'Bosan Road', 'Shah Rukn-e-Alam', 'Model Town'] },
      { name: 'Gujranwala', lat: 32.1877, lng: 74.1945, aliases: ['gujranwala', 'گوجرانوالہ'], areas: ['Satellite Town', 'Model Town', 'DC Colony', 'Wapda Town'] },
      { name: 'Sialkot', lat: 32.4945, lng: 74.5229, aliases: ['sialkot', 'سیالکوٹ'], areas: ['Cantt', 'Model Town', 'Paris Road', 'Hajipura'] },
      { name: 'Bahawalpur', lat: 29.3544, lng: 71.6911, aliases: ['bahawalpur', 'بہاولپور'], areas: ['Model Town', 'Satellite Town', 'Cantt', 'Shadab Colony'] },
      { name: 'Sargodha', lat: 32.0836, lng: 72.6711, aliases: ['sargodha', 'سرگودھا'], areas: ['Satellite Town', 'New Satellite Town', 'University Road'] },
      { name: 'Sheikhupura', lat: 31.7131, lng: 73.9783, aliases: ['sheikhupura', 'شیخوپورہ'], areas: ['Civil Lines', 'Housing Colony', 'Jinnah Park'] },
      { name: 'Kasur', lat: 31.1179, lng: 74.4422, aliases: ['kasur', 'قصور'], areas: ['Steel Bagh', 'Kot Murad Khan'] },
      { name: 'Okara', lat: 30.8138, lng: 73.4534, aliases: ['okara', 'اوکاڑہ'], areas: ['Model Town', 'Samanabad'] },
      { name: 'Sahiwal', lat: 30.6706, lng: 73.1064, aliases: ['sahiwal', 'ساہیوال'], areas: ['Farid Town', 'Tariq Bin Ziad Colony'] },
      { name: 'Jhang', lat: 31.2681, lng: 72.3181, aliases: ['jhang', 'جھنگ'], areas: ['Satellite Town', 'Civil Lines'] },
      { name: 'Rahim Yar Khan', lat: 28.4212, lng: 70.2989, aliases: ['rahim yar khan', 'ryk', 'رحیم یار خان'], areas: ['Model Town', 'Abbasia Town'] },
      { name: 'Dera Ghazi Khan', lat: 30.0561, lng: 70.6403, aliases: ['dera ghazi khan', 'dg khan', 'ڈیرہ غازی خان'], areas: ['Model Town', 'Civil Lines'] },
      { name: 'Gujrat', lat: 32.5742, lng: 74.0789, aliases: ['gujrat', 'گجرات'], areas: ['Model Town', 'Civil Lines', 'Shadman Colony'] },
      { name: 'Jhelum', lat: 32.9405, lng: 73.7276, aliases: ['jhelum', 'جہلم'], areas: ['Cantt', 'Civil Lines', 'Machine Mohalla'] },
      { name: 'Attock', lat: 33.766, lng: 72.3609, aliases: ['attock', 'اٹک'], areas: ['Cantt', 'People Colony'] },
      { name: 'Chakwal', lat: 32.9328, lng: 72.863, aliases: ['chakwal', 'چکوال'], areas: ['Civil Lines', 'Talagang Road'] },
    ],
  },
  {
    province: 'Sindh',
    aliases: ['sindh', 'سندھ'],
    cities: [
      { name: 'Karachi', lat: 24.8608, lng: 67.0011, aliases: ['karachi', 'کراچی'], areas: ['Gulshan-e-Iqbal', 'North Nazimabad', 'DHA', 'Clifton', 'PECHS', 'Bahadurabad', 'Gulistan-e-Johar', 'Malir', 'Korangi', 'Saddar', 'Nazimabad', 'FB Area', 'Scheme 33', 'Bahria Town'] },
      { name: 'Hyderabad', lat: 25.396, lng: 68.3578, aliases: ['hyderabad', 'حیدرآباد'], areas: ['Latifabad', 'Qasimabad', 'Hirabad', 'Cantt'] },
      { name: 'Sukkur', lat: 27.7244, lng: 68.8228, aliases: ['sukkur', 'سکھر'], areas: ['Military Road', 'New Pind', 'Barrage Colony'] },
      { name: 'Larkana', lat: 27.557, lng: 68.2028, aliases: ['larkana', 'لاڑکانہ'], areas: ['Civil Lines', 'Sachal Colony'] },
      { name: 'Mirpur Khas', lat: 25.5276, lng: 69.0126, aliases: ['mirpur khas', 'میرپور خاص'], areas: ['Satellite Town', 'Hirabad'] },
      { name: 'Nawabshah', lat: 26.2442, lng: 68.41, aliases: ['nawabshah', 'shaheed benazirabad', 'نوابشاہ'], areas: ['Housing Society', 'Sanghar Road'] },
      { name: 'Khairpur', lat: 27.5295, lng: 68.7592, aliases: ['khairpur', 'خیرپور'], areas: ['Civil Lines', 'Mall Road'] },
      { name: 'Jacobabad', lat: 28.2769, lng: 68.4514, aliases: ['jacobabad', 'جیکب آباد'], areas: ['Civil Lines', 'Quaid-e-Azam Road'] },
    ],
  },
  {
    province: 'Khyber Pakhtunkhwa',
    aliases: ['khyber pakhtunkhwa', 'kpk', 'خیبر پختونخوا'],
    cities: [
      { name: 'Peshawar', lat: 34.0151, lng: 71.5249, aliases: ['peshawar', 'پشاور'], areas: ['Hayatabad', 'University Town', 'Cantt', 'Saddar', 'Gulbahar', 'Ring Road'] },
      { name: 'Mardan', lat: 34.1989, lng: 72.0231, aliases: ['mardan', 'مردان'], areas: ['Cantt', 'Sheikh Maltoon Town', 'Par Hoti'] },
      { name: 'Mingora', lat: 34.7795, lng: 72.3602, aliases: ['mingora', 'swat', 'مینگورہ', 'سوات'], areas: ['Green Chowk', 'Saidu Sharif', 'Amankot'] },
      { name: 'Kohat', lat: 33.5869, lng: 71.4429, aliases: ['kohat', 'کوہاٹ'], areas: ['Cantt', 'KDA', 'Jungle Khel'] },
      { name: 'Dera Ismail Khan', lat: 31.8626, lng: 70.9019, aliases: ['dera ismail khan', 'di khan', 'ڈیرہ اسماعیل خان'], areas: ['Cantt', 'Circular Road'] },
      { name: 'Bannu', lat: 32.9889, lng: 70.6056, aliases: ['bannu', 'بنوں'], areas: ['Cantt', 'Township'] },
      { name: 'Charsadda', lat: 34.1453, lng: 71.7406, aliases: ['charsadda', 'چارسدہ'], areas: ['Mardan Road', 'Rajjar'] },
      { name: 'Mansehra', lat: 34.3306, lng: 73.1968, aliases: ['mansehra', 'مانسہرہ'], areas: ['City Centre', 'Shinkiari Road'] },
      { name: 'Abbottabad', lat: 34.1688, lng: 73.2215, aliases: ['abbottabad', 'ایبٹ آباد'], areas: ['Jinnahabad', 'Supply', 'Mandian', 'Cantt'] },
      { name: 'Haripur', lat: 33.9946, lng: 72.9106, aliases: ['haripur', 'ہری پور'], areas: ['Cantt', 'GT Road'] },
    ],
  },
  {
    province: 'Balochistan',
    aliases: ['balochistan', 'بلوچستان'],
    cities: [
      { name: 'Quetta', lat: 30.1798, lng: 66.975, aliases: ['quetta', 'کوئٹہ'], areas: ['Cantt', 'Satellite Town', 'Jinnah Town', 'Sariab Road', 'Brewery Road'] },
      { name: 'Gwadar', lat: 25.1216, lng: 62.3254, aliases: ['gwadar', 'گوادر'], areas: ['Marine Drive', 'New Town'] },
      { name: 'Turbat', lat: 26.0023, lng: 63.0544, aliases: ['turbat', 'تربت'], areas: ['City Centre', 'Absor'] },
      { name: 'Khuzdar', lat: 27.8, lng: 66.6167, aliases: ['khuzdar', 'خضدار'], areas: ['Civil Lines', 'Jinnah Road'] },
      { name: 'Sibi', lat: 29.543, lng: 67.8773, aliases: ['sibi', 'سبی'], areas: ['Cantt', 'Allahabad'] },
      { name: 'Zhob', lat: 31.3414, lng: 69.4496, aliases: ['zhob', 'ژوب'], areas: ['City Centre'] },
    ],
  },
  {
    province: 'Islamabad',
    aliases: ['islamabad', 'islamabad capital territory', 'ict', 'اسلام آباد'],
    cities: [
      { name: 'Islamabad', lat: 33.7294, lng: 73.0931, aliases: ['islamabad', 'اسلام آباد'], areas: ['F-6', 'F-7', 'F-8', 'F-10', 'F-11', 'G-9', 'G-10', 'G-11', 'G-13', 'I-8', 'I-10', 'E-11', 'Bahria Town', 'DHA', 'Bani Gala', 'Blue Area'] },
    ],
  },
  {
    province: 'Gilgit-Baltistan',
    aliases: ['gilgit-baltistan', 'gilgit baltistan', 'gb', 'گلگت بلتستان'],
    cities: [
      { name: 'Gilgit', lat: 35.9208, lng: 74.3144, aliases: ['gilgit', 'گلگت'], areas: ['Jutial', 'Danyore', 'Cantt'] },
      { name: 'Skardu', lat: 35.2971, lng: 75.6333, aliases: ['skardu', 'سکردو'], areas: ['Hussainabad', 'Cantt', 'Olding'] },
      { name: 'Hunza', lat: 36.3167, lng: 74.65, aliases: ['hunza', 'karimabad', 'ہنزہ'], areas: ['Karimabad', 'Aliabad'] },
    ],
  },
  {
    province: 'Azad Kashmir',
    aliases: ['azad kashmir', 'azad jammu and kashmir', 'ajk', 'آزاد کشمیر'],
    cities: [
      { name: 'Muzaffarabad', lat: 34.37, lng: 73.4711, aliases: ['muzaffarabad', 'مظفرآباد'], areas: ['Upper Plate', 'Lower Plate', 'Chella Bandi'] },
      { name: 'Mirpur', lat: 33.1478, lng: 73.7516, aliases: ['mirpur', 'میرپور'], areas: ['Sector F-1', 'Sector D-4', 'New Mirpur City'] },
      { name: 'Kotli', lat: 33.5158, lng: 73.9025, aliases: ['kotli', 'کوٹلی'], areas: ['City Centre', 'Gulhar Sharif'] },
      { name: 'Rawalakot', lat: 33.8588, lng: 73.7603, aliases: ['rawalakot', 'راولا کوٹ'], areas: ['City Centre', 'Dreak'] },
    ],
  },
]

export const PROVINCE_NAMES = PAKISTAN_LOCATIONS.map((entry) => entry.province)

const normalize = (value) => String(value || '').trim().toLowerCase()

export function findProvince(value) {
  const needle = normalize(value)
  if (!needle) return null
  return (
    PAKISTAN_LOCATIONS.find(
      (entry) => normalize(entry.province) === needle || entry.aliases.some((alias) => normalize(alias) === needle),
    ) || null
  )
}

export function citiesForProvince(province) {
  const entry = findProvince(province)
  if (entry) return entry.cities
  // No (known) province yet: suggest every major city; picking one fills
  // the province automatically.
  return PAKISTAN_LOCATIONS.flatMap((item) => item.cities)
}

export function findCity(value, province) {
  const needle = normalize(value)
  if (!needle) return null
  const pools = province && findProvince(province) ? [findProvince(province)] : PAKISTAN_LOCATIONS
  for (const entry of pools) {
    const city = entry.cities.find(
      (item) => normalize(item.name) === needle || item.aliases.some((alias) => normalize(alias) === needle),
    )
    if (city) return { province: entry.province, city }
  }
  return null
}

export function areasForCity(city, province) {
  const found = findCity(city, province)
  return found ? found.city.areas : []
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (degrees) => (degrees * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Nearest known city to GPS coordinates (reverse-geocode fallback). */
export function nearestCity(lat, lng) {
  let best = null
  for (const entry of PAKISTAN_LOCATIONS) {
    for (const city of entry.cities) {
      const distanceKm = haversineKm(lat, lng, city.lat, city.lng)
      if (!best || distanceKm < best.distanceKm) {
        best = { province: entry.province, city: city.name, distanceKm }
      }
    }
  }
  return best
}

/**
 * Map an OpenStreetMap Nominatim address to our Province/City/Area fields.
 * Returns null when nothing usable is present.
 */
export function locationFromNominatim(address) {
  if (!address || typeof address !== 'object') return null
  const stateRaw = address.state || address.region || ''
  const cityRaw =
    address.city || address.town || address.municipality || address.county || address.village || ''
  const areaRaw =
    address.suburb || address.neighbourhood || address.quarter || address.residential || ''

  const provinceEntry = findProvince(stateRaw)
  const cityMatch = findCity(cityRaw, provinceEntry?.province)
  const province = cityMatch?.province || provinceEntry?.province || stateRaw.trim()
  const city = cityMatch?.city.name || cityRaw.trim()
  if (!province && !city) return null
  return { province, city, area: areaRaw.trim() }
}
