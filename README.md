# ServiceMarketplace

A free-first Pakistan service marketplace built with Laravel 12 REST APIs and React/Vite.

## Start locally

Terminal 1 - backend:
```powershell
cd C:\xampp\htdocs\ServiceMarketplace\backend
php artisan serve --host=127.0.0.1 --port=8000
```

Terminal 2 - frontend:
```powershell
cd C:\xampp\htdocs\ServiceMarketplace\frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173. API health: http://127.0.0.1:8000/api/v1/health.

## Tests

Backend:
```powershell
cd C:\xampp\htdocs\ServiceMarketplace\backend
php artisan test
```

Frontend browser:
```powershell
cd C:\xampp\htdocs\ServiceMarketplace\frontend
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Database setup and credentials are documented in project-docs/setup-guide.md.

## Hosting / launch (domain milte hi)

Everything is prepared in advance; only values need filling, no paid service is activated:

- `backend/.env.production.example` — copy to `backend/.env`, fill domain/DB/SMTP values
  (`APP_DEBUG=false`, `DEMO_OTP_ENABLED=false`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`
  including Capacitor origins, `SANCTUM_STATEFUL_DOMAINS`, `SESSION_SECURE_COOKIE=true`)
- `project-docs/deployment-guide.md` — shared hosting + VPS steps, release signing
- `project-docs/launch-checklist.md` — launch-day checklist
- `project-docs/backup-restore.md` — backup/restore guide

Guests can browse categories, locations, approved providers and approved reviews
without an account; reviewing/commenting requires a registered customer with a
completed service request.
