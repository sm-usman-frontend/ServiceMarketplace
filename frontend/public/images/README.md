# Dummy images (replaceable from backend/hosting)

These are placeholder images so the UI looks complete before real artwork
exists. They are plain static files served from `frontend/public/images/`,
so they can be replaced later **without any code change** — from the
backend/hosting side, just overwrite the file keeping the same name:

- `logo.svg` — app logo (header, splash, favicon, PWA icon, "All Services" card)
- `categories/plumber.svg`
- `categories/electrician.svg`
- `categories/ac-technician.svg`
- `categories/carpenter.svg`
- `categories/painter.svg`
- `categories/house-cleaner.svg`
- `categories/cctv-installer.svg`
- `categories/solar-installer.svg`

Category-to-image mapping lives in `frontend/src/data/serviceCatalog.js`
(`categoryImage()`); categories without their own dummy image reuse the
closest one above. To give another category its own image, add
`categories/<category-slug>.svg` here and point its entry in
`serviceCatalog.js` at it. Keep the same aspect ratio (roughly 8:5 for
category images, square for the logo) so cards do not jump.
