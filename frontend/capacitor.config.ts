import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.servicemarketplace.app',
  appName: 'ServiceMarketplace',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    // Release-safe: HTTPS only. Debug mein local HTTP API (maslan
    // http://192.168.1.10:8000) test karna ho to sirf apni local copy mein
    // isay temporarily true karen aur commit/release se pehle wapas false
    // karen. Debug APK mein cleartext pehle se allowed hai
    // (android/app/src/debug/), release mein nahi.
    allowMixedContent: false,
  },
  ios: {
    contentInset: 'automatic',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      launchAutoHide: true,
      backgroundColor: '#18304f',
      launchFadeOutDuration: 200,
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
}

export default config
