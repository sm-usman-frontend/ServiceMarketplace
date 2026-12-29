# Development Progress

- [x] Environment and toolchain inspection
- [x] Laravel backend scaffold
- [x] React/Vite frontend scaffold
- [x] MariaDB database and migration foundation
- [x] Sanctum API authentication
- [x] Roles and category seeders
- [x] Health, category, provider, auth, and service-request API foundations
- [x] Trilingual React shell with RTL support
- [x] API connectivity and frontend production build
- [x] Provider application/admin moderation API
- [x] Demo OTP send/verify API with expiry and attempt limits
- [x] Admin dashboard API and frontend view
- [x] Reviews eligibility/moderation API
- [x] Contractor inquiry UI and API
- [x] Office Coming Soon page
- [x] PWA manifest, offline fallback and service worker
- [x] Provider skills, service areas, availability and documents schema
- [x] Subcategory translation API
- [x] Review provider response and moderation APIs
- [x] Contractor inquiry status/assignment API
- [x] Provider moderation UI with action controls
- [x] Production activation/password-reset email/SMS adapter configuration interfaces
- [x] Local adapter delivery logging
- [x] Admin contractor status controls
- [x] Admin CSV export controls
- [x] Admin category and audit surfaces
- [x] Email/SMS adapter interfaces with disabled local-log implementations
- [x] Notification delivery log schema
- [x] Authorized private media downloads
- [x] Private provider document upload
- [x] Contact unlock privacy policy
- [x] Public provider private-field privacy test
- [x] Provider category/subcategory proposal workflow
- [x] Provider activation endpoint and UI
- [x] Secure super-admin creation command
- [x] Provider skills/domain dashboard UI
- [x] Provider review response dashboard UI
- [x] Service request consent audit
- [x] Production environment example
- [x] Security response headers
- [x] Deployment backup and retention guide
- [x] Password reset UI
- [x] Private media upload UI
- [x] Account deletion UI
- [x] Service request submission UI
- [x] Provider profile edit UI
- [x] Provider/customer status transition controls
- [x] Admin settings and review report UI
- [x] Core Playwright browser suite
- [x] Password reset with verified demo OTP
- [x] API rate limiting
- [x] Free-first platform settings with disabled fees
- [x] Review report moderation API
- [x] SEO and localized title metadata foundation
- [x] Login/register session UI
- [x] Admin pending-provider moderation UI
- [x] Service request status transition API
- [x] In-app notifications and read state
- [x] Notification preferences
- [x] Private validated media uploads
- [x] Account deletion request workflow
- [x] Playwright browser tests
- [x] Subcategory create/edit/translation admin UI
- [x] Provider languages, location, experience, radius and skills application fields
- [x] Provider latitude/longitude profile controls
- [x] GPS coordinate and radius provider search
- [x] Customer review submission for completed requests
- [x] Staff and super-admin role assignment UI/API
- [x] Contractor status and assignment API controls
- [x] Account deletion execution and personal-data anonymization
- [x] Sitemap hreflang alternate-language links
- [x] Paid-gateway-free secure manual unlock mode
- [x] Default zero-fee payment settings
- [x] Paid gateway disabled-by-default guard
- [x] Capacitor Android native project scaffold
- [x] Android debug APK build verification
- [x] Capacitor iOS native project scaffold
- [x] Android/iOS application name and bundle identifiers configured

## v1.02 — Backend + hosting fix round (2026-12-27)
- [x] Guest browse public endpoints (categories, subcategories, locations, providers, provider detail, approved reviews) baghair auth
- [x] Listing sirf approved + active (inactive category bhi hidden); private contact/exact coordinates public response mein nahi, coordinates sirf server-side distance ke liye
- [x] Search: service/city/area/province filters + Roman Urdu/Urdu/English aliases (nal/bijli/نل...), voice-style messy text se service+city detect, lat/lng par nearest sort + radius
- [x] Review/comment sirf authenticated customer (server-side role check), apni completed service request par; guest 401
- [x] Hosting-ready: production env example (APP_DEBUG=false, DEMO_OTP_ENABLED=false, FRONTEND_URL, CORS origins Capacitor samet, SANCTUM_STATEFUL_DOMAINS, SESSION_SECURE_COOKIE=true), CORS env-driven
- [x] Demo OTP production guard: sirf DEMO_OTP_ENABLED=true + local/testing env par, production mein kabhi nahi
- [x] Dynamic robots.txt + sitemap.xml env URLs (FRONTEND_URL/APP_URL) se
- [x] Deployment/launch/backup docs merge, release signing documented (keystore repo se bahar)
- [x] .gitignore mukammal (*.apk/*.aab/keystore/.env variants except examples/google-services.json/vendor/node_modules/build/dist), purani root v1.01 debug APK delete
- [x] Backend tests: 21 passed (78 assertions), naye guest/approved-only/review-reject/alias/nearest/OTP-guard tests samet

## Round 2 — Provider skills, notifications, AI bot (2026-12-27)
- [x] Become a Provider duplicate page khatam; registration mein hi provider profile: main category, multiple skills (type + Add/Enter, chips), business name, experience, description
- [x] Register par trilingual popup (Super Admin approval, takreeban 12 ghante) + backend notification record; admin approve/reject/changes par popup notification app open/login par ek dafa, phir list mein
- [x] 73 trades/mazdoori categories English/Urdu/Roman naam + dummy images, migration + seeder se sync; Popular Services mein tamam categories (Show all), multi-skill provider har skill category mein listing
- [x] Login/register fix: mobile kisi bhi format (+92/92/0, spaces/dashes) ya email se login, khali email masla hal, Use My Location registration form mein bhi
- [x] Floating AI Service Assistant bot (free rule-based, koi paid API nahi): text + voice, English/Urdu/Roman Urdu, "mujhe plumber chahiye Lahore mein" par registered providers cards, registration/login/location/review guide
- [x] Tests: backend 26 passed (131 assertions), frontend lint 0/0, build kamyab, E2E 13/13 asal backend ke sath
- [ ] APK yahan Java network permission ki wajah se nahi banta; build-apk.bat repo root mein one-click PC build ke liye hai

## Round 3 — Password eye, sirf Login, forgot password code (2026-12-27)
- [x] Har password field par eye show/hide toggle (login, register, confirm, provider activation, forgot reset), teeno languages mein aria label
- [x] Header/nav mein sirf Login (Login ke sath Register / Register as Provider hata diya); registration ka rasta login screen ke neeche saaf links se, Login/Register toggle buttons khatam, label sirf "Login"
- [x] Forgot password flow: login screen se link, registered mobile par 6-digit code, agli screen par code + naya password (eye ke sath) + confirm, reset ke baad login; code 10 minute expiry, 5 attempts limit, 60 second resend cooldown, code hashed store, aik dafa istemal, rate limits, account enumeration nahi (unregistered number par bhi aam message, code nahi banta)
- [x] SMS imandari: asal SMS provider abhi configure nahi; local/demo mode mein code screen par demo notice ke sath dikhta hai, production mein demo code kabhi nahi. Hosting ke waqt SMS provider lagane se code asal SMS se jayega
- [x] Khud-check fixes: purana password reset page code mangta hi nahi tha (flow adhoora tha), OTP/reset mein mobile format (+92 vs 03) mismatch, enumeration, rate limit missing — sab fix; mobile view (390px) tamam pages par overflow nahi
- [x] Tests: backend 30 passed (150 assertions), frontend lint 0/0, build kamyab, E2E 15/15 asal backend ke sath (eye toggle, header sirf Login, forgot demo code reset + naye password se login samet)
- [ ] APK yahan Java network permission ki wajah se nahi banta; build-apk.bat repo root mein one-click PC build ke liye hai

## Round 4 — Super Admin panel, username login, panel se password change (2026-12-27)
- [x] Username login: users.username (unique, nullable) migration, create-super-admin --username option, login mobile/email/username teeno se (username case-insensitive), login label "Mobile / Email / Username" teeno languages, admin login ke baad seedha /admin redirect
- [x] Naya Super Admin panel /admin: sidebar sections (Overview stats cards + recent activity, Pending Providers approve/reject/changes, All Providers search + activate/deactivate/suspend, Users/Customers search + status, Service Requests status, Reviews hide/show + reports, Contractor Inquiries, Categories CRUD + translations + subcategories + proposals, Staff, Settings free mode + demo OTP warning toggle, Notifications overview, Audit Logs, CSV Export, My Account), mobile responsive, teeno languages labels, section-wise lazy loading (rate limit safe)
- [x] Panel se password change: current + new + confirm, eye icons, super admin min 12, ghalat current par error, dusre sessions/tokens revoke (current session chalta hai), audit log; endpoint har logged-in user ke liye
- [x] Server-side permissions: guest 401, customer 403, staff limited (staff management/category delete/super-admin status sirf super admin)
- [x] Password kabhi code/repo/docs mein nahi; admin password sirf terminal prompt mein khud set hota hai, phir panel se change ho sakta hai
- [x] Tests: backend 35 passed (204 assertions), frontend lint 0/0, build kamyab, E2E 16/16 asal backend ke sath (username login, panel sections, pending approve, password change + naye password se login samet)
- [ ] APK yahan Java network permission ki wajah se nahi banta; build-apk.bat repo root mein one-click PC build ke liye hai

## Round 5 — Admin route guard + dedicated Admin Login (2026-12-27)
- [x] Masla: /admin baghair login panel ka shell (sidebar/sections) dikha deta tha; data backend par band tha (guest 401, customer 403) lekin shell dikhna hi ghalat tha
- [x] /admin guard: auth check ke doran loading screen (panel flash nahi), guest ko sirf dedicated Admin Login screen (username + password eye icon, gradient background, logo, language selector, mobile responsive, teeno languages), sahi super_admin/staff par hi panel
- [x] Ghalat password par wazeh error, panel nahi khulta; customer/provider credentials admin login par reject aur token save nahi hota
- [x] Customer/provider logged in ho to /admin par Access Denied screen + logout/switch account, panel data bilkul nahi
- [x] Backend EnsureAdminAccess middleware tamam 31 admin endpoints par (binding se pehle): guest hamesha 401, customer/provider hamesha 403; API guest ko baghair JSON header ke bhi saaf 401 (pehle login-route redirect se 500 aata tha, fix)
- [x] Panel sidebar mein wazeh Logout button; logout/expire ke baad /admin dobara Admin Login mangta hai
- [x] Tests: backend 39 passed (305 assertions), frontend lint 0/0, build kamyab, E2E 17/17 asal backend ke sath (guard: guest login screen, ghalat password blocked, sahi Admin07 panel, logout lock, customer denied + switch)
- [ ] APK yahan Java network permission ki wajah se nahi banta; build-apk.bat repo root mein one-click PC build ke liye hai

## Round 6 — Admin login set karna asaan + verified (2026-12-27)
- [x] Masla: sahi username/password par bhi admin login nahi ho raha tha; mumkin wajah 12-character minimum par create-super-admin command fail ho gayi aur account bana hi nahi
- [x] Super admin password minimum 8 characters (create command + panel password change consistent), lamba mazboot password ki hidayat ke sath
- [x] create-super-admin creation ke baad khud verify karta hai: username se user, Hash::check password match, super_admin role, active status — success par wazeh line "ADMIN LOGIN READY: username Admin07", fail par error; password kabhi print nahi
- [x] Repo root mein one-click create-admin.bat: migrate --seed + create-super-admin (Admin07, sahi gmail), password user khud prompt mein likhta hai, akhir mein pause + next steps (serve, dev, localhost:5173/admin)
- [x] Admin login error alag: wrong credentials vs server unreachable (verify kiya)
- [x] Tests: backend 42 passed (322 assertions, naye Round6 tests: 9-char test password se command + verify line + login, 8 se chhota reject, panel change 9-char accept), frontend lint 0/0, build kamyab, E2E 17/17 asal backend ke sath (command se Admin07 bana kar /admin login samet)
- [ ] APK yahan Java network permission ki wajah se nahi banta; build-apk.bat repo root mein one-click PC build ke liye hai

## Round 7 — Duplicate mobile par Super Admin setup fix (2026-12-27)
- [x] Masla: create-admin par UniqueConstraintViolationException (duplicate mobile) — mobile par pehle se account tha aur command sirf email se match karti thi, naya insert mobile unique par takra gaya
- [x] create-super-admin ab username (case-insensitive), email aur normalized mobile (03/+92/92 ek hi) teeno se existing account dhoondhta hai; ek account mile to usi ko update karke Super Admin bana deta hai (name/username/email/mobile/password/status/role), duplicate nahi banta
- [x] Username/email/mobile alag alag accounts par hon to crash ki jagah wazeh CONFLICT error, koi change nahi, password/hash kabhi print nahi
- [x] ADMIN LOGIN READY: username Admin07 verify line barkarar; command dobara chalane par bhi idempotent
- [x] Tests: backend 47 passed (366 assertions, naye 5 Round7 tests: existing mobile promote + Admin07 login, +92 mobile promote, email-typo account reuse, conflict wazeh error, fresh + idempotent), frontend lint 0/0, build kamyab, E2E 17/17 asal backend ke sath (existing-mobile account ko command se Super Admin bana kar /admin login samet; bot test selector strict-mode fix)
- [ ] APK yahan Java network permission ki wajah se nahi banta; build-apk.bat repo root mein one-click PC build ke liye hai

## Round 8 — Asaan Super Admin setup screen + APK/iOS build workflows (2026-12-27)
- [x] create-admin.bat ki jagah asaan tareeqa: /admin kholne par agar koi super_admin maujood nahi to "Pehli dafa Super Admin banao" screen (username Admin07, email/mobile pehle se bhare, sirf password + confirm eye icon ke sath, ek button), bante hi seedha panel
- [x] Security: setup endpoint (GET /admin/setup-status, POST /admin/setup throttle 5/min) sirf zero super_admin par allowed; pehla admin bante hi hamesha 403 band; existing username/email/mobile account promote hota hai, conflict par 422, audit log, teeno languages
- [x] Phone test ke liye app ke andar server-address setting: API configured na ho to banner mein PC ka WiFi address (maslan http://192.168.1.10:8000) likh kar Save; LAN http override ab native debug build mein bhi accept hota hai (public http kabhi nahi, release mein https lazmi)
- [x] GitHub Actions free workflow .github/workflows/build-android-apk.yml: push (frontend changes) ya manual Run workflow par frontend build + Capacitor sync + Gradle assembleDebug, artifact ServiceMarketplace-v1.02-debug.apk (30 din)
- [x] iOS: .github/workflows/build-ios-simulator.yml macOS par unsigned simulator compile check (manual). Asal iPhone par install ke liye Apple Developer account + signing/TestFlight lazmi hai, baghair is ke IPA iPhone par nahi chalega — jhoota claim nahi
- [x] Tests: backend 50 passed (383 assertions, naye 3 Round8 setup tests), frontend lint 0/0, build kamyab, E2E 18/18 asal backend ke sath (setup screen prefilled details samet)

## Round 9 — Provider/Customer dynamic Dashboard (2026-12-28)
- [x] Pehle Dashboard saada form tha (status text, profile fields, requests list, prompt se review jawab); ab naya attractive dynamic dashboard: gradient welcome header profile photo/avatar + approval badge, profile completeness meter, stats cards asal data se (total/pending/accepted/in-progress/completed, average rating, reviews, unread notifications), quick actions
- [x] Naya endpoint GET /me/dashboard: sirf logged-in user ka apna data (provider stats/recent requests/reviews/notifications ya customer requests/reviews), location privacy contact_unlocked se pehle hidden; guest 401, frontend guest ko /login bhejta hai
- [x] Requests manage dashboard se: Accept/Reject, Start work (in_progress), Mark completed, Cancel; dusre provider ki request par 403
- [x] Profile edit: business name, main category select, province/city/area, experience, multiple skills chips add/remove, description; availability toggle Available/Busy/Offline (naya availability_status column); profile photo upload safe image validation ke sath (POST /providers/me/photo, public disk, max 2MB jpg/png/webp) — photo dikhne ke liye hosting par php artisan storage:link lazmi
- [x] Reviews section stars ke sath, inline jawab; customer dashboard: meri requests status ke sath, completed par review, notifications
- [x] Pending provider ko pending approval note wazeh, approved ko live note; teeno languages, mobile responsive
- [x] Tests: backend 55 passed (416 assertions, naye 5 Round9 dashboard tests), frontend lint 0/0, build kamyab, E2E 19/19 asal backend ke sath (provider dashboard stats/availability/profile edit + guest login redirect samet)

## Round 10 — Phone login + notifications white screen fix, v1.03 (2026-12-28)
- [x] Notifications page: guest ko login prompt, API fail par wazeh message + retry, data shape safe; poori app par ErrorBoundary, white screen khatam
- [x] Phone login: server address setting hamesha native app mein (banner + login screen), connection test button green/red, save sirf connected address, ghalat/purana address badalne ka rasta, saaf Roman Urdu/Urdu/English hidayat (same WiFi, serve --host=0.0.0.0)
- [x] Version 1.03 / versionCode 103 (package, Android, iOS), workflow Node 24 + artifact ServiceMarketplace-v1.03-debug.apk
- Tests: backend 55 passed, lint 0/0, build kamyab, E2E 20/20

## Round 11 — Category background images + Super Admin image change (2026-12-28)
- [x] Tamam 73 categories ki apni related original SVG background image (frontend/public/images/categories/<slug>.svg, gradient + trade motif: plumber wrench, electrician bolt, carpenter saw, painter roller, mason bricks, welder sparks, mechanic gear, driver wheel, cook pot, tailor scissors, barber razor, tutor book, mobile phone, solar panel, CCTV camera waghera), koi copyrighted photo/paid service nahi, kul ~292KB
- [x] Images dikhti hain: home Popular Services cards, service dropdown, provider card background (provider photo aage), provider detail header background, provider dashboard hero background, bot provider cards
- [x] categories.image_path column + migration; CategoryCatalog sync default image set karta hai lekin Super Admin ki badli hui image kabhi overwrite nahi karta
- [x] Super Admin panel Categories: har category ki current image preview + Custom/Default badge, image upload (jpg/png/webp max 4MB safe validation), image URL, default par reset; endpoint POST /admin/categories/{id}/image admin-only, audit log; public API categories/providers/dashboard image_url deta hai, frontend pehle admin image phir default file
- [x] Slug align: Door/Window, Internet/Networking, POP/Ceiling, Labour/Helper, Loading/Shifting ke backend/frontend slugs ek kiye
- [x] Tests: backend 59 passed (581 assertions, naye 4 Round11 tests), lint 0/0, build kamyab, E2E 21/21 asal backend ke sath (home 73 cards images loaded + API image_url samet)

## Round 12 — Sign up/Login buttons, three-dots menu, clean footer, Verified Providers (2026-12-29)
- [x] Home header par guest ko wazeh Sign up (outline) + Login (filled) buttons; logged-in ko Dashboard/Notifications/Logout; mobile bottom nav mein Sign up
- [x] Three-dots (⋮) menu header mein desktop+mobile: Find, Hire a Contractor, Office, Dashboard, Notifications, Become a Provider, Super Admin Panel, Sign up/Login ya Logout; bahar click/Escape se band
- [x] Footer saaf: brand + note, sirf zaroori links (Find, Contractor, Office, Sign up/Login ya Dashboard), copyright ServiceMarketplace
- [x] Verified Providers section home par Popular Services ke baad: sirf approved + active provider (user bhi active), ✓ Verified badge, category background image, asal rating/reviews count, click par detail; koi approved na ho to saaf khali message, fake provider nahi
- [x] Wajah fix: API is_verified bhejta hi nahi tha is liye card par Verified badge kabhi nahi aata tha; ab index/show is_verified + rating, verified=1 par reviews/rating se ranking; API rate limit 60 se 300/min (browsing par 429 aa raha tha, auth routes ki sakht limit barkarar)
- [x] Unknown page par saaf Page not found + Home button, white screen nahi; Sign up link se register mode seedha khulta hai
- [x] Tests: backend 61 passed (592 assertions, naye 2 Round12 verified tests), lint 0/0, build kamyab, E2E 22/22 asal backend ke sath (guest/customer/provider/admin walk samet)

## Round 13 — Complete application audit + fix (2026-12-29)
- [x] Inventory regression check: header Sign up/Login, three-dots menu, tamam routes/pages, footer, home search + Popular Services 73 images + Verified Providers, bottom nav, bot — kuch remove nahi hua, E2E regression test (mobile 390px overflow check samet) add
- [x] Security fixes: admin CSV export se password hash/remember token hata, staff export/settings/user-status band (sirf Super Admin), CSV formula injection safai, export audit log
- [x] OTP sakhti: password reset aur provider activation mein 6-digit code usi request mein lazmi (purana verified-window rasta band), rozana OTP cap 10, demo OTP sirf local/testing + admin setting
- [x] Service request state machine: provider/customer seedha completed nahi kar sakte, terminal status band, location contact unlock se pehle har response mein chhupa, self-request band, provider ko nayi request notification, admin unlock par contact_unlocked_at + dono ko notification
- [x] 500-error raaste band: array query params par 422, duplicate category slug 422, proposal dobara approve band, subcategory translation locales filter, synthetic email collision 422, domain update null arrays safe, far-future preferred_at/huge rate validation
- [x] Account deletion: Super Admin self-delete band, user anonymize + soft delete, provider profile/skills/photo/coords safai, roles khatam
- [x] Search: available filter + sort (nearest/rating/experience/available), LIKE wildcard escape, token limit; provider detail par rating + asal reviews list + loading state
- [x] Frontend white-screen hifazat: poori app ErrorBoundary, dashboard/admin data-shape guards, guest login prompt notification-preferences/media/account-delete par, admin setup screen se personal email/mobile prefill hata (sirf Admin07 username), popup ek session mein ek dafa, admin search debounce + loading/error states, export error file download nahi hoti
- [x] Teeno languages: 372/372/372 keys barabar, English mode ke Roman Urdu strings theek, ghalat saved locale par app nahi girti; .gitignore native build/public copies, Vite scan/watch android/ios ignore
- [x] Tests: backend 68 passed (615 assertions, naye 7 Round13 tests), frontend lint 0/0, build kamyab, E2E 23/23 asal backend ke sath
- [ ] Baqi sirf bahar ki cheezon par: domain/hosting/SSL/production MySQL, asal SMS provider, SMTP email, Apple Developer/TestFlight, Android release keystore/Play account, office asal data, legal review. Registration par OTP enforcement aur approved profile edit re-review abhi nahi (flow todne ke bajaye wazeh baqi rakha)

## Round 14 — Providers load fix + hero Sign up/Login (2026-12-29)
- [x] Wajah: backend band ho ya browser mein purana phone-test LAN server address saved ho to Verified/Registered dono "could not be loaded" dete thay (categories fallback se dikh jati theen). Web par saved address ab saaf/ignore hota hai, web hamesha relative /api/v1 proxy se jata hai; native app mein saved address barkarar
- [x] GET request server tak na pohanchay to ek dafa khud retry; error message teeno languages mein wazeh: backend bhi chalana lazmi hai (cd backend, php artisan serve)
- [x] Sabit: fresh DB par pending provider public lists mein nahi, Super Admin approve ke baad Verified + Registered dono mein is_verified badge + category image ke sath foran show
- [x] Sign up/Login header se hataye (user hukm); hero search container mein location fields ke neeche bare buttons: Sign up sabz, Login neela; logged-in ko Dashboard button; three-dots menu header mein barkarar (us mein Sign up/Login links hain), mobile bottom nav barkarar
- [x] Home polish: Verified section sabz tint card, Registered hint chip, error card wazeh, spacing/mobile 390px/RTL theek
- [x] Tests: backend 68 passed (615 assertions), lint 0/0, build kamyab, E2E 24/24 asal backend ke sath (naya round14 test samet)
