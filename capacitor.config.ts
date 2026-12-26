import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.duovibe.app',
  appName: 'DuoVibe',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0D0A12',
      overlaysWebView: true,
    },
  },
  android: {
    backgroundColor: '#0D0A12',
    allowMixedContent: false,
  },
};

export default config;
