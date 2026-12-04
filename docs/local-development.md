# Local development

How to run, test and build the site locally. Requires Node.js 22.

```bash
npm install
npm run dev
```

The site runs at `http://localhost:4321`. Main routes:

- `http://localhost:4321/`
- `http://localhost:4321/events/`
- `http://localhost:4321/user-groups/madrid/` (the old `/user-groups/` index redirects to the home page section)
- `http://localhost:4321/#home-community-day` (the old `/community-day/` redirects there)
- `http://localhost:4321/about/`

Full validation before pushing changes:

```bash
npm test
npm run build
npm run test:sources
npm audit
```

Each check can also be run separately:

```bash
npm test             # unit tests
npm run test:sources # optional live validation of public RSS feeds
npm run check        # types and Astro templates
npm run build        # validation + static build into dist/
npm run preview      # preview dist/
```

If a deployed snapshot exists, copy `.env.example` to `.env` and set:

```dotenv
PUBLIC_EVENTS_SNAPSHOT_URL=https://<bucket>.s3.<region>.amazonaws.com/events.json
```

The page ships the versioned snapshot in `src/data/events.json` as a static fallback and refreshes it in the browser only when a newer remote version is available. While there is no deployed snapshot and no confirmed manual events, the UI correctly shows «No hay próximos eventos anunciados» (no upcoming events announced); that is not a loading error.