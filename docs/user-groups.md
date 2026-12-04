# User Groups

How the directory and the interactive map are configured.

The 12 groups live in [`config/user-groups.ts`](../config/user-groups.ts), outside the visual components. To add or modify one:

1. Update name, city, region and links.
2. Define one or more `eventSources`.
3. Add coordinates to place it on the interactive map.
4. Add the optional `description`, `organizers` and `contact` fields only if verified.
5. Check `description` against the public «About this group» section on Meetup or, if there is no Meetup, the official website. Keep it short and faithful; do not add claims that are not in the source.
6. Run `npm test && npm run build`.

`organizers` accepts `{ name, url? }` items and `contact` uses `{ label, url }` (for example, a website or a `mailto:` link). The UI omits those blocks entirely when they are not configured; names, emails, member counts or schedules must never be inferred. Configured descriptions are based on the public channels linked on each card and must be re-verified when updated.

`active` controls whether the backend queries the group. The UI never labels a group as inactive in public.

On the home, a map point opens a dialog with the group and its next event (from `events.json`, refreshed from the live snapshot) and links to the group page `/user-groups/<id>/`. Without JavaScript the points link to that page directly. Hovering or keyboard-focusing a point shows the group name. The same 12 groups are listed as cards in the home section `#home-groups`, which is the only directory (`/user-groups` redirects there). The geographic outline is simplified from public-domain [Natural Earth](https://www.naturalearthdata.com/) data.