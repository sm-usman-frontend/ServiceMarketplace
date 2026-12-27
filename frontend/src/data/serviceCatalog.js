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

export const LOGO_SRC = '/images/logo.svg'

const img = (name) => `/images/categories/${name}.svg`

export const FALLBACK_CATEGORIES = [
  { slug: 'plumber', name: 'Plumber', ur: 'پلمبر', roman: 'Plumber', image: img('plumber'), aliases: ['plumber', 'plumbing', 'nalkay wala', 'nalka wala', 'nal wala', 'nalkay', 'nalka', 'nal', 'pipe wala', 'pipe leak', 'leakage', 'tanki', 'پلمبر', 'نلکے والا', 'نلکا', 'نل', 'پائپ'] },
  { slug: 'electrician', name: 'Electrician', ur: 'الیکٹریشن', roman: 'Electrician', image: img('electrician'), aliases: ['electrician', 'bijli wala', 'bijli', 'electrical', 'wiring', 'fan wala', 'الیکٹریشن', 'بجلی والا', 'بجلی'] },
  { slug: 'carpenter', name: 'Carpenter', ur: 'بڑھئی', roman: 'Carpenter', image: img('carpenter'), aliases: ['carpenter', 'lakri wala', 'lakdi wala', 'lakri', 'furniture wala', 'بڑھئی', 'لکڑی والا'] },
  { slug: 'painter', name: 'Painter', ur: 'پینٹر', roman: 'Painter', image: img('painter'), aliases: ['painter', 'paint wala', 'rang wala', 'paint', 'rang rogan', 'پینٹر', 'رنگ والا', 'پینٹ'] },
  { slug: 'mason', name: 'Mason', ur: 'مستری', roman: 'Mason / Mistri', image: img('carpenter'), aliases: ['mason', 'mistri', 'raaj mistri', 'مستری', 'راج مستری'] },
  { slug: 'construction-labour', name: 'Construction Labour', ur: 'تعمیراتی مزدور', roman: 'Construction Labour', image: img('carpenter'), aliases: ['construction labour', 'mazdoor', 'labour', 'مزدور'] },
  { slug: 'tile-fixer', name: 'Tile Fixer', ur: 'ٹائل فکسر', roman: 'Tile Fixer', image: img('painter'), aliases: ['tile fixer', 'tile wala', 'tiles', 'ٹائل والا'] },
  { slug: 'marble-worker', name: 'Marble Worker', ur: 'ماربل ورکر', roman: 'Marble Worker', image: img('painter'), aliases: ['marble worker', 'marble wala', 'marble', 'ماربل والا'] },
  { slug: 'steel-fabricator', name: 'Steel Fabricator', ur: 'اسٹیل فیبریکیٹر', roman: 'Steel Fabricator', image: img('cctv-installer'), aliases: ['steel fabricator', 'steel wala', 'gate wala', 'grill wala'] },
  { slug: 'welder', name: 'Welder', ur: 'ویلڈر', roman: 'Welder', image: img('cctv-installer'), aliases: ['welder', 'welding wala', 'welding', 'ویلڈر', 'ویلڈنگ'] },
  { slug: 'aluminium-worker', name: 'Aluminium Worker', ur: 'ایلومینیم ورکر', roman: 'Aluminium Worker', image: img('cctv-installer'), aliases: ['aluminium worker', 'aluminum', 'aluminium wala'] },
  { slug: 'glass-worker', name: 'Glass Worker', ur: 'شیشہ ورکر', roman: 'Glass Worker', image: img('cctv-installer'), aliases: ['glass worker', 'sheesha wala', 'glass wala', 'شیشے والا'] },
  { slug: 'door-window-repair', name: 'Door/Window Repair', ur: 'دروازہ/کھڑکی مرمت', roman: 'Door/Window Repair', image: img('carpenter'), aliases: ['door repair', 'window repair', 'darwaza wala', 'khidki wala', 'دروازہ', 'کھڑکی'] },
  { slug: 'ac-technician', name: 'AC Technician', ur: 'اے سی ٹیکنیشن', roman: 'AC Technician', image: img('ac-technician'), aliases: ['ac technician', 'ac wala', 'ac repair', 'air conditioner', 'ac service', 'ac', 'اے سی والا', 'اے سی'] },
  { slug: 'refrigerator-repair', name: 'Refrigerator Repair', ur: 'فریج مرمت', roman: 'Fridge Repair', image: img('ac-technician'), aliases: ['refrigerator repair', 'fridge wala', 'fridge repair', 'fridge', 'فریج والا', 'فریج'] },
  { slug: 'washing-machine-repair', name: 'Washing Machine Repair', ur: 'واشنگ مشین مرمت', roman: 'Washing Machine Repair', image: img('ac-technician'), aliases: ['washing machine repair', 'washing machine wala', 'washing machine', 'واشنگ مشین'] },
  { slug: 'solar-installer', name: 'Solar Installer', ur: 'سولر انسٹالر', roman: 'Solar Installer', image: img('solar-installer'), aliases: ['solar installer', 'solar wala', 'solar panel', 'solar', 'سولر والا', 'سولر'] },
  { slug: 'cctv-installer', name: 'CCTV Installer', ur: 'سی سی ٹی وی انسٹالر', roman: 'CCTV Installer', image: img('cctv-installer'), aliases: ['cctv installer', 'cctv wala', 'camera wala', 'cctv', 'security camera', 'سی سی ٹی وی', 'کیمرے والا'] },
  { slug: 'internet-networking-technician', name: 'Internet/Networking Technician', ur: 'انٹرنیٹ/نیٹ ورکنگ ٹیکنیشن', roman: 'Internet Technician', image: img('cctv-installer'), aliases: ['internet technician', 'networking', 'wifi wala', 'internet wala', 'انٹرنیٹ والا'] },
  { slug: 'generator-repair', name: 'Generator Repair', ur: 'جنریٹر مرمت', roman: 'Generator Repair', image: img('electrician'), aliases: ['generator repair', 'generator wala', 'generator', 'جنریٹر والا', 'جنریٹر'] },
  { slug: 'water-pump-repair', name: 'Water Pump Repair', ur: 'واٹر پمپ مرمت', roman: 'Water Pump Repair', image: img('plumber'), aliases: ['water pump repair', 'motor wala', 'pump wala', 'water pump', 'موٹر والا', 'پمپ'] },
  { slug: 'water-tank-cleaning', name: 'Water Tank Cleaning', ur: 'پانی کی ٹینکی صفائی', roman: 'Water Tank Cleaning', image: img('house-cleaner'), aliases: ['water tank cleaning', 'tanki saaf', 'tank cleaning', 'ٹینکی صفائی'] },
  { slug: 'house-cleaner', name: 'House Cleaner', ur: 'گھر کی صفائی', roman: 'House Cleaner', image: img('house-cleaner'), aliases: ['house cleaner', 'cleaner', 'safai wala', 'safai wali', 'cleaning', 'saaf', 'صفائی والا', 'صفائی والی', 'صفائی'] },
  { slug: 'deep-cleaner', name: 'Deep Cleaner', ur: 'ڈیپ کلینر', roman: 'Deep Cleaner', image: img('house-cleaner'), aliases: ['deep cleaner', 'deep cleaning', 'ڈیپ کلیننگ'] },
  { slug: 'pest-control', name: 'Pest Control', ur: 'کیڑے مار سروس', roman: 'Pest Control', image: img('house-cleaner'), aliases: ['pest control', 'keere maar', 'spray wala', 'deemak', 'دیمک', 'اسپرے والا'] },
  { slug: 'gardener', name: 'Gardener', ur: 'مالی', roman: 'Gardener / Mali', image: img('house-cleaner'), aliases: ['gardener', 'mali', 'baghban', 'مالی', 'باغبان'] },
  { slug: 'landscaper', name: 'Landscaper', ur: 'لینڈ اسکیپر', roman: 'Landscaper', image: img('house-cleaner'), aliases: ['landscaper', 'landscaping'] },
  { slug: 'furniture-repair', name: 'Furniture Repair', ur: 'فرنیچر مرمت', roman: 'Furniture Repair', image: img('carpenter'), aliases: ['furniture repair', 'furniture wala', 'sofa wala', 'فرنیچر والا'] },
  { slug: 'appliance-repair', name: 'Appliance Repair', ur: 'گھریلو آلات مرمت', roman: 'Appliance Repair', image: img('ac-technician'), aliases: ['appliance repair', 'mistri wala', 'repair wala'] },
  { slug: 'home-renovation', name: 'Home Renovation', ur: 'گھر کی تزئین و آرائش', roman: 'Home Renovation', image: img('painter'), aliases: ['home renovation', 'renovation', 'ghar banana', 'تعمیر'] },
  { slug: 'roofer', name: 'Roofer', ur: 'چھت ورکر', roman: 'Roofer', image: img('carpenter'), aliases: ['roofer', 'chhat wala', 'roof repair', 'چھت والا'] },
  { slug: 'waterproofing', name: 'Waterproofing', ur: 'واٹر پروفنگ', roman: 'Waterproofing', image: img('painter'), aliases: ['waterproofing', 'seelan', 'سیم', 'سیلن'] },
  { slug: 'kitchen-installer', name: 'Kitchen Installer', ur: 'کچن انسٹالر', roman: 'Kitchen Installer', image: img('carpenter'), aliases: ['kitchen installer', 'kitchen wala', 'کچن والا'] },
  { slug: 'bathroom-renovation', name: 'Bathroom Renovation', ur: 'باتھ روم تزئین', roman: 'Bathroom Renovation', image: img('plumber'), aliases: ['bathroom renovation', 'bathroom wala', 'باتھ روم'] },
  { slug: 'pop-ceiling-worker', name: 'POP/Ceiling Worker', ur: 'پی او پی/سیلنگ ورکر', roman: 'POP/Ceiling Worker', image: img('painter'), aliases: ['pop ceiling', 'ceiling wala', 'false ceiling', 'سیلنگ والا'] },
  { slug: 'labour-helper', name: 'Labour/Helper', ur: 'مزدور/ہیلپر', roman: 'Labour/Helper', image: img('carpenter'), aliases: ['labour helper', 'helper', 'mazdoor', 'ہیلپر'] },
  { slug: 'loading-shifting', name: 'Loading/Shifting', ur: 'لوڈنگ/شفٹنگ', roman: 'Loading/Shifting', image: img('carpenter'), aliases: ['loading shifting', 'shifting wala', 'samaan uthana', 'شفٹنگ والا'] },
  { slug: 'general-home-maintenance', name: 'General Home Maintenance', ur: 'عام گھریلو دیکھ بھال', roman: 'Home Maintenance', image: img('electrician'), aliases: ['home maintenance', 'maintenance wala', 'ghar ka kaam'] },
  { slug: 'other-services', name: 'Other Services', ur: 'دیگر خدمات', roman: 'Other Services', image: LOGO_SRC, aliases: ['other services', 'other'] },
]

const bySlug = new Map(FALLBACK_CATEGORIES.map((category) => [category.slug, category]))

export function catalogEntry(slug) {
  return bySlug.get(String(slug || '').toLowerCase()) || null
}

/** Dummy image for a category slug or display name (backend-replaceable file). */
export function categoryImage(slugOrName) {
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
