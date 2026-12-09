# VISION.md

## Purpose

### Origin

The legacy Stonker Bot for Discord showed that community safety, moderation, scheduled
content, and external feeds belong in one bot, but it grew into one large configuration
file and event surface. Stonker Bot for Discord keeps that community knowledge while
making features modular, testable, observable, and safe to operate in a container.

### Problem Statement

Active Discord communities often combine high message volume, time-sensitive
information, impersonation and scam risk, repetitive moderation, scheduled content, and
several external feeds. Single-purpose bots handle isolated pieces, which leaves server
operators coordinating overlapping tools and inconsistent configuration.

### Target Audience

- **Community operators** - Administrators who need dependable moderation, content
  organization, alerts, and scheduled information in an active Discord server.
- **Moderators** - Trusted users who need focused tools for raids, impersonation,
  suspicious behavior, roles, messages, threads, and voice channels.
- **Self-hosters** - Operators who want a documented Docker deployment with explicit
  configuration, health reporting, and predictable upgrades.
- **Contributors** - Developers who need feature boundaries clear enough to change one
  capability without understanding the entire bot.

### Value Proposition

Stonker Bot for Discord is a modular, self-hosted, all-purpose operations bot designed
around the needs of active Discord communities. It combines safety, moderation, content
automation, and optional integrations in one observable service without treating every
legacy feature as mandatory or coupling every event to one monolithic initializer.

## Product Direction

### Principles

- **Community safety first** - Anti-raid, impersonation, scam, and permission behavior
  must fail predictably and explain actions to authorized operators.
- **Modular by configuration** - A disabled capability should not register handlers,
  request privileges, start schedules, or initialize third-party clients.
- **Least privilege** - Discord intents, bot permissions, API credentials, and container
  privileges should match the enabled capabilities.
- **Operator clarity** - Startup validation, structured logs, health state, and error
  messages should identify the affected feature without exposing secrets or member data.
- **Respect Discord as the interface** - Prefer native interactions, embeds, threads,
  permissions, and application commands over parallel interfaces without a clear need.
- **Deliberate compatibility** - Preserve a legacy behavior only after its user value,
  safety, and migration cost are understood.

### Scope

- **Community safety:** anti-raid, impersonator alerts, scammer alerts, and
  suspicious-word detection.
- **Moderation and server operations:** audit notifications, regex rules, affiliate
  cleanup, role synchronization, permission toggles, and server tools exposed as slash
  commands.
- **Content automation:** scheduled posts, message copiers and proxies, thread bumping,
  auto replies, role messages, and event broadcasts.
- **Integrations and web applications:** RSS feeds, invite pages, and signed webhooks
  served from the control panel.
- **Operations:** a browser control panel for enabling features per server, operator
  alerts, backup export and import (including an older `config.json`), and a
  self-hosted Docker appliance.

The feature catalog in `apps/bot/src/lib/feature-catalog.ts` defines the available
features, and `apps/docs/docs/migration/feature-matrix.mdx` records what became of each
legacy configuration section.

### Explicit Non-Goals

- Porting legacy configuration sections line by line.
- Preserving old configuration keys when a clearer migration can be documented.
- Requesting every privileged gateway intent for features that are not enabled.
- Separate HTTP or HTTPS servers for web helpers, or EJS invite templates; web
  applications run on the control panel's port.
- Shipping social integrations whose APIs, terms, or maintenance burden have not been
  re-evaluated.
- Market data, such as gas prices, earnings calendars, or trending symbols.
- Hosted multi-tenant bot operation.

## Product Design

### Core Capabilities

The product combines a modular event and command kernel, typed per-server feature
configuration, community-safety and content modules, external provider adapters, a
browser control panel, structured operations with operator alerts, and a reproducible
self-hosted appliance.

### User Experience

Discord remains the primary user interface for members and moderators, who interact
through native Discord commands, components, permissions, messages, and threads.
Operators configure servers and features, manage access, and read health and logs in the
control panel.

### Domain Model

<!-- Define the durable entities, relationships, states, or concepts that shape the product. Use a diagram or table when it improves clarity. -->

## Positioning

### Alternatives

<!-- Identify realistic alternatives, including doing nothing or using a manual workflow. State what each alternative does well. -->

### Differentiators

| Stonker Bot for Discord                                      | Generic bot collections                                    |
|--------------------------------------------------------------|------------------------------------------------------------|
| One modular operating model for a whole community            | Separate bots with unrelated permissions and configuration |
| Safety and impersonation workflows treated as core concerns  | General moderation features without safety workflows       |
| Capabilities register only when explicitly enabled           | Broad permissions and handlers commonly enabled by default |
| Legacy breadth is curated through an explicit feature matrix | Feature count is treated as the primary measure of value   |

## Risks and Future

### Risks

<!-- Record assumptions, technical constraints, adoption risks, or product risks that could materially affect success. -->

### Open Questions

- Which legacy capabilities are still used and who depends on each one.
- Which interactions become application commands, message components, or scheduled jobs.
- Which webhook and social providers beyond RSS remain viable.
- The minimum privileged intents and Discord permissions for each retained module.

### Roadmap

<!-- Describe the sequence of outcomes the project should pursue without hard-coding release numbers or dates. Remove an outcome once it ships and describe it in the canonical section that now owns it. -->

### Success Criteria

<!-- Describe the observable outcomes that would indicate the project is succeeding or failing. -->

## Marketing Copy

### Tagline

Run a safer, sharper community from one focused Discord bot.

### Elevator Pitch

Stonker Bot for Discord is a self-hosted, all-purpose operations bot for Discord communities.
It brings moderation, community safety, content automation, and optional integrations into
a modular service that operators can understand. It favors least privilege, observable
behavior, and a focused capability set over a sprawling configuration file.

### Key Features

- **Community safety modules** - Coordinate raid, impersonation, scam, and suspicious
  activity workflows with explicit operator controls.
- **Practical moderation tools** - Give trusted roles focused actions for recurring
  server-management work.
- **Content automation** - Schedule and route approved content without assembling
  several unrelated bots.
- **Optional integrations** - Add selected, supportable feeds, such as RSS, without
  making external APIs a requirement for the core bot.
- **Container-native operation** - Deploy a health-aware bot through a reproducible
  Docker image with externalized state and secrets.
- **Operator alerts** - Tell operators through ntfy, Telegram, Discord, email, and other
  services when the bot can't sign in, drops off Discord, comes back, or a job gives up.

### Voice

<!-- Record words, phrases, claims, or tones that product and documentation copy should use or avoid. -->

## Glossary

| Term                     | Definition                                                                                                                                                    |
|--------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Capability               | One independently enabled unit of bot behavior, such as RSS delivery or impersonation alerts.                                                                 |
| Feature matrix           | The documentation page mapping each legacy configuration section to its feature in the rewrite, or to its removal.                                            |
| Operator                 | A person responsible for configuring, deploying, and supervising the bot.                                                                                     |
| Trusted role             | A Discord role explicitly authorized to invoke a privileged bot action.                                                                                       |
| Event kernel             | The small layer that starts the client and registers enabled commands, events, and jobs.                                                                      |
| Notification destination | One place operator alerts go, such as an ntfy topic, a Discord webhook, or an email inbox, with the events it receives.                                       |
| Legacy bot               | The earlier bot that ran from a `config.json` file; its sections can be imported through the backup wizard, and removed provider code remains in Git history. |

## Additional Vision Notes

<!--
Place genuinely project-specific vision material here under descriptive third-level headings.
Do not create additional second-level sections. Prefer a canonical section above whenever one
fits, and do not use this section as a duplicate backlog or implementation log.
-->
