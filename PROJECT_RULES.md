# PROJECT_RULES.md

## Project Identity

### Name and Description

- **Project name:** Stonker Bot for Discord (`discord-stonker-bot`)
- **Description:** A modular, self-hosted, all-purpose Discord bot for community safety,
  moderation, automation, and content operations, managed from a browser control panel.
- **Primary languages:** TypeScript, SQL, and POSIX shell
- **Frameworks / runtimes:** Node.js, discord.js, Express, React with Vite, PostgreSQL,
  Docusaurus, and Docker with s6-overlay

### Repository URL

- **URL:** https://github.com/mrjackyliang/discord-stonker-bot

## Repository Structure

### Repository Layout

```text
discord-stonker-bot/
|-- .changelog/          - Pending changelog fragments for nova utility changelog
|-- .github/             - Nova-generated workflows, issue templates, and funding
|-- apps/
|   |-- bot/             - Bot, web, worker, and migration processes plus the control panel
|   `-- docs/            - Docusaurus documentation workspace
|-- assets/              - Repository brand assets
|-- conventions/         - Nova-generated coding conventions
|-- packages/
|   `-- docker/          - s6 appliance assembly: manifest, project overrides, generated rootfs
|-- scripts/             - Root maintenance and Nova-linking scripts
|-- tests/               - Root project-contract tests
|-- Dockerfile           - Nova-generated appliance build
|-- compose.yml          - Nova-generated local appliance deployment
|-- nova.config.json     - Nova project identity, workspaces, workflows, and environment
`-- package.json         - Nova monorepo root manifest
```

### Source Structure

- `apps/bot/src/` holds the process entry points (bot, web, worker, migrate, healthcheck).
- `apps/bot/src/lib/` owns feature modules, persistence, credentials, panel accounts, the
  worker scheduler, and notification payloads.
- `apps/bot/src/lib/chat-platform/` is the project-owned chat-platform boundary; it alone
  imports `discord.js`.
- `apps/bot/src/lib/notifiers/` holds one adapter per notification service.
- `apps/bot/src/routes/` owns the control panel's HTTP API routes.
- `apps/bot/src/web/` owns the React control panel and invite pages, with styles in
  `web/styles/`.
- `apps/bot/src/types/` mirrors source declarations, with test declarations under
  `apps/bot/src/types/tests/`.
- `apps/bot/src/tests/` holds the unit and route tests, mirroring the source path (for
  example, `src/lib/` tests live in `src/tests/lib/`); `apps/bot/src/tests/support/`
  holds shared test harnesses.
- `apps/bot/migrations/` holds the PostgreSQL schema migrations.
- `apps/bot/examples/` holds legacy configuration fixtures used by the starter
  configuration and end-to-end tests.
- `apps/bot/tests/` holds the Playwright end-to-end suite and notifier contract tests.
- `packages/docker/project/` holds project-owned appliance overrides (PostgreSQL
  preparation, migrations, state preparation); `packages/docker/rootfs/` and
  `packages/docker/workspace-manifests/` are generated.

### Key Files

| File                                          | Purpose                                                                                                     | When to modify                                                        |
|-----------------------------------------------|-------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------|
| `nova.config.json`                            | Project identity, workspaces, workflows, environment variables, and recipes                                 | Through `nova utility configure` when project settings change         |
| `packages/docker/manifest.json`               | Source for the generated `Dockerfile`, `compose.yml`, s6 services, images, volumes, and runtime environment | When appliance services, images, packages, or Compose settings change |
| `apps/bot/src/lib/runtime.ts`                 | Validated runtime environment and the fixed control panel port                                              | When a runtime setting is added or its bounds change                  |
| `apps/bot/src/lib/feature-catalog.ts`         | The catalog of features and their settings keys                                                             | When a feature is added or removed                                    |
| `apps/bot/src/lib/legacy-import.ts`           | Import of legacy `config.json` sections                                                                     | When a legacy section's mapping changes                               |
| `apps/bot/migrations/`                        | PostgreSQL schema                                                                                           | When persistent data changes; add a new migration                     |
| `apps/docs/docs/migration/feature-matrix.mdx` | Mapping of legacy sections to features                                                                      | When a legacy section's handling changes                              |

## Build and Tooling

### Prerequisites

| Tool                | Version source                         | Purpose                          |
|---------------------|----------------------------------------|----------------------------------|
| Node.js             | `engines` in `package.json`            | Runs Nova, the bot, and the docs |
| npm                 | `packageManager` in `package.json`     | Installs workspaces              |
| Docker with Compose | `packages/docker/manifest.json` images | Builds and runs the appliance    |

### Commands

Run from the repository root unless noted.

| Command                                                | What it does                                                                                                   |
|--------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|
| `npm run dev`                                          | Runs the bot (tsx watch plus Vite) and the docs site in development mode                                       |
| `npm run check`                                        | Runs lint, type, and test checks in every workspace, including the Dockerfile check and state-preparation test |
| `npm run build`                                        | Builds the bot (transpile plus `vite build`), the docs site, and the Compose image                             |
| `npm run deploy`                                       | Runs only the root `deploy:container` script, because no workspace defines `deploy`                            |
| `npm run deploy:container`                             | `docker compose up --build --detach` for the local appliance                                                   |
| `npm run mock --workspace discord-stonker-bot-app-bot` | Serves the control panel against the mock API                                                                  |
| `npm run e2e --workspace discord-stonker-bot-app-bot`  | Builds the appliance image and runs the Playwright suite                                                       |
| `npm run i18n --workspace discord-stonker-bot-docs`    | Syncs and checks docs translations                                                                             |

### Environment Variables

Variables are declared under `environment` in `nova.config.json` and passed to the
container by `packages/docker/manifest.json`. `apps/bot/src/lib/runtime.ts` validates the
runtime settings and their bounds. The Bot Token and integration credentials are not
environment variables; operators enter them in the control panel.

| Variable                                                                      | Required | Sensitive | Purpose                                                         |
|-------------------------------------------------------------------------------|----------|-----------|-----------------------------------------------------------------|
| `PUID`, `PGID`                                                                | No       | No        | User and group that run the appliance services                  |
| `TZ`                                                                          | No       | No        | Container time zone                                             |
| `POSTGRES_DB`, `POSTGRES_USER`                                                | No       | No        | Database and role names                                         |
| `BOT_CONTROL_POLL_INTERVAL_MS`                                                | No       | No        | How often the bot checks for lifecycle and settings changes     |
| `WORKER_POLL_INTERVAL_MS`                                                     | No       | No        | Worker polling interval                                         |
| `JOB_ATTEMPT_LIMIT`                                                           | No       | No        | Attempts before a queued job gives up                           |
| `DATABASE_MAX_CONNECTIONS`                                                    | No       | No        | Connection pool size per service                                |
| `IMAGE_NAME`                                                                  | No       | No        | Image name Compose builds and runs                              |
| `MIGRATIONS_DIRECTORY`, `STARTER_CONFIGURATION`, `POSTGRES_RUNTIME_DIRECTORY` | No       | No        | Fixed in-container paths set by `packages/docker/manifest.json` |
| `NOVA_INSTALLATION_KEY_FILE`                                                  | No       | No        | Path to the installation key that encrypts stored credentials   |

## Workspace Rules

### Workspace Inventory

| Workspace           | Package                           | Role    | Policy    | Responsibility                                             |
|---------------------|-----------------------------------|---------|-----------|------------------------------------------------------------|
| `./`                | `discord-stonker-bot-project`     | project | freezable | Root orchestration, contract tests, and `deploy:container` |
| `./apps/bot`        | `discord-stonker-bot-app-bot`     | app     | trackable | Bot, web, worker, migrations, and control panel            |
| `./apps/docs`       | `discord-stonker-bot-docs`        | docs    | freezable | Documentation site                                         |
| `./packages/docker` | `discord-stonker-bot-tool-docker` | tool    | freezable | Appliance assembly and image build                         |

### Versioning and Release Model

Only `apps/bot` is versioned (trackable); the other workspaces are freezable.
`nova.config.json` sets `versionStrategy` to semver with `lockStepVersioning`, and
`settings.changelog.workspaceOrder` sets the changelog order.

### Manifest and Configuration Rules

- Change appliance services, images, packages, volumes, and Compose settings in
  `packages/docker/manifest.json`, and appliance behavior in `packages/docker/project/`.
  The root `Dockerfile` and `compose.yml`, `packages/docker/rootfs/`, and
  `packages/docker/workspace-manifests/` are regenerated from them by
  `nova recipe docker sync-image`.
- Keep the PostgreSQL specialization in `packages/docker/project/` when merging Nova
  scaffold updates; do not replace it or its stable commands with generic helpers.
- Add a runtime setting to `environmentSchema` in `apps/bot/src/lib/runtime.ts`, to
  `nova.config.json`, and to `packages/docker/manifest.json` together.

### Naming Conventions

<!-- Record repository-specific naming rules that are not already owned by conventions/*.md. Write a user-approved departure as "Exception to conventions/<file>.md:" followed by the rule and the reason. -->

### Do / Don't

**Do:**
- Keep Discord objects, event names, permissions, REST routes, and asset URL conventions
  inside `apps/bot/src/lib/chat-platform/`; feature modules consume only project types.
- Keep every third-party notification API behind its adapter in
  `apps/bot/src/lib/notifiers/`; `notifications.ts` owns payload building and the public
  notification functions, not service requests.

**Don't:**
- Leave dormant handlers, dependencies, or configuration keys for a removed capability.
- Silently reinterpret a legacy configuration key; document the mapping in the feature
  matrix.

## Architecture and Data

### Architecture

- The appliance runs PostgreSQL, a migration step, and the bot, web, and worker
  processes under s6-overlay in one container.
- Keep the client bootstrap and event kernel small. Feature modules own their commands,
  event handlers, scheduled jobs, validation, and cleanup.
- Register a module only after its configuration validates and all required Discord
  permissions, intents, and external credentials are known.
- Separate chat-platform adapters from domain decisions so moderation and routing
  behavior can be unit-tested without a live client.
- Represent scheduled jobs explicitly, give each one a stable identity, and prevent
  duplicate registration across reconnects.
- Centralize outbound Discord and provider rate-limit handling rather than adding ad hoc
  delays inside features.
- Avoid shared mutable caches between unrelated capabilities. When shared state is
  necessary, give it an owner and a defined lifecycle.
- Keep external provider clients behind narrow adapters with timeouts and typed results.

### Data Flow and Ownership

- PostgreSQL owns configuration, feature state, panel accounts, the job queue, and
  service heartbeats; the schema lives in `apps/bot/migrations/`.
- Persistent state lives in the `/config` data volume (database and keys); nothing that
  must survive replacement lives elsewhere in the container.
- The worker delivers queued posts, RSS items, and operator alerts from the durable job
  queue.

### Error Strategy

<!-- Explain how each architectural layer reports, propagates, records, and presents failures. -->

## Project Guardrails

### Security, Privacy, and Secrets

- Validate configuration before signing in to Discord or starting background jobs.
- Operator-managed credentials, including the Bot Token and notification destination
  secrets (tokens, passwords, webhook URLs), enter through the authenticated control
  panel and are encrypted with the installation key before persistence. Never commit,
  render back, log, or bake them into the image.
- If the installation key is lost, stored secrets are removed and their destinations stay
  paused until the secrets are entered again.
- A missing optional module configuration disables that module cleanly; a malformed
  enabled module fails with a path-specific, actionable error.
- Never expose tokens, webhook URLs, member-private data, or raw provider errors in
  public Discord responses.

### Platform and Domain Rules

#### Feature Admission

A new capability is admitted only when:

1. A current user or operator problem is documented.
2. The required Discord permissions and intents are proportionate.
3. Configuration can be validated at startup.
4. Failure is isolated from unrelated modules.
5. Automated tests can cover its core decisions.
6. Its external API and maintenance burden are acceptable.

#### Docker and Operations

- Supervised services run as `PUID`/`PGID` (`runAsRoot: false` in
  `packages/docker/manifest.json`); use a read-only filesystem where practical.
- The container health check calls the control panel's `/ready` route, which follows the
  database. Publish Discord Gateway readiness separately so a stopped or misconfigured bot
  does not make the control plane unavailable.
- Handle SIGTERM and SIGINT by stopping schedules, draining bounded work, destroying the
  Discord client, and exiting within the container grace period.
- Emit structured, redacted logs with module and operation context.
- Send operator alerts to destinations configured in the control panel when the bot
  can't sign in, drops off Discord or comes back, a job gives up, panel sign-in locks an
  address out, or saved secrets are removed. Deliver them through the durable job queue,
  10 seconds per try with retries 30 seconds apart, so a slow or failing service never
  blocks the bot.

#### Discord Safety Guardrails

- Request only intents needed by enabled capabilities; privileged intents require an
  explicit feature justification.
- Check both Discord permissions and the configured trusted-role policy before every
  privileged action.
- Make destructive or bulk actions confirmable, bounded, auditable, and safe to retry.
- Treat Discord IDs as opaque strings and validate all interaction and message input.
- Do not assume cached members, messages, channels, or roles are complete.
- Respect interaction response deadlines and use deferred replies for longer work.
- Sanitize mentions and allowed-mention behavior in relayed or automated content.
- Handle disconnect, reconnect, and duplicate delivery without repeating irreversible
  actions.
- Keep per-server settings and access scoped to the server; the control panel serves
  several servers.

### Compatibility

- Legacy `config.json` files are imported through the control panel's backup wizard
  (`apps/bot/src/lib/legacy-import.ts`); the feature matrix records how each legacy
  section maps.
- Provider implementations removed from the bot remain only in Git history and migration
  fixtures.

## Testing and Verification

### Test Strategy

- Place Vitest tests in `apps/bot/src/tests/` at the path that mirrors the source file,
  with their types in the mirrored `apps/bot/src/types/tests/` folder; never place a test
  next to its source.
- Unit-test domain decisions with Discord objects represented by small fixtures or
  adapters.
- Integration-test module registration, configuration failure, permissions, scheduling,
  and graceful shutdown.
- Use contract tests around external provider adapters; do not make ordinary tests depend
  on live Discord or third-party APIs.
- Include tests for retries, duplicate events, partial caches, rate limits, and denied
  permissions where relevant.
- Never exercise real moderation actions against a production guild during automated
  verification.

### Required Verification

For appliance changes, run `npm run e2e --workspace discord-stonker-bot-app-bot` to
verify the image starts with the starter configuration and stops cleanly.

## Documentation and Ownership

### Documentation Structure

- `apps/docs/` is the user-facing documentation site, published to GitHub Pages. Its
  `docs/` folder is split into getting started, control panel, features, operations,
  migration, reference, and contributing; `blog/` holds release posts.
- `VISION.md` owns product purpose and direction; `PROJECT_RULES.md` owns the repository's
  operating rules.

### Ownership and Maintenance

- Nova generates `README.md` files, `.env.sample`, `.gitignore`, `.dockerignore`,
  `.github/`, the root `Dockerfile` and `compose.yml`, `packages/docker/rootfs/`,
  `packages/docker/workspace-manifests/`, and `CHANGELOG.md` files (from `.changelog/`
  fragments). Change their sources (`nova.config.json`, `packages/docker/manifest.json`,
  `packages/docker/project/`) instead.
- When a feature or legacy mapping changes, update its feature page and the feature
  matrix in `apps/docs/`.

## Publishing and Deployment

### Release Process

<!-- Describe only the release steps unique to this repository, without embedding a release number or a mutable tool version. The general release flow lives in conventions/nova.md; commit, tag, push, publish, and deployment remain user decisions. -->

### CI/CD Workflows

| Workflow file                                                         | Trigger                 | What it does                                                                                                         |
|-----------------------------------------------------------------------|-------------------------|----------------------------------------------------------------------------------------------------------------------|
| `.github/workflows/nova-publish-project.yml`                          | GitHub release, manual  | Checks and builds, builds multi-platform images, pushes to Docker Hub and GHCR, and deploys the docs to GitHub Pages |
| `.github/workflows/nova-check-sponsor-gated-issues-sponsor-check.yml` | Issues, issue comments  | Gates issues by sponsorship                                                                                          |
| `.github/workflows/nova-lock-inactive-issues-lock-inactive.yml`       | Weekly schedule, manual | Locks inactive issues                                                                                                |

### Environments

| Environment  | URL / Identifier                                          | Purpose                |
|--------------|-----------------------------------------------------------|------------------------|
| Docker Hub   | https://hub.docker.com/r/mrjackyliang/discord-stonker-bot | Public appliance image |
| GHCR         | `ghcr.io/mrjackyliang/discord-stonker-bot`                | Public appliance image |
| GitHub Pages | https://mrjackyliang.github.io/discord-stonker-bot/       | Documentation site     |

## Additional Project Rules

### Shared Console Foundation

The console's shell, navigation, primitives, dialogs, sign-in and security views (including
passkeys and TOTP), API tokens, notifications, formatting, toasts, theme, and shared stylesheets
are copies shared by cbnventures/outpost, mrjackyliang/pfsense-actions,
mrjackyliang/transmission-vpn, and mrjackyliang/discord-stonker-bot. Change shared behavior in
all four repositories together.
