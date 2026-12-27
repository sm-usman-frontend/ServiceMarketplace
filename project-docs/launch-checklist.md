# ServiceMarketplace — Launch Checklist

## Abhi ready (domain se pehle)
- [x] Production env template: `backend/.env.production.example` (demo OTP off, debug off)
- [x] Frontend production env template: `frontend/.env.production.example`
- [x] Deployment guide (shared hosting + VPS): `project-docs/deployment-guide.md`
- [x] Backup/restore guide: `project-docs/backup-restore.md`
- [x] Release signing documented (keystore repo se bahar, gradle properties/env se values) — deployment-guide.md; asal keystore owner banaye ga
- [x] SEO sitemap/robots env-driven URLs (`FRONTEND_URL`/`APP_URL`) — v1.02 mein verified, test pass
- [ ] PWA manifest + icons — code fix round mein verify

## Domain/hosting milte hi sirf ye bharna hai
1. Asal domain `APP_URL`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `SANCTUM_STATEFUL_DOMAINS` mein
2. Database naam/user/password hosting panel se
3. SMTP host/user/password/from address
4. `VITE_API_BASE_URL=https://YOUR-DOMAIN/api/v1` rakh kar frontend + Android/iOS release build dobara
5. SSL on, `APP_DEBUG=false`, `DEMO_OTP_ENABLED=false` confirm
6. Cron scheduler + queue worker on
7. Health endpoint + login + search + Android data live check

## Kabhi nahi karna
- Asal secret/password/keystore GitHub par commit nahi
- Paid SMS/email/payment gateway owner ki approval ke baghair activate nahi
- Demo OTP production par on nahi
