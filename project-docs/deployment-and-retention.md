# Deployment, Backup and Retention

## Production checklist
1. Use HTTPS and set `APP_ENV=production`, `APP_DEBUG=false`.
2. Copy `.env.production.example` to `.env` on the server and set real secrets.
3. Set a strong database user; never use a shared or blank production password.
4. Run `php artisan migrate --force`, `php artisan config:cache`, and `php artisan route:cache`.
5. Build frontend with `npm run build` and serve `frontend/dist` behind HTTPS.
6. Configure CORS to the final HTTPS frontend origin.
7. Keep `DEMO_OTP_ENABLED=false`; configure a separately approved notification adapter before production delivery.
8. Do not enable any fee or payment setting until written approval and a compliant provider are present.

## Database backup
- Daily logical backup:
  `mysqldump -h 127.0.0.1 -u <user> -p service_marketplace > service_marketplace.sql`
- Store backups encrypted and restricted.
- Test restoration in a separate database before relying on a backup.
- Restore example:
  `mysql -h 127.0.0.1 -u <user> -p service_marketplace_restore < service_marketplace.sql`

## Private uploads
Private uploads are stored under Laravel's local `storage/app/private` path and are not public web assets.
Use server-side authorization before serving private media.

## Retention
- Keep audit logs according to documented administrator retention policy.
- Mark deleted accounts inactive and revoke tokens.
- Remove expired OTP records periodically:
  `DELETE FROM otp_verifications WHERE expires_at < NOW() - INTERVAL 30 DAY;`
- Preserve consent records where required for accountability, with an approved retention period.
- Review notification, upload, and request records according to Pakistan legal and policy requirements.

## Legal note
This software does not determine legal compliance. Pakistan privacy, telecom, consumer, tax, and payment obligations require qualified professional review.
