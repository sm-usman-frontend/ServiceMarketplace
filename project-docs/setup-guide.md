# Local Setup

## Tools
- PHP 8.2.12
- Composer 2.10.1
- Node.js 24.18.0
- npm 11.16.0
- MariaDB 10.4.32 from XAMPP
- Git 2.55.0

## Database
1. Start Apache and MySQL/MariaDB from XAMPP.
2. Open phpMyAdmin and create `service_marketplace` with `utf8mb4_unicode_ci`.
3. Edit `backend/.env` only:
   - `DB_HOST=127.0.0.1`
   - `DB_PORT=3306`
   - `DB_DATABASE=service_marketplace`
   - `DB_USERNAME=root`
   - `DB_PASSWORD=` (set the real local password if XAMPP uses one)
4. Run `cd backend && php artisan migrate --seed`.

Never commit `.env` or credentials.

## Create initial super admin
Easiest: double-click `create-admin.bat` in the project root (Windows). It runs migrations/seeders, then the command below, and pauses so you can read the result.

Or run interactively and enter the password only at the prompt:

```powershell
cd backend
php artisan migrate
php artisan service-marketplace:create-super-admin --username=Admin07 --email=your@email.com --mobile=03xxxxxxxxx
```

The terminal then asks for the password (typing is hidden) and asks again to confirm.
Type the password yourself at that prompt only — never in chat, scripts or source control.
Use at least 8 characters (a longer, stronger password is recommended). The command verifies the login itself and prints `ADMIN LOGIN READY: username Admin07` when the account is ready. Afterwards login on the website with the username
(`Admin07`), email or mobile; a super admin lands directly on `/admin`.
The password can be changed any time inside the panel: **My Account → Change password**
(current password + new password; other sessions are signed out automatically).
If a password was ever shared in chat, change it from the panel right after first login.

## Commands
Backend:
```powershell
cd backend
php artisan serve --host=127.0.0.1 --port=8000
```

Frontend:
```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

## Production
Use `.env.production.example` and [deployment-and-retention.md](./deployment-and-retention.md).
Do not enable demo OTP or paid services in production.

## Android and iOS native packaging
The frontend is packaged with Capacitor as `com.servicemarketplace.app` under the display name `ServiceMarketplace`.

Set the production API URL before native builds:

```env
VITE_API_BASE_URL=https://your-domain.example/api/v1
```

Android commands:

```powershell
cd frontend
npm run android:bundle
```

The Play Store upload bundle is generated under `frontend/android/app/build/outputs/bundle/release/` after a release keystore is configured.

iOS requires macOS, Xcode, Apple Developer signing, and the App Store bundle. Open and sync it with:

```powershell
cd frontend
npm run ios:sync
npm run ios:open
```

## SMTP email and SMS delivery
Email is delivered through Laravel SMTP when `MAIL_MAILER=smtp` and the SMTP host, port, username, password, and sender address are set.

SMS is delivered to the HTTPS webhook configured by `SMS_WEBHOOK_URL`. The optional bearer token is sent as `SMS_WEBHOOK_TOKEN`. The webhook receives JSON with `to`, `message`, and delivery context.

Delivery attempts are recorded in `notification_delivery_logs`. Until real providers are configured, delivery safely remains disabled and no secrets or OTP codes are written to application logs.
