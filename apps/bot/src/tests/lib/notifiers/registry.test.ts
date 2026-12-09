import {
  describe,
  expect,
  it,
} from 'vitest';

import { Runner as AppriseNotifier } from '../../../lib/notifiers/apprise.js';
import { Runner as DiscordNotifier } from '../../../lib/notifiers/discord.js';
import { Runner as EmailNotifier } from '../../../lib/notifiers/email.js';
import { Runner as GotifyNotifier } from '../../../lib/notifiers/gotify.js';
import { Runner as MatrixNotifier } from '../../../lib/notifiers/matrix.js';
import { Runner as NtfyReverseProxyNotifier } from '../../../lib/notifiers/ntfy-reverse-proxy.js';
import { Runner as NtfyNotifier } from '../../../lib/notifiers/ntfy.js';
import { Runner as PushoverNotifier } from '../../../lib/notifiers/pushover.js';
import { Runner as NotifierRegistry } from '../../../lib/notifiers/registry.js';
import { Runner as SlackNotifier } from '../../../lib/notifiers/slack.js';
import { Runner as TelegramNotifier } from '../../../lib/notifiers/telegram.js';
import { Runner as WebhookNotifier } from '../../../lib/notifiers/webhook.js';

import type {
  Tests_Lib_Notifiers_Registry_Cases,
  Tests_Lib_Notifiers_Registry_CreateTarget_Returns,
  Tests_Lib_Notifiers_Registry_CreateTarget_Service,
  Tests_Lib_Notifiers_Registry_UnknownService,
} from '../../../types/tests/lib/notifiers/registry.test.d.ts';

/**
 * Registry - HTTP Cases.
 *
 * Pairs every service that posts over HTTP with the adapter class that should
 * handle it.
 *
 * @since 4.2.3
 */
const httpCases: Tests_Lib_Notifiers_Registry_Cases = [
  {
    adapter: AppriseNotifier,
    service: 'apprise',
  },
  {
    adapter: DiscordNotifier,
    service: 'discord',
  },
  {
    adapter: GotifyNotifier,
    service: 'gotify',
  },
  {
    adapter: MatrixNotifier,
    service: 'matrix',
  },
  {
    adapter: NtfyNotifier,
    service: 'ntfy',
  },
  {
    adapter: NtfyReverseProxyNotifier,
    service: 'ntfy-reverse-proxy',
  },
  {
    adapter: PushoverNotifier,
    service: 'pushover',
  },
  {
    adapter: SlackNotifier,
    service: 'slack',
  },
  {
    adapter: TelegramNotifier,
    service: 'telegram',
  },
  {
    adapter: WebhookNotifier,
    service: 'webhook',
  },
];

/**
 * Registry - Create Target.
 *
 * Builds a stored notification destination for one service with no settings
 * or secrets filled in.
 *
 * @param {Tests_Lib_Notifiers_Registry_CreateTarget_Service} service - Service.
 *
 * @returns {Tests_Lib_Notifiers_Registry_CreateTarget_Returns}
 *
 * @since 4.2.3
 */
function createTarget(service: Tests_Lib_Notifiers_Registry_CreateTarget_Service): Tests_Lib_Notifiers_Registry_CreateTarget_Returns {
  return {
    secrets: {},
    service,
    settings: {},
  };
}

/**
 * Registry - Notifier Registry.
 *
 * Checks that each stored destination is handed to the adapter that owns its
 * service, for both delivery and field validation.
 *
 * @since 4.2.3
 */
describe('notifier registry', () => {
  it('builds the matching adapter for every http service', () => {
    for (const httpCase of httpCases) {
      expect(NotifierRegistry.createHttp(createTarget(httpCase['service']))).toBeInstanceOf(httpCase['adapter']);

      expect(NotifierRegistry.create(createTarget(httpCase['service']))).toBeInstanceOf(httpCase['adapter']);
    }

    return;
  });

  it('builds the smtp adapter for email and refuses it as an http adapter', () => {
    expect(NotifierRegistry.create(createTarget('email'))).toBeInstanceOf(EmailNotifier);

    expect(() => NotifierRegistry.createHttp(createTarget('email'))).toThrow('does not have an HTTP request.');

    return;
  });

  it('asks the owning adapter to validate each field', () => {
    for (const httpCase of httpCases) {
      for (const value of [
        'https://notify.example.com/hook',
        'not a url',
      ]) {
        expect(NotifierRegistry.validate(httpCase['service'], 'url', value)).toBe(httpCase['adapter'].validate('url', value));
      }
    }

    expect(NotifierRegistry.validate('email', 'to', 'not an address')).toBe(EmailNotifier.validate('to', 'not an address'));

    expect(NotifierRegistry.validate('gotify', 'url', 'ftp://push.example.com')).toBe(false);

    expect(NotifierRegistry.validate('gotify', 'url', 'https://push.example.com')).toBe(true);

    return;
  });

  it('rejects fields for a service it does not know', () => {
    const unknownService: Tests_Lib_Notifiers_Registry_UnknownService = JSON.parse('"fax"');

    expect(NotifierRegistry.validate(unknownService, 'url', 'https://fax.example.com')).toBe(false);

    expect(() => NotifierRegistry.createHttp(createTarget(unknownService))).toThrow('does not have an HTTP request.');

    return;
  });

  it('lists the field definitions of every service', () => {
    expect(Object.keys(NotifierRegistry.getDefinitions()).sort()).toEqual([
      'apprise',
      'discord',
      'email',
      'gotify',
      'matrix',
      'ntfy',
      'ntfy-reverse-proxy',
      'pushover',
      'slack',
      'telegram',
      'webhook',
    ]);

    return;
  });

  return;
});
