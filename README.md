<div align="center">

# AWS Community Spain

**The living activity of the AWS community in Spain, all year round.** Upcoming events and User Groups on one static website, with minimal manual upkeep and no doubtful data ever published.

🌐 [Live site](https://awscommunity.es/en/) · 📚 [Docs](docs/) · 🤝 [Contributing](CONTRIBUTING.md)

[![CI/CD Pipeline](https://github.com/alazaroc/awscommunity.es/actions/workflows/pipeline.yml/badge.svg)](https://github.com/alazaroc/awscommunity.es/actions/workflows/pipeline.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%E2%89%A522-brightgreen)
![Astro](https://img.shields.io/badge/Astro-static-BC52EE?logo=astro&logoColor=white)
![AWS Serverless](https://img.shields.io/badge/AWS-serverless-FF9900?logo=amazonaws&logoColor=white)
![Built with Kiro](https://img.shields.io/badge/built%20with-Kiro-5A3FFF)

</div>

![Home page: interactive map of the 12 AWS User Groups in Spain](docs/images/home.jpg)

> The website of the AWS community in Spain. Not an official AWS site, and independent from the yearly AWS Community Day Spain websites.

## Why

User Groups publish on different channels (Meetup, their own sites), so it is hard to see at a glance what is happening in Spain. This project gathers that activity in one place, keeps it up to date automatically, and **prefers publishing nothing over publishing something doubtful**.

## What you get

- **Interactive map and one card per User Group.** The 12 groups, with the events of the current year. Keyboard accessible, and it works without JavaScript.
- **Event archive.** `/events/` lists every announced and held event, newest first, with search and filters by group, city and year. Each group has its own page with its history.
- **Daily discovery.** Events are found every day in public sources (Meetup RSS and public pages), validated, deduplicated and published as a static snapshot.
- **AWS Community Day Spain.** A section with the next edition and every previous one, linking to each edition's own website.
- **Seasonal themes.** Winter, spring, summer, autumn, Christmas and Kiroween (Halloween) change on a calendar, without altering layout or accessibility. Add `?theme=<name>` to any URL to preview one, or `?theme=auto` to go back.
- **Spanish and English**, with Spanish as the default.

![Event archive with search, group, city and year filters](docs/images/events.jpg)

### Seasonal themes

The home page changes with the calendar. Add `?theme=<name>` to any URL to preview one, or `?theme=auto` to go back.

<table>
<tr><td align="center" width="33%"><img src="docs/images/themes/winter.jpg" alt="Home page in the Winter theme"><br><sub><b>Winter</b> · 7 Jan – 19 Mar</sub></td><td align="center" width="33%"><img src="docs/images/themes/spring.jpg" alt="Home page in the Spring theme"><br><sub><b>Spring</b> · 20 Mar – 20 Jun</sub></td><td align="center" width="33%"><img src="docs/images/themes/summer.jpg" alt="Home page in the Summer theme"><br><sub><b>Summer</b> · 21 Jun – 21 Sep</sub></td></tr>
<tr><td align="center" width="33%"><img src="docs/images/themes/autumn.jpg" alt="Home page in the Autumn theme"><br><sub><b>Autumn</b> · 22 Sep – 7 Dec</sub></td><td align="center" width="33%"><img src="docs/images/themes/christmas.jpg" alt="Home page in the Christmas theme"><br><sub><b>Christmas</b> · 8 Dec – 6 Jan</sub></td><td align="center" width="33%"><img src="docs/images/themes/kiroween.jpg" alt="Home page in the Kiroween theme"><br><sub><b>Kiroween</b> · 18 Oct – 2 Nov</sub></td></tr>
</table>

## How it works

![Architecture: EventBridge Scheduler triggers the discovery Lambda, which reads public Meetup sources and writes to DynamoDB and an S3 snapshot; a static site on S3 and CloudFront reads the snapshot](docs/images/architecture.png)

Editable source: [`docs/architecture.drawio`](docs/architecture.drawio) (open it with [draw.io](https://app.diagrams.net)).
Parsers fail closed: if a title, an explicit date or an official URL is missing, the event is not published. Anything ambiguous goes to a private review queue instead. Details in [Event discovery and moderation](docs/discovery-and-moderation.md).

## Product principles

- Activity before institutional content.
- No ambiguous event is auto-published, and no data is invented.
- No public rankings between User Groups.
- Static HTML and minimal JavaScript.
- No LLMs or silent heuristics to repair content.

## Stack

Static Astro + strict TypeScript, custom CSS (no component framework), two arm64 Node.js Lambdas, and EventBridge Scheduler, DynamoDB, S3, SNS and CloudFront declared with AWS SAM and CloudFormation. Tests with Vitest.

## Run it

Requires Node.js 22.

```bash
npm install
npm run dev      # http://localhost:4321
npm test         # unit tests
npm run build    # validation + static build into dist/
```

## Documentation

| Topic | Where |
| --- | --- |
| Local development, environment and checks | [docs/local-development.md](docs/local-development.md) |
| Add or edit a User Group | [docs/user-groups.md](docs/user-groups.md) |
| Event discovery, moderation and adapters | [docs/discovery-and-moderation.md](docs/discovery-and-moderation.md) |
| AWS deployment and CI/CD | [docs/deployment.md](docs/deployment.md) · [.github/DEPLOYMENT.md](.github/DEPLOYMENT.md) |
| Community Day section | [docs/community-day.md](docs/community-day.md) |

## Contributing

Contributions are welcome through fork, branch and pull request; `main` is protected and only merged code is deployed. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Author

Created and maintained by **[Alejandro Lázaro Chueca](https://github.com/alazaroc)**.

## License

Code released under the [MIT license](LICENSE) © 2026 Alejandro Lázaro Chueca.

AWS, Amazon Web Services and related logos are trademarks of Amazon.com, Inc. or its affiliates. This project is a community initiative and is not affiliated with or endorsed by AWS. Names and brands of the User Groups belong to their respective organizers.
