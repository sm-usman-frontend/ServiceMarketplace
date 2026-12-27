# ServiceMarketplace — Backup / Restore Guide

## Backup (hafte mein kam az kam ek dafa, deploy se pehle lazmi)
1. Database: `mysqldump -u DB_USER -p service_marketplace > backup-YYYY-MM-DD.sql` (password prompt par, command mein nahi likhna)
2. Uploads/media: `backend/storage/app` folder ki copy (private documents sameet — ye copy bhi private rakhni hai, public link nahi)
3. `.env` ki copy password manager / mehfooz jagah par, GitHub par kabhi nahi
4. Backup ko hosting se bahar bhi rakho (apne PC/cloud drive), sirf server par nahi

## Restore
1. Naya database banao, `mysql -u DB_USER -p service_marketplace < backup-YYYY-MM-DD.sql`
2. `storage/app` wapas rakho, permissions web server user ko do
3. `.env` values naye server ke mutabiq update karo
4. `php artisan migrate --force`, `php artisan storage:link`, cache clear: `php artisan optimize:clear`
5. Health endpoint + login + ek provider profile khol kar verify karo

## Test
Restore ka ek dafa local XAMPP par test karna lazmi hai — jo backup restore test na ho, woh backup nahi mana jata.
