import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.vistoriafacil.app',
  appName: 'Vistoria Facil',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
}

export default config
