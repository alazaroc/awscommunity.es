# AWS deployment

Local deployment with a single script. For the CI/CD pipeline and the optional custom domain see [`.github/DEPLOYMENT.md`](../.github/DEPLOYMENT.md).

The full local deployment is orchestrated by a single script. It requires Node.js 22, AWS CLI, SAM CLI and a valid AWS session:

```bash
bash scripts/deploy.sh all --alert-email your-email@example.com
# Optional: also prepares OIDC and the GitHub Environment
bash scripts/deploy.sh all --alert-email your-email@example.com --github-repository owner/repository
```

The script:

1. Stores reusable configuration under `/community-spain/prod/` in SSM Parameter Store.
2. Deploys private S3 and CloudFront through `infrastructure/site.yaml` in `us-east-1`. The site is served from the CloudFront domain; a custom domain is optional (see [Custom domain](../.github/DEPLOYMENT.md#custom-domain-optional)).
3. With a custom domain, also discovers its Route 53 Hosted Zone and creates the ACM certificate and DNS records.
4. Deploys DynamoDB, the snapshots S3 bucket, SNS and the Lambdas through SAM.
5. Runs the public 2026 backfill per User Group and a first daily ingestion.
6. Builds Astro, publishes to S3 and invalidates CloudFront.

Partial, resumable commands:

```bash
bash scripts/deploy.sh configure --alert-email other-email@example.com
bash scripts/deploy.sh infrastructure
bash scripts/deploy.sh backend
bash scripts/deploy.sh backfill
bash scripts/deploy.sh backfill --force  # also repeats groups already completed
bash scripts/deploy.sh daily
bash scripts/deploy.sh site
bash scripts/deploy.sh all --dry-run
```

Up to five SNS recipients are supported. Each address must confirm once through the email sent by AWS; that anti-spam step cannot be automated. SES is not required.

The Scheduler uses `cron(0 21 * * ? *)` with the `Europe/Madrid` time zone, so it runs once a day at 21:00 even across daylight-saving changes. The backfill is not part of that daily run.

## Continuous deployment
The `pipeline.yml` workflow (lint, tests, build and production deploy) is included. Detailed configuration is in [`.github/DEPLOYMENT.md`](../.github/DEPLOYMENT.md).

The workflow assumes the AWS role through GitHub OIDC and then reuses the configuration stored in SSM. The `production` Environment only needs the `AWS_ROLE_FOR_GITHUB_DEPLOYMENTS` variable (role ARN). The region (`eu-west-1`) is pinned in the workflow.

There is no need to duplicate the email, bucket, snapshot URL or CloudFront ID in GitHub. The permanent frontend and its AWS resources are independent from `2026.awscommunity.es` and every future edition.

## Resource tags

`scripts/deploy.sh` tags every stack, and CloudFormation propagates the tags to its resources: `environment`, `iac` (`sam` or `cloudformation`), `project` (`awscommunity-es`), `repository` (override with `REPOSITORY_URL` in a fork), `type` (`backend`, `frontend` or `shared`) and `version` (from `package.json`). The SSM parameters created by the script get the same tags (`iac=script`, `type=shared`).
