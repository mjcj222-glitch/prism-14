import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.prism14.neonoracle',
  appName: 'PRISM 14',
  webDir: 'dist',
  backgroundColor: '#070912',
  android: {
    allowMixedContent: false,
    backgroundColor: '#070912',
  },
};

export default config;
