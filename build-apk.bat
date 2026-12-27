@echo off
setlocal EnableExtensions
title ServiceMarketplace v1.02 - Debug APK Builder
rem =====================================================================
rem  ServiceMarketplace v1.02 (versionCode 102) - one-click DEBUG APK
rem
rem  Kahan rakhen: is file ko project ROOT mein rakhen, yani us folder
rem  mein jahan "frontend" folder hai (maslan C:\xampp\htdocs\ServiceMarketplace)
rem  phir double-click karen ya Command Prompt se chalayen:  build-apk.bat
rem
rem  Pehle se lazmi (sab free):
rem    1. Node.js LTS        https://nodejs.org
rem    2. JDK 17 ya 21       Eclipse Temurin (free) - JAVA_HOME set karen
rem    3. Android SDK        Android Studio ke saath, ya command-line tools.
rem       Ya to ANDROID_HOME set karen, ya frontend\android\local.properties
rem       mein sdk.dir=C:\\Users\\<aap>\\AppData\\Local\\Android\\Sdk likhen.
rem       SDK mein platform android-37 aur build-tools 36.0.0 hona chahiye
rem       (Android Studio > SDK Manager se install ho jata hai).
rem
rem  Ye script DEBUG APK banati hai (phone par direct install/test ke liye).
rem  Release/Play Store build ke liye frontend\android\SIGNING.md dekhen.
rem =====================================================================

set "ROOT=%~dp0"
set "FRONTEND=%ROOT%frontend"
set "ANDROID_DIR=%FRONTEND%\android"
set "APK_SRC=%ANDROID_DIR%\app\build\outputs\apk\debug\app-debug.apk"
set "APK_OUT=%ROOT%ServiceMarketplace-v1.02-debug.apk"

echo.
echo === ServiceMarketplace v1.02 debug APK build shuru ===
echo Project root: %ROOT%
echo.

rem ---------- Checks ----------
if not exist "%FRONTEND%\package.json" (
    echo [ERROR] frontend\package.json nahi mila.
    echo         Is script ko project ROOT mein rakhen jahan frontend folder hai.
    goto :fail
)
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js nahi mila. Free LTS install karen: https://nodejs.org
    goto :fail
)
where java >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Java/JDK nahi mila. Free JDK 17 ya 21 ^(Eclipse Temurin^) install
    echo         karke JAVA_HOME set karen, phir dobara chalayen.
    goto :fail
)
echo Node version:
call node --version
echo Java version:
call java -version
echo.

rem ---------- 1. Frontend dependencies ----------
echo === [1/4] npm install ===
pushd "%FRONTEND%"
call npm install
if errorlevel 1 (
    echo [ERROR] npm install fail ho gaya.
    popd
    goto :fail
)

rem ---------- 2. Web build ----------
echo.
echo === [2/4] npm run build ===
call npm run build
if errorlevel 1 (
    echo [ERROR] npm run build fail ho gaya. Upar wala error theek karen.
    popd
    goto :fail
)

rem ---------- 3. Capacitor sync ----------
echo.
echo === [3/4] npx cap sync android ===
call npx cap sync android
if errorlevel 1 (
    echo [ERROR] cap sync fail ho gaya.
    popd
    goto :fail
)
popd

rem ---------- 4. Gradle debug APK ----------
echo.
echo === [4/4] gradlew assembleDebug ^(pehli dafa waqt lagega^) ===
pushd "%ANDROID_DIR%"
call gradlew.bat assembleDebug
if errorlevel 1 (
    echo [ERROR] Gradle build fail ho gaya.
    echo         Aam wajah: JDK version ^(17/21 chahiye^), Android SDK path
    echo         ^(ANDROID_HOME ya local.properties mein sdk.dir^), ya
    echo         SDK platform android-37 / build-tools 36.0.0 missing.
    popd
    goto :fail
)
popd

if not exist "%APK_SRC%" (
    echo [ERROR] Build ke baad APK nahi mila: %APK_SRC%
    goto :fail
)

copy /Y "%APK_SRC%" "%APK_OUT%" >nul
if errorlevel 1 (
    echo [ERROR] APK copy fail ho gaya.
    goto :fail
)

echo.
echo === KAMYAB ===
echo APK tayyar hai: %APK_OUT%
echo Phone par install karne ke liye ye file phone mein bhej kar open karen
echo ^(pehli dafa "Install unknown apps" allow karna par sakta hai^).
echo.
pause
exit /b 0

:fail
echo.
echo === BUILD FAIL === Upar wala [ERROR] parhen, theek karke dobara chalayen.
echo.
pause
exit /b 1
