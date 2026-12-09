import {
  describe,
  expect,
  it,
} from 'vitest';

import { chatPlatformIntents } from '../../lib/chat-platform/index.js';
import { prepareMessageRoutingFeatures } from '../../lib/message-routing-features.js';

import type { Lib_MessageRoutingFeatures_PrepareMessageRoutingFeatures_Returns } from '../../types/lib/message-routing-features.d.ts';
import type {
  Tests_Lib_MessageRoutingFeatures_CreateSecretResolver_Returns,
  Tests_Lib_MessageRoutingFeatures_CreateSecretResolver_SecretValues,
  Tests_Lib_MessageRoutingFeatures_ResolveNoSecret_Key,
  Tests_Lib_MessageRoutingFeatures_ResolveNoSecret_Returns,
  Tests_Lib_MessageRoutingFeatures_SecretValues,
} from '../../types/tests/lib/message-routing-features.test.d.ts';

/**
 * Message Routing Features - Create Secret Resolver.
 *
 * Creates the same narrow lookup contract used by the Gateway bootstrap.
 * Test values remain inert and never contact their example endpoints.
 *
 * @param {Tests_Lib_MessageRoutingFeatures_CreateSecretResolver_SecretValues} secretValues - Secret values.
 *
 * @private
 *
 * @returns {Tests_Lib_MessageRoutingFeatures_CreateSecretResolver_Returns}
 *
 * @since 4.0.0
 */
function createSecretResolver(
  secretValues: Tests_Lib_MessageRoutingFeatures_CreateSecretResolver_SecretValues,
): Tests_Lib_MessageRoutingFeatures_CreateSecretResolver_Returns {
  return (key) => secretValues[key];
}

/**
 * Message Routing Features - Resolve No Secret.
 *
 * Models an installation without imported integration credentials.
 * Missing lookups let failure-isolation behavior run deterministically.
 *
 * @param {Tests_Lib_MessageRoutingFeatures_ResolveNoSecret_Key} _key - Key.
 *
 * @private
 *
 * @returns {Tests_Lib_MessageRoutingFeatures_ResolveNoSecret_Returns}
 *
 * @since 4.0.0
 */
function resolveNoSecret(
  _key: Tests_Lib_MessageRoutingFeatures_ResolveNoSecret_Key,
): Tests_Lib_MessageRoutingFeatures_ResolveNoSecret_Returns {
  return undefined;
}

/**
 * Message Routing Features - Message Routing Feature Preparation.
 *
 * Verifies encrypted destinations, isolated failures, and conditional intents.
 * Ordinary tests never contact Discord channels or webhook endpoints.
 *
 * @since 4.0.0
 */
describe('message routing feature preparation', () => {
  it('keeps message access disabled when routing features are disabled', () => {
    expect(prepareMessageRoutingFeatures({
      features: {
        'message-copiers': {
          configuration: [],
          enabled: false,
        },
        'message-proxies': {
          configuration: [],
          enabled: false,
        },
      },
    }, resolveNoSecret)).toMatchObject({
      activeFeatureKeys: [],
      configurationErrors: [],
      intents: [],
    });

    return;
  });

  it('compiles channel and encrypted webhook routes', () => {
    const secretValues: Tests_Lib_MessageRoutingFeatures_SecretValues = {
      'copier-webhook': 'https://discord.com/api/webhooks/1197999215838773279/copier-token',
      'proxy-webhook': 'https://discord.com/api/webhooks/1209383231867326487/proxy-token',
    };
    const prepared: Lib_MessageRoutingFeatures_PrepareMessageRoutingFeatures_Returns = prepareMessageRoutingFeatures({
      features: {
        'message-copiers': {
          configuration: [{
            'allowed-channels': [{
              'channel-id': '1209383231867326487',
            }],
            'destinations': [
              {
                channel: {
                  'channel-id': '1197999049811439729',
                },
                method: 'discord-channel',
              },
              {
                method: 'discord-webhook',
                webhook: {
                  url: {
                    $secret: 'copier-webhook',
                  },
                  username: 'News desk',
                },
              },
            ],
            'include-attachments': true,
            'message': [
              '%MESSAGE_CONTENT%',
              '%MESSAGE_URL%',
            ].join('\n'),
            'name': 'Reviewed alerts',
            'regex': {
              flags: 'i',
              pattern: '^announcement',
            },
          }],
          enabled: true,
        },
        'message-proxies': {
          configuration: [{
            channel: {
              'channel-id': '1209383231867326487',
            },
            name: 'Approved bot announcements',
            replacements: [{
              'flags': 'i',
              'pattern': '^approved: ',
              'replace-with': '',
            }],
            webhook: {
              'webhook-url': {
                $secret: 'proxy-webhook',
              },
            },
          }],
          enabled: true,
        },
      },
    }, createSecretResolver(secretValues));

    expect(prepared['activeFeatureKeys']).toEqual([
      'message-copiers',
      'message-proxies',
    ]);

    expect(prepared['configurationErrors']).toEqual([]);

    expect(prepared['intents']).toEqual([
      chatPlatformIntents['GuildMessages'],
      chatPlatformIntents['MessageContent'],
    ]);

    return;
  });

  it('isolates a missing proxy secret from a channel-only copier', () => {
    const prepared: Lib_MessageRoutingFeatures_PrepareMessageRoutingFeatures_Returns = prepareMessageRoutingFeatures({
      features: {
        'message-copiers': {
          configuration: [{
            destinations: [{
              channel: {
                'channel-id': '1197999049811439729',
              },
              method: 'discord-channel',
            }],
            name: 'Channel copy',
            regex: {
              pattern: 'alert',
            },
          }],
          enabled: true,
        },
        'message-proxies': {
          configuration: [{
            channel: {
              'channel-id': '1209383231867326487',
            },
            name: 'Missing secret',
            webhook: {
              'webhook-url': {
                $secret: 'missing-webhook',
              },
            },
          }],
          enabled: true,
        },
      },
    }, resolveNoSecret);

    expect(prepared['activeFeatureKeys']).toEqual(['message-copiers']);

    expect(prepared['configurationErrors']).toHaveLength(1);

    expect(prepared['configurationErrors'][0]).toContain('message-proxies');

    return;
  });

  it('rejects a non-canonical proxy webhook URL next to its field', () => {
    const secretValues: Tests_Lib_MessageRoutingFeatures_SecretValues = {
      'proxy-webhook': 'https://discord.com/api/webhooks/1209383231867326487/proxy-token?wait=true',
    };
    const prepared: Lib_MessageRoutingFeatures_PrepareMessageRoutingFeatures_Returns = prepareMessageRoutingFeatures({
      features: {
        'message-proxies': {
          configuration: [{
            channel: {
              'channel-id': '1209383231867326487',
            },
            name: 'Query string proxy',
            webhook: {
              'webhook-url': {
                $secret: 'proxy-webhook',
              },
            },
          }],
          enabled: true,
        },
      },
    }, createSecretResolver(secretValues));

    expect(prepared['activeFeatureKeys']).toEqual([]);

    expect(prepared['configurationErrors']).toHaveLength(1);

    expect(prepared['configurationErrors'][0]).toContain('0.webhook.webhook-url: Enter a Discord webhook URL, starting with https://discord.com/api/webhooks/.');

    return;
  });

  return;
});
