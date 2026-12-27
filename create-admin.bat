@echo off
title ServiceMarketplace - Create Super Admin (Admin07)
cd /d "%~dp0backend"
echo ============================================
echo  ServiceMarketplace Super Admin Setup
echo  Username: Admin07
echo ============================================
echo.
echo Step 1: Database tayyar kar raha hoon (migrate + seed)...
php artisan migrate --seed
if errorlevel 1 goto :fail
echo.
echo Step 2: Super Admin bana raha hoon.
echo Terminal ab password mangega. Apna password khud likho
echo (kam az kam 8 characters, lamba mazboot password behtar hai).
echo Likhte waqt password nazar nahi aayega, ye normal hai.
echo Phir wahi password dobara confirm karo.
echo.
php artisan service-marketplace:create-super-admin --username=Admin07 --email=engrusman2211@gmail.com --mobile=03148009273
if errorlevel 1 goto :fail
echo.
echo ============================================
echo  Upar "ADMIN LOGIN READY: username Admin07"
echo  likha aaya hai to account tayyar hai.
echo.
echo  Ab ye karo:
echo  1. Backend chalao:  cd backend, phir php artisan serve
echo  2. Frontend chalao: cd frontend, phir npm run dev
echo  3. Browser mein kholo: http://localhost:5173/admin
echo  4. Username Admin07 aur apna password likho.
echo ============================================
pause
exit /b 0
:fail
echo.
echo ============================================
echo  ERROR: Upar wali error line parho.
echo  Aam wajah: XAMPP mein MySQL band hai, ya
echo  password 8 characters se chhota / confirm mismatch.
echo  MySQL start karke ye file dobara chalao.
echo  Error ka screenshot bhej sakte ho, password nahi.
echo ============================================
pause
exit /b 1
