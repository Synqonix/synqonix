<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.png">
  <img alt="Synqonix" src=".github/assets/logo.png" height="64">
</picture>

**Project management built for developers.**<br>
Plan sprints, track tasks, chat with your team, and start work from your editor.

**[synqonix.com](https://synqonix.com)**

[![CI](https://github.com/abdullahqasim01/synqonix/actions/workflows/ci.yml/badge.svg)](https://github.com/abdullahqasim01/synqonix/actions/workflows/ci.yml)
[![License: FSL-1.1-ALv2](https://img.shields.io/badge/license-FSL--1.1--ALv2-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-7e28db.svg)](CONTRIBUTING.md)

</div>

<p align="center">
  <video src=".github/assets/synqonix-explainer.mp4" poster=".github/assets/synqonix-explainer-poster.jpg" width="860" controls muted>
    <a href=".github/assets/synqonix-explainer.mp4">
      <img alt="Watch the Synqonix explainer video" src=".github/assets/synqonix-explainer-poster.jpg" width="860">
    </a>
  </video>
</p>

## Why Synqonix

Synqonix keeps tasks, sprints and team chat in one place. In **VS Code**, pick a task and choose **Start task** to make it your current task. Starting a task leaves your Git branch unchanged. Choose **Create branch** to create a local branch or select an existing one. Linking a branch to the task requires a GitHub repository connected to the project.

You can self-host Synqonix. Its source is available under the [Functional Source License](https://fsl.software) (FSL-1.1-ALv2).

## Features

- **Tasks** — epics, stories, tasks, bugs and sub-tasks with keys like `SYN-123`; markdown descriptions, acceptance criteria, checklists, labels, custom fields, attachments, comments with @mentions, time tracking, task templates and recurring tasks.
- **Views** — list, Kanban board (drag and drop), calendar and timeline; saved views and filters.
- **Agile** — backlog planning, estimates, releases, milestones and roadmap. Scrum projects also support sprints, burndown and velocity.
- **Chat** — channels, threads, reactions, direct messages and file sharing, live over WebSockets, with task links inside messages.
- **GitHub** — branches, commits, pull requests and CI status shown on tasks; a merged pull request can move a task to Done. With issue sync enabled, GitHub issue events can create tasks and sync open/closed state.
- **Notifications and search** — in-app inbox, email digests, muting; one search across tasks, comments, messages and people (only what you may see).
- **Reports and automation** — workspace and project reports, HMAC-signed outbound webhooks, rules for task creation and status changes, and an audit log.
- **Import and export** — export tasks as CSV or JSON. Import Synqonix exports, Jira CSV or GitHub issues CSV.
- **Teams and permissions** — workspaces, teams, roles (Owner, Admin, Member, Viewer), private projects, personal API tokens.
- **VS Code extension** (separate repository, [synqonix-vscode-extension](https://github.com/Synqonix/synqonix-vscode-extension)) — task trees (mine, sprint, backlog, recent), task page, *Start task*, optional branch creation and linking, status bar timer, commit-message prefill, notifications.

<details>
<summary>More screenshots</summary>

| Task | Dark mode |
|---|---|
| <img src=".github/assets/screenshot-task.png" width="420"> | <img src=".github/assets/screenshot-dark.png" width="420"> |

</details>

## Try it with Docker (one command)

You only need **Docker**:

```bash
git clone https://github.com/abdullahqasim01/synqonix.git
cd synqonix
docker compose up --build
```

Then open **<http://localhost:3000>**, create an account, and open the verification email in the local mailbox at <http://localhost:6245>; the link signs you in when opened in the same browser. In another browser, you’ll be asked for a password. To start with a sample workspace, run `docker compose --profile demo up --build` and sign in as `demo@synqonix.local` / `demo-password-123`.

This starts Postgres, the API, the web app and [Dev-Remail](https://github.com/abdullahqasim01/Dev-Remail) (a local Resend-compatible mailbox, so no real email is sent), applies the database migrations automatically, and keeps your data in Docker volumes (`docker compose down -v` wipes it). It uses fixed development secrets over plain HTTP, so it is for trying Synqonix and for local use; for a real deployment see [Deploying](#deploying).

## Quick start (development)

To work on the code you run the apps yourself with hot reload. You need **Node.js 22**, **npm**, and **Docker** (for Postgres and a local mail inbox only).

```bash
git clone https://github.com/abdullahqasim01/synqonix.git
cd synqonix
docker compose -f docker-compose.dev.yml up -d   # Postgres 17.9 on :5432, Dev-Remail mailbox on :6245

# API  → http://localhost:4000  (Swagger UI at /docs)
cd api
cp .env.example .env
npm ci
npx prisma migrate deploy
npm run start:dev

# Web  → http://localhost:3000   (in a second terminal from the repository root)
cd web
cp .env.example .env.local
npm ci
npm run dev
```

With both services running, you can seed a workspace, a Scrum project and an active sprint from the repository root.

```bash
node api/scripts/seed-demo.mjs       # then sign in as demo@synqonix.local / demo-password-123
```

Emails (verification, password reset, notifications) are sent with the Resend SDK to Dev-Remail; read them at <http://localhost:6245>.

## The VS Code extension

Install the [VS Code extension](https://github.com/Synqonix/synqonix-vscode-extension) and sign in through your browser or with a personal API token. For a self-hosted instance, set `synqonix.apiUrl` and `synqonix.webUrl` before signing in.

By default, **Start task** assigns the task to you and moves a To Do task to the first available in-progress status. You can change both actions in settings and optionally start a timer. To work on a branch later, run **Synqonix: Create or link branch**.

## Repository layout

Two independent apps, each with its own `package.json` and lockfile (no root package, no workspaces):

| Folder | What it is | Stack |
|---|---|---|
| [`api/`](api) | REST + WebSocket API | NestJS, Prisma, PostgreSQL, Socket.IO, JWT, Resend, S3-compatible storage |
| [`web/`](web) | Web app | Next.js (App Router), Tailwind, typed API client |

The API publishes an OpenAPI document (`api/openapi.json`); `web` generates its typed client from it (`npm run generate:api`). Nothing is imported across app folders.

## Deploying

- **Anywhere with Docker:** `docker-compose.prod.yml` (production settings and secrets) runs Postgres, the API and the web app. See [docs/deployment.md](docs/deployment.md) for configuration, upgrades, backups and observability.
- **Hosted deployment** — [example setup](docs/deploy-free-tier.md) with Vercel, Northflank, Neon, Resend and Filebase. Check current plan limits and prices before deploying.
- **File storage** supports local disk and S3-compatible storage. The S3 backend issues short-lived presigned links for uploads and downloads so the bucket can stay private.

## Documentation

| | |
|---|---|
| [User guide](docs/user-guide.md) | First steps and daily use |
| [Deployment](docs/deployment.md) | Docker, environment reference, upgrades, backups |
| [Free-tier deployment](docs/deploy-free-tier.md) | Vercel, Northflank, Neon, Resend, Filebase |
| [GitHub integration](docs/github-integration.md) | Creating and configuring the GitHub App |
| [Test plan](docs/test-plan.md) | Running every automated suite and the manual checklist |

## Quality

- API: unit tests plus an end-to-end suite against a real Postgres (authentication checks for documented routes, realtime, GitHub webhooks, storage, and more).
- Web: unit tests and Playwright browser tests (critical flows, CSP, accessibility scan with axe).
- Security: nonce-based Content-Security-Policy, rate limits, signed webhooks, destination checks for outbound webhooks, secret checks at boot, dependency audit and secret scanning in CI. See [SECURITY.md](SECURITY.md).

## Roadmap and known gaps

The accessibility scan currently flags low-contrast text on **My Tasks**.

### Planned improvements

- Bulk import of existing issues directly from the GitHub API. Today you can import a CSV or enable webhook sync for new issues.
- User-defined project templates.
- Per-workspace retention settings; more automation triggers (assignment, due dates, GitHub events); configurable dashboards.
- Planning poker.
- Publishing the VS Code extension (now in its own repository) to the Marketplace and Open VSX.

## Contributing

Contributions are welcome — bug reports, ideas and pull requests. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md).

## License

[Functional Source License, Version 1.1, ALv2 Future License](LICENSE) (FSL-1.1-ALv2): free to use, modify and self-host for any purpose other than a competing use — you may not offer it to others as a commercial product or service that substitutes for Synqonix. Each version becomes available under the Apache License 2.0 two years after its release. It is [Fair Source](https://fair.io), not open source. The Synqonix name and logo are not covered by the license grant (see [NOTICE](NOTICE)).
