/**
 * Fallback service catalog + dummy images.
 *
 * The live list comes from GET /categories; this catalog is used when the API
 * is unreachable (so search/voice still work) and to attach an image and
 * voice aliases to each category slug.
 *
 * Dummy images live in frontend/public/images/ (logo.svg and
 * categories/*.svg). They are plain static files: to replace them later —
 * from the backend/hosting side — just overwrite the file with the same
 * name, no code change needed. See public/images/README.md.
 */

import { currentServerAddress } from '../services/api.js'

export const LOGO_SRC = '/images/logo.svg'

/** Backend storage image ko phone/web dono par sahi address se kholo. */
export function resolveImageUrl(url) {
  if (!url) return url
  if (url.startsWith('/storage/') && currentServerAddress) return `${currentServerAddress}${url}`
  return url
}

const img = (name) => `/images/categories/${name}.svg`

export const FALLBACK_CATEGORIES = [
  { slug: 'plumber', name: 'Plumber', ur: 'پلمبر', roman: 'Plumber', image: img('plumber'), aliases: ['plumber', 'plumbing', 'nalkay wala', 'nalka wala', 'nal wala', 'nalkay', 'nalka', 'nal', 'pipe wala', 'pipe leak', 'leakage', 'tanki', 'پلمبر', 'نلکے والا', 'نلکا', 'نل', 'پائپ'] },
  { slug: 'electrician', name: 'Electrician', ur: 'الیکٹریشن', roman: 'Electrician', image: img('electrician'), aliases: ['electrician', 'bijli wala', 'bijli', 'electrical', 'wiring', 'fan wala', 'الیکٹریشن', 'بجلی والا', 'بجلی'] },
  { slug: 'carpenter', name: 'Carpenter', ur: 'بڑھئی', roman: 'Carpenter', image: img('carpenter'), aliases: ['carpenter', 'lakri wala', 'lakdi wala', 'lakri', 'furniture wala', 'بڑھئی', 'لکڑی والا'] },
  { slug: 'painter', name: 'Painter', ur: 'پینٹر', roman: 'Painter', image: img('painter'), aliases: ['painter', 'paint wala', 'rang wala', 'paint', 'rang rogan', 'پینٹر', 'رنگ والا', 'پینٹ'] },
  { slug: 'mason', name: 'Mason', ur: 'مستری', roman: 'Mason / Mistri', image: img('mason'), aliases: ['mason', 'mistri', 'raaj mistri', 'مستری', 'راج مستری'] },
  { slug: 'construction-labour', name: 'Construction Labour', ur: 'تعمیراتی مزدور', roman: 'Construction Labour', image: img('construction-labour'), aliases: ['construction labour', 'mazdoor', 'labour', 'مزدور'] },
  { slug: 'tile-fixer', name: 'Tile Fixer', ur: 'ٹائل فکسر', roman: 'Tile Fixer', image: img('tile-fixer'), aliases: ['tile fixer', 'tile wala', 'tiles', 'ٹائل والا'] },
  { slug: 'marble-worker', name: 'Marble Worker', ur: 'ماربل ورکر', roman: 'Marble Worker', image: img('marble-worker'), aliases: ['marble worker', 'marble wala', 'marble', 'ماربل والا'] },
  { slug: 'steel-fabricator', name: 'Steel Fabricator', ur: 'اسٹیل فیبریکیٹر', roman: 'Steel Fabricator', image: img('steel-fabricator'), aliases: ['steel fabricator', 'steel wala', 'gate wala', 'grill wala'] },
  { slug: 'welder', name: 'Welder', ur: 'ویلڈر', roman: 'Welder', image: img('welder'), aliases: ['welder', 'welding wala', 'welding', 'ویلڈر', 'ویلڈنگ'] },
  { slug: 'aluminium-worker', name: 'Aluminium Worker', ur: 'ایلومینیم ورکر', roman: 'Aluminium Worker', image: img('aluminium-worker'), aliases: ['aluminium worker', 'aluminum', 'aluminium wala'] },
  { slug: 'glass-worker', name: 'Glass Worker', ur: 'شیشہ ورکر', roman: 'Glass Worker', image: img('glass-worker'), aliases: ['glass worker', 'sheesha wala', 'glass wala', 'شیشے والا'] },
  { slug: 'doorwindow-repair', name: 'Door/Window Repair', ur: 'دروازہ/کھڑکی مرمت', roman: 'Door/Window Repair', image: img('doorwindow-repair'), aliases: ['door repair', 'window repair', 'darwaza wala', 'khidki wala', 'دروازہ', 'کھڑکی'] },
  { slug: 'ac-technician', name: 'AC Technician', ur: 'اے سی ٹیکنیشن', roman: 'AC Technician', image: img('ac-technician'), aliases: ['ac technician', 'ac wala', 'ac repair', 'air conditioner', 'ac service', 'ac', 'اے سی والا', 'اے سی'] },
  { slug: 'refrigerator-repair', name: 'Refrigerator Repair', ur: 'فریج مرمت', roman: 'Fridge Repair', image: img('refrigerator-repair'), aliases: ['refrigerator repair', 'fridge wala', 'fridge repair', 'fridge', 'فریج والا', 'فریج'] },
  { slug: 'washing-machine-repair', name: 'Washing Machine Repair', ur: 'واشنگ مشین مرمت', roman: 'Washing Machine Repair', image: img('washing-machine-repair'), aliases: ['washing machine repair', 'washing machine wala', 'washing machine', 'واشنگ مشین'] },
  { slug: 'solar-installer', name: 'Solar Installer', ur: 'سولر انسٹالر', roman: 'Solar Installer', image: img('solar-installer'), aliases: ['solar installer', 'solar wala', 'solar panel', 'solar', 'سولر والا', 'سولر'] },
  { slug: 'cctv-installer', name: 'CCTV Installer', ur: 'سی سی ٹی وی انسٹالر', roman: 'CCTV Installer', image: img('cctv-installer'), aliases: ['cctv installer', 'cctv wala', 'camera wala', 'cctv', 'security camera', 'سی سی ٹی وی', 'کیمرے والا'] },
  { slug: 'internetnetworking-technician', name: 'Internet/Networking Technician', ur: 'انٹرنیٹ/نیٹ ورکنگ ٹیکنیشن', roman: 'Internet Technician', image: img('internetnetworking-technician'), aliases: ['internet technician', 'networking', 'wifi wala', 'internet wala', 'انٹرنیٹ والا'] },
  { slug: 'generator-repair', name: 'Generator Repair', ur: 'جنریٹر مرمت', roman: 'Generator Repair', image: img('generator-repair'), aliases: ['generator repair', 'generator wala', 'generator', 'جنریٹر والا', 'جنریٹر'] },
  { slug: 'water-pump-repair', name: 'Water Pump Repair', ur: 'واٹر پمپ مرمت', roman: 'Water Pump Repair', image: img('water-pump-repair'), aliases: ['water pump repair', 'motor wala', 'pump wala', 'water pump', 'موٹر والا', 'پمپ'] },
  { slug: 'water-tank-cleaning', name: 'Water Tank Cleaning', ur: 'پانی کی ٹینکی صفائی', roman: 'Water Tank Cleaning', image: img('water-tank-cleaning'), aliases: ['water tank cleaning', 'tanki saaf', 'tank cleaning', 'ٹینکی صفائی'] },
  { slug: 'house-cleaner', name: 'House Cleaner', ur: 'گھر کی صفائی', roman: 'House Cleaner', image: img('house-cleaner'), aliases: ['house cleaner', 'cleaner', 'safai wala', 'safai wali', 'cleaning', 'saaf', 'صفائی والا', 'صفائی والی', 'صفائی'] },
  { slug: 'deep-cleaner', name: 'Deep Cleaner', ur: 'ڈیپ کلینر', roman: 'Deep Cleaner', image: img('deep-cleaner'), aliases: ['deep cleaner', 'deep cleaning', 'ڈیپ کلیننگ'] },
  { slug: 'pest-control', name: 'Pest Control', ur: 'کیڑے مار سروس', roman: 'Pest Control', image: img('pest-control'), aliases: ['pest control', 'keere maar', 'spray wala', 'deemak', 'دیمک', 'اسپرے والا'] },
  { slug: 'gardener', name: 'Gardener', ur: 'مالی', roman: 'Gardener / Mali', image: img('gardener'), aliases: ['gardener', 'mali', 'baghban', 'مالی', 'باغبان'] },
  { slug: 'landscaper', name: 'Landscaper', ur: 'لینڈ اسکیپر', roman: 'Landscaper', image: img('landscaper'), aliases: ['landscaper', 'landscaping'] },
  { slug: 'furniture-repair', name: 'Furniture Repair', ur: 'فرنیچر مرمت', roman: 'Furniture Repair', image: img('furniture-repair'), aliases: ['furniture repair', 'furniture wala', 'sofa wala', 'فرنیچر والا'] },
  { slug: 'appliance-repair', name: 'Appliance Repair', ur: 'گھریلو آلات مرمت', roman: 'Appliance Repair', image: img('appliance-repair'), aliases: ['appliance repair', 'mistri wala', 'repair wala'] },
  { slug: 'home-renovation', name: 'Home Renovation', ur: 'گھر کی تزئین و آرائش', roman: 'Home Renovation', image: img('home-renovation'), aliases: ['home renovation', 'renovation', 'ghar banana', 'تعمیر'] },
  { slug: 'roofer', name: 'Roofer', ur: 'چھت ورکر', roman: 'Roofer', image: img('roofer'), aliases: ['roofer', 'chhat wala', 'roof repair', 'چھت والا'] },
  { slug: 'waterproofing', name: 'Waterproofing', ur: 'واٹر پروفنگ', roman: 'Waterproofing', image: img('waterproofing'), aliases: ['waterproofing', 'seelan', 'سیم', 'سیلن'] },
  { slug: 'kitchen-installer', name: 'Kitchen Installer', ur: 'کچن انسٹالر', roman: 'Kitchen Installer', image: img('kitchen-installer'), aliases: ['kitchen installer', 'kitchen wala', 'کچن والا'] },
  { slug: 'bathroom-renovation', name: 'Bathroom Renovation', ur: 'باتھ روم تزئین', roman: 'Bathroom Renovation', image: img('bathroom-renovation'), aliases: ['bathroom renovation', 'bathroom wala', 'باتھ روم'] },
  { slug: 'popceiling-worker', name: 'POP/Ceiling Worker', ur: 'پی او پی/سیلنگ ورکر', roman: 'POP/Ceiling Worker', image: img('popceiling-worker'), aliases: ['pop ceiling', 'ceiling wala', 'false ceiling', 'سیلنگ والا'] },
  { slug: 'labourhelper', name: 'Labour/Helper', ur: 'مزدور/ہیلپر', roman: 'Labour/Helper', image: img('labourhelper'), aliases: ['labour helper', 'helper', 'mazdoor', 'ہیلپر'] },
  { slug: 'loadingshifting', name: 'Loading/Shifting', ur: 'لوڈنگ/شفٹنگ', roman: 'Loading/Shifting', image: img('loadingshifting'), aliases: ['loading shifting', 'shifting wala', 'samaan uthana', 'شفٹنگ والا'] },
  { slug: 'general-home-maintenance', name: 'General Home Maintenance', ur: 'عام گھریلو دیکھ بھال', roman: 'Home Maintenance', image: img('general-home-maintenance'), aliases: ['home maintenance', 'maintenance wala', 'ghar ka kaam'] },
  { slug: "steel-fixer", name: "Steel Fixer", ur: "اسٹیل فکسر", roman: "Steel Fixer", image: img('steel-fixer'), aliases: ["steel fixer", "sariya wala", "sariya", "سریا والا"] },
  { slug: "packers-and-movers", name: "Packers and Movers", ur: "پیکرز اینڈ موورز", roman: "Packers and Movers", image: img('packers-and-movers'), aliases: ["packers movers", "packers", "movers", "ghar shifting", "samaan shifting"] },
  { slug: "mechanic", name: "Mechanic", ur: "مکینک", roman: "Mechanic", image: img('mechanic'), aliases: ["mechanic", "mistri mechanic", "مکینک"] },
  { slug: "car-mechanic", name: "Car Mechanic", ur: "کار مکینک", roman: "Car Mechanic", image: img('car-mechanic'), aliases: ["car mechanic", "gari wala", "car wala", "گاڑی والا", "کار مکینک"] },
  { slug: "motorcycle-mechanic", name: "Motorcycle Mechanic", ur: "موٹر سائیکل مکینک", roman: "Motorcycle Mechanic", image: img('motorcycle-mechanic'), aliases: ["motorcycle mechanic", "bike mechanic", "motorcycle wala", "موٹر سائیکل مکینک"] },
  { slug: "driver", name: "Driver", ur: "ڈرائیور", roman: "Driver", image: img('driver'), aliases: ["driver", "ڈرائیور"] },
  { slug: "cook", name: "Cook", ur: "باورچی", roman: "Cook / Bawarchi", image: img('cook'), aliases: ["cook", "bawarchi", "khana pakane wala", "باورچی"] },
  { slug: "home-chef", name: "Home Chef", ur: "گھریلو شیف", roman: "Home Chef", image: img('home-chef'), aliases: ["home chef", "chef", "شیف"] },
  { slug: "tailor", name: "Tailor", ur: "درزی", roman: "Tailor / Darzi", image: img('tailor'), aliases: ["tailor", "darzi", "kapre silai", "درزی"] },
  { slug: "barber", name: "Barber", ur: "حجام", roman: "Barber / Hajjam", image: img('barber'), aliases: ["barber", "hajjam", "nai", "baal katwana", "حجام", "نائی"] },
  { slug: "beautician", name: "Beautician", ur: "بیوٹیشن", roman: "Beautician", image: img('beautician'), aliases: ["beautician", "parlour wali", "makeup wali", "بیوٹیشن"] },
  { slug: "tutor", name: "Tutor", ur: "استاد/ٹیوٹر", roman: "Tutor", image: img('tutor'), aliases: ["tutor", "teacher", "ustad", "parhana", "استاد", "ٹیوٹر"] },
  { slug: "mobile-repair", name: "Mobile Repair", ur: "موبائل مرمت", roman: "Mobile Repair", image: img('mobile-repair'), aliases: ["mobile repair", "mobile wala", "phone repair", "موبائل والا"] },
  { slug: "computer-repair", name: "Computer Repair", ur: "کمپیوٹر مرمت", roman: "Computer Repair", image: img('computer-repair'), aliases: ["computer repair", "computer wala", "laptop repair", "کمپیوٹر والا"] },
  { slug: "it-support", name: "IT Support", ur: "آئی ٹی سپورٹ", roman: "IT Support", image: img('it-support'), aliases: ["it support", "it wala", "network wala"] },
  { slug: "event-decorator", name: "Event Decorator", ur: "ایونٹ ڈیکوریٹر", roman: "Event Decorator", image: img('event-decorator'), aliases: ["event decorator", "decorator", "decoration wala", "shadi decoration", "ڈیکوریٹر"] },
  { slug: "caterer", name: "Caterer", ur: "کیٹرر", roman: "Caterer", image: img('caterer'), aliases: ["caterer", "catering", "deg wala", "کیٹرر"] },
  { slug: "photographer", name: "Photographer", ur: "فوٹوگرافر", roman: "Photographer", image: img('photographer'), aliases: ["photographer", "camera man", "tasveer wala", "فوٹوگرافر"] },
  { slug: "security-guard", name: "Security Guard", ur: "سیکیورٹی گارڈ", roman: "Security Guard", image: img('security-guard'), aliases: ["security guard", "guard", "chowkidar", "چوکیدار"] },
  { slug: "house-maid", name: "House Maid", ur: "گھریلو ملازمہ", roman: "House Maid", image: img('house-maid'), aliases: ["house maid", "maid", "kaam wali", "ghar kaam wali", "ملازمہ"] },
  { slug: "babysitter", name: "Babysitter", ur: "بچوں کی دیکھ بھال", roman: "Babysitter", image: img('babysitter'), aliases: ["babysitter", "bachon wali", "بچوں کی دیکھ بھال"] },
  { slug: "elder-care", name: "Elder Care", ur: "بزرگوں کی دیکھ بھال", roman: "Elder Care", image: img('elder-care'), aliases: ["elder care", "buzurgon ki dekh bhal", "بزرگوں کی دیکھ بھال"] },
  { slug: "plaster-worker", name: "Plaster Worker", ur: "پلستر ورکر", roman: "Plaster Worker", image: img('plaster-worker'), aliases: ["plaster worker", "plaster wala", "پلستر والا"] },
  { slug: "shuttering-carpenter", name: "Shuttering Carpenter", ur: "شٹرنگ بڑھئی", roman: "Shuttering Carpenter", image: img('shuttering-carpenter'), aliases: ["shuttering carpenter", "shuttering wala"] },
  { slug: "scaffolding-worker", name: "Scaffolding Worker", ur: "سکیفولڈنگ ورکر", roman: "Scaffolding Worker", image: img('scaffolding-worker'), aliases: ["scaffolding worker", "scaffolding wala"] },
  { slug: "crane-operator", name: "Crane Operator", ur: "کرین آپریٹر", roman: "Crane Operator", image: img('crane-operator'), aliases: ["crane operator", "crane wala", "کرین والا"] },
  { slug: "excavator-operator", name: "Excavator Operator", ur: "ایکسکیویٹر آپریٹر", roman: "Excavator Operator", image: img('excavator-operator'), aliases: ["excavator operator", "excavator wala"] },
  { slug: "borewell-drilling", name: "Borewell Drilling", ur: "بور ویل ڈرلنگ", roman: "Borewell Drilling", image: img('borewell-drilling'), aliases: ["borewell", "bore wala", "boring wala", "بور والا"] },
  { slug: "gas-pipeline-technician", name: "Gas Pipeline Technician", ur: "گیس پائپ لائن ٹیکنیشن", roman: "Gas Pipeline Technician", image: img('gas-pipeline-technician'), aliases: ["gas pipeline", "gas wala", "گیس والا"] },
  { slug: "lift-technician", name: "Lift Technician", ur: "لفٹ ٹیکنیشن", roman: "Lift Technician", image: img('lift-technician'), aliases: ["lift technician", "lift wala", "لفٹ والا"] },
  { slug: "fire-safety-technician", name: "Fire Safety Technician", ur: "فائر سیفٹی ٹیکنیشن", roman: "Fire Safety Technician", image: img('fire-safety-technician'), aliases: ["fire safety", "fire extinguisher"] },
  { slug: "sign-board-maker", name: "Sign Board Maker", ur: "سائن بورڈ میکر", roman: "Sign Board Maker", image: img('sign-board-maker'), aliases: ["sign board", "board wala", "سائن بورڈ"] },
  { slug: "printing-services", name: "Printing Services", ur: "پرنٹنگ سروسز", roman: "Printing Services", image: img('printing-services'), aliases: ["printing", "print wala", "پرنٹنگ"] },
  { slug: "laundry-services", name: "Laundry Services", ur: "لانڈری سروسز", roman: "Laundry Services", image: img('laundry-services'), aliases: ["laundry", "dhobi", "kapre dhona", "دھوبی"] },
  { slug: 'other-services', name: 'Other Services', ur: 'دیگر خدمات', roman: 'Other Services', image: img('other-services'), aliases: ['other services', 'other'] },
]

const bySlug = new Map(FALLBACK_CATEGORIES.map((category) => [category.slug, category]))

export function catalogEntry(slug) {
  return bySlug.get(String(slug || '').toLowerCase()) || null
}

/** Dummy image for a category slug or display name (backend-replaceable file). */
export function categoryImage(slugOrName, customImageUrl) {
  // Super Admin ki set ki hui image pehle, warna default category file.
  if (customImageUrl) return resolveImageUrl(customImageUrl)
  const key = String(slugOrName || '').toLowerCase().trim()
  const direct = bySlug.get(key)
  if (direct) return direct.image
  const byName = FALLBACK_CATEGORIES.find(
    (category) =>
      category.name.toLowerCase() === key ||
      category.ur === slugOrName ||
      category.roman.toLowerCase() === key,
  )
  if (byName) return byName.image
  const keyword = FALLBACK_CATEGORIES.find((category) =>
    category.aliases.some((alias) => alias.length > 2 && key.includes(alias)),
  )
  return keyword ? keyword.image : LOGO_SRC
}

export function localizedCategoryName(category, language) {
  if (!category) return ''
  const entry = catalogEntry(category.slug)
  if (language === 'ur') return category.name && /[\u0600-\u06FF]/.test(category.name) ? category.name : entry?.ur || category.name
  if (language === 'roman') return entry?.roman || category.name
  return entry?.name || category.name
}
