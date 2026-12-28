import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.servicemarketplace.app',
  appName: 'ServiceMarketplace',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    // Debug builds need mixed-content access to a LAN-hosted Laravel API.
    // Release builds remain HTTPS-only through the Android network policy.
    allowMixedContent: true,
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
