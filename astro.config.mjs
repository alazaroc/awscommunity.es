import { defineConfig } from 'astro/config';

export default defineConfig({
  // Public URL used for canonical links and metadata; the deploy script passes the real one.
  site: process.env.SITE_URL ?? 'https://awscommunity.es',
  output: 'static',
  // The User Groups directory and the Community Day editions live on the home page.
  redirects: {
    '/user-groups': '/#home-groups',
    '/en/user-groups': '/en/#home-groups',
    '/community-day': '/#home-community-day',
    '/en/community-day': '/en/#home-community-day',
  },
  build: {
    format: 'directory',
  },
});
