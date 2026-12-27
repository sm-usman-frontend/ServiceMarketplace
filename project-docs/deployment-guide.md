# ServiceMarketplace — Deployment Guide (domain/hosting ready)

Live domain/hosting abhi nahi hai. Ye guide is liye tayyar hai ke jis din domain/hosting mile, sirf values bhar kar deploy ho jaye. Koi paid service is guide se activate nahi hoti.

## Values jo domain milte hi bharni hain
Backend `backend/.env` (`.env.production.example` se copy karke):
- `APP_URL=https://YOUR-DOMAIN` (asal domain, example.com nahi)
- `FRONTEND_URL=https://YOUR-DOMAIN`
- `CORS_ALLOWED_ORIGINS=https://YOUR-DOMAIN,https://localhost,capacitor://localhost`
- `SANCTUM_STATEFUL_DOMAINS=YOUR-DOMAIN`
- `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` (hosting panel se)
- `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS` (hosting ka free SMTP)
- `DEMO_OTP_ENABLED=false` (production mein lazmi off)
- `APP_KEY` — server par `php artisan key:generate` se bane gi, kabhi commit nahi karni

Frontend build se pehle `frontend/.env.production`:
- `VITE_API_BASE_URL=https://YOUR-DOMAIN/api/v1`

Android/iOS release build bhi yehi HTTPS API URL use kare gi. Release mein localhost/127.0.0.1 fallback nahi hoga.

## Option A — Shared hosting (cPanel type)
1. Domain ka document root `backend/public` par set karo (poora project root web par expose nahi karna).
2. MySQL database + user banao, values `backend/.env` mein bharo.
3. Code upload karo (Git deploy ya zip), `backend/` mein `composer install --no-dev --optimize-autoloader`.
4. `php artisan key:generate`, `php artisan migrate --force`, `php artisan storage:link`.
5. Frontend: local machine par `npm run build`, `frontend/dist` ka content domain ke web root (ya subdomain) mein rakho; API alag subdomain `api.YOUR-DOMAIN` par ho to CORS origin update karo.
6. Cron (har minute): `php /path/to/backend/artisan schedule:run`
7. Queue: shared hosting par database queue + cron se `php artisan queue:work --stop-when-empty` har 5 minute, ya supervisor agar available ho.
8. SSL: hosting ka free Let's Encrypt on karo, phir `APP_URL` https confirm karo aur HTTP→HTTPS redirect lagao.

## Option B — VPS
1. Nginx/Apache vhost document root `backend/public`, PHP 8.2+, MySQL/MariaDB.
2. Upar wale artisan steps + `php artisan config:cache route:cache view:cache`.
3. Queue worker supervisor/systemd se, scheduler cron har minute.
4. Certbot se free SSL, auto-renew check.

## Deploy ke baad verification
- `https://YOUR-DOMAIN/api/v1/health` OK jawab de
- Website login/search kaam kare, CORS error na ho
- Android release APK naye HTTPS API se data laye
- Demo OTP production par kaam na kare (off confirm)
- `APP_DEBUG=false` confirm

## SEO / PWA production notes
- Sitemap/robots ke URLs `APP_URL` se banein, hardcoded example.com nahi.
- PWA manifest naam/icons `frontend/public/` se; service worker private API responses cache na kare.

## Android/iOS release signing (documented, keystore repo se bahar)
- Release keystore (`.jks`/`.keystore`) kabhi repo mein commit nahi karna — `.gitignore`
  `*.apk`, `*.aab`, `*.jks`, `*.keystore`, `keystore.properties`, `google-services.json`
  sab ignore karta hai. Keystore apne PC/password manager mein backup rakho; kho gaya to
  Play Store par wohi app update nahi ho sakegi.
- Signing values gradle properties / environment variables se do (storeFile path,
  storePassword, keyAlias, keyPassword) — `build.gradle` mein hardcode nahi.
- Release build hamesha HTTPS API URL (`VITE_API_BASE_URL=https://YOUR-DOMAIN/api/v1`)
  se bane; localhost/127.0.0.1 fallback release mein nahi hona chahiye.
- iOS: signing certificate + provisioning profile Apple Developer account se; free
  personal-team build sirf apne device testing ke liye hota hai.
- CORS mein Capacitor origins lazmi rakho: Android `https://localhost`,
  iOS `capacitor://localhost` (backend `CORS_ALLOWED_ORIGINS` mein pehle se template hai).

## Backend v1.02 hosting notes
- `CORS_ALLOWED_ORIGINS` env-driven hai; khaali ho to sirf local-dev origins allow hote hain.
- Demo OTP sirf `DEMO_OTP_ENABLED=true` + `APP_ENV=local|testing` par response mein aata
  hai; production mein kabhi nahi (test se verified).
- `/robots.txt` aur `/sitemap.xml` dynamic hain: sitemap links `FRONTEND_URL` se,
  robots ka Sitemap line `APP_URL` se banta hai — domain milte hi values bharna kaafi hai.
