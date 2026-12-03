import { defineConfig } from 'astro/config';

export default defineConfig({
  // Public URL used for canonical links and metadata; the deploy script passes the real one.
  site: process.env.SITE_URL ?? 'https://awscommunity.es',
  output: 'static',
  // The User Groups directory now lives on the home page.
  redirects: { '/user-groups': '/#home-groups', '/en/user-groups': '/en/#home-groups' },
  build: {
    format: 'directory',
  },
});
