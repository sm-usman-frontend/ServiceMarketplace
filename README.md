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
