import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Wikipedia Learning',
    description: 'Practice and retain what you learn on Wikipedia.',
    version: '0.1.0',
    permissions: ['activeTab', 'identity', 'scripting'],
    host_permissions: ['https://en.wikipedia.org/*'],
  },
  webExt: {
    // Use the user's normal Chrome profile by loading the unpacked build manually.
    disabled: true,
  },
});
