# ServiceMarketplace — Android Release Signing

Version: **1.03** (versionCode **103**). iOS is also 1.03 / build 103.

## How signing works in this project

- `app/build.gradle` looks for `frontend/android/keystore.properties`.
  - **File present + keystore exists** → release APK/AAB is signed with your
    real release key.
  - **File missing/incomplete** → release build falls back to the **debug
    key** so local testing still works. A debug-signed release APK must
    **not** be distributed or uploaded to Play Store.
- No keystore and no passwords are committed to git.
  `android/.gitignore` covers `*.jks`, `*.keystore` and
  `keystore.properties`. (Root `.gitignore` should ideally repeat these —
  see the fix-round report.)

## One-time setup (your PC)

1. Install a free JDK 17 or 21 (Eclipse Temurin) — `keytool` comes with it.
2. Generate the release keystore (choose strong passwords, back up the
   `.jks` file and passwords somewhere safe and private — if you lose
   them you cannot publish updates under the same app identity):

   ```bat
   keytool -genkeypair -v -keystore servicemarketplace-release.jks ^
     -alias servicemarketplace -keyalg RSA -keysize 2048 -validity 10000
   ```

   Keep the `.jks` outside the git repo if possible.
3. Copy `keystore.properties.example` to `keystore.properties` in this
   folder (`frontend/android/`) and fill in `storeFile`, `storePassword`,
   `keyAlias`, `keyPassword`. `storeFile` is relative to `frontend/android/`
   (an absolute path also works).
4. Build the release artifact:

   ```bat
   cd frontend\android
   gradlew.bat assembleRelease   :: APK
   gradlew.bat bundleRelease     :: AAB for Play Store
   ```

## Debug vs release network policy

- **Release:** HTTPS only. Cleartext HTTP is blocked in
  `app/src/main/AndroidManifest.xml` (`usesCleartextTraffic="false"`) and
  `app/src/main/res/xml/network_security_config.xml`.
  Capacitor `android.allowMixedContent` stays `false`.
- **Debug:** cleartext is allowed via `app/src/debug/AndroidManifest.xml`
  and `app/src/debug/res/xml/network_security_config.xml`, so a local/LAN
  Laravel API (e.g. `http://192.168.1.10:8000`) works while testing.
  If the WebView still blocks the HTTP API as mixed content, temporarily
  set `allowMixedContent: true` in your **local** `capacitor.config.ts`,
  and set it back to `false` before committing/releasing.
