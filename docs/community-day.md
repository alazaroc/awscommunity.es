# AWS Community Day section

How the Community Day section of the home page is configured.

This site does not run AWS Community Day Spain; every edition has its own website and this one only links to it. The home page has one Community Day section at the bottom: what the event is, the next edition and every previous one. There is no separate `/community-day` page (it redirects to that section). Editions with a date also appear, highlighted, in the event lists and in the yearly history.

[`config/community-day.ts`](../config/community-day.ts) is the single source:

1. Until the next edition publishes its website, `communityDay` only has the `year` and the section says the city and date are not announced yet.
2. When the edition has a website, set `communityDay.url`; the next-edition row then links to it. Add `location` and `date` (YYYY-MM-DD) once announced and the edition also shows up in the upcoming events.
3. After the event, move it to the top of `communityDayEditions` and set `communityDay` to the following year.

Do not copy agenda, speakers or tickets into this site. Run the configuration test and the build after changing it.

Set `userGroupId` on an edition (the id of the User Group of its host city, from `config/user-groups.ts`) and it also appears, highlighted, among that group's own events, in its yearly and total counts and on its card. It is not repeated when the group already lists that day's event itself.
