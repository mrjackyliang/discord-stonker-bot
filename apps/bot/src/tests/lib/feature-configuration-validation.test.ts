import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { getFeatureCatalog } from '../../lib/feature-catalog.js';
import {
  isFeatureConfigurationValid,
  validateFeatureConfiguration,
} from '../../lib/feature-configuration-validation.js';

import type {
  Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_ChannelId,
  Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_Returns,
  Tests_Lib_FeatureConfigurationValidation_Issues,
  Tests_Lib_FeatureConfigurationValidation_MessageAt_Configuration,
  Tests_Lib_FeatureConfigurationValidation_MessageAt_FeatureKey,
  Tests_Lib_FeatureConfigurationValidation_MessageAt_Field,
  Tests_Lib_FeatureConfigurationValidation_MessageAt_Issue,
  Tests_Lib_FeatureConfigurationValidation_MessageAt_Returns,
  Tests_Lib_FeatureConfigurationValidation_OutputSpy,
  Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Key,
  Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Returns,
  Tests_Lib_FeatureConfigurationValidation_RoleSyncEvents,
} from '../../types/tests/lib/feature-configuration-validation.test.d.ts';

/**
 * Feature Configuration Validation - Create Proxy Configuration.
 *
 * Builds one message proxy whose webhook URL is a stored secret reference.
 * The channel ID can be swapped for an invalid one.
 *
 * @param {Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_ChannelId} channelId - Channel id.
 *
 * @returns {Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_Returns}
 *
 * @since 4.0.0
 */
function createProxyConfiguration(channelId: Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_ChannelId): Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_Returns {
  return [{
    channel: {
      'channel-id': channelId,
    },
    name: 'Announcements',
    webhook: {
      'webhook-url': {
        $secret: 'proxy-webhook',
      },
    },
  }];
}

/**
 * Feature Configuration Validation - Resolve Proxy Secret.
 *
 * Returns a real-looking Discord webhook URL for the proxy's secret key.
 * Any other key has no value.
 *
 * @param {Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Key} key - Key.
 *
 * @returns {Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Returns}
 *
 * @since 4.0.0
 */
function resolveProxySecret(key: Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Key): Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Returns {
  if (key !== 'proxy-webhook') {
    return undefined;
  }

  return 'https://discord.com/api/webhooks/1209383231867326487/proxy-token';
}

/**
 * Feature Configuration Validation - Message At.
 *
 * Checks one feature's settings and returns the message shown at one field,
 * or nothing when that field has no problem.
 *
 * @param {Tests_Lib_FeatureConfigurationValidation_MessageAt_FeatureKey}    featureKey    - Feature key.
 * @param {Tests_Lib_FeatureConfigurationValidation_MessageAt_Configuration} configuration - Configuration.
 * @param {Tests_Lib_FeatureConfigurationValidation_MessageAt_Field}         field         - Field.
 *
 * @returns {Tests_Lib_FeatureConfigurationValidation_MessageAt_Returns}
 *
 * @since 4.2.3
 */
function messageAt(featureKey: Tests_Lib_FeatureConfigurationValidation_MessageAt_FeatureKey, configuration: Tests_Lib_FeatureConfigurationValidation_MessageAt_Configuration, field: Tests_Lib_FeatureConfigurationValidation_MessageAt_Field): Tests_Lib_FeatureConfigurationValidation_MessageAt_Returns {
  const issue: Tests_Lib_FeatureConfigurationValidation_MessageAt_Issue = validateFeatureConfiguration(featureKey, configuration, undefined).find((entry) => entry['field'] === field);

  return (issue !== undefined) ? issue['message'] : undefined;
}

/**
 * Feature Configuration Validation - Role Sync Events.
 *
 * One complete sync-roles event that passes the schema on its own.
 * Tests reuse it so only the timeout changes between cases.
 *
 * @since 4.2.3
 */
const roleSyncEvents: Tests_Lib_FeatureConfigurationValidation_RoleSyncEvents = [{
  'has-some-roles': true,
  'name': 'Members',
  'some-roles': [{
    'role-id': '1209383231867326487',
  }],
  'to-add-roles': [{
    'role-id': '1197999049190674442',
  }],
}];

/**
 * Feature Configuration Validation - Feature Configuration Validation.
 *
 * Checks settings with each feature's schema, then its compiler with real secret values.
 * Every issue path starts with "configuration".
 *
 * @since 4.0.0
 */
describe('feature configuration validation', () => {
  it('reports an issue for an empty configuration of every catalog feature', () => {
    for (const definition of getFeatureCatalog()) {
      const issues: Tests_Lib_FeatureConfigurationValidation_Issues = validateFeatureConfiguration(definition['key'], null, () => undefined);

      expect(issues.length).toBeGreaterThan(0);

      for (const issue of issues) {
        expect(issue['path'][0]).toBe('configuration');

        expect(issue['field']).toBe(issue['path'].join('.'));
      }
    }

    return;
  });

  it('accepts a complete feature configuration', () => {
    expect(validateFeatureConfiguration('auto-replies', [{
      channels: [{
        'channel-id': '1197999049190674442',
      }],
      name: 'Greeting',
      payloads: [{
        content: 'Welcome!',
      }],
      regex: {
        flags: 'i',
        pattern: '^hello$',
      },
      reply: true,
    }], () => undefined)).toEqual([]);

    return;
  });

  it('explains schema problems in plain words at the field that has them', () => {
    expect(validateFeatureConfiguration('message-proxies', createProxyConfiguration('general'), () => undefined)).toEqual([{
      field: 'configuration.0.channel.channel-id',
      message: 'Enter a Discord ID (17 to 20 digits).',
      path: [
        'configuration',
        '0',
        'channel',
        'channel-id',
      ],
    }]);

    expect(validateFeatureConfiguration('anti-raid', {
      'auto-ban': {
        usernames: [{
          username: 'Discord Support',
        }],
      },
    }, () => undefined)).toEqual([{
      field: 'configuration.auto-ban.channel',
      message: 'Fill in this section.',
      path: [
        'configuration',
        'auto-ban',
        'channel',
      ],
    }]);

    return;
  });

  it('rejects settings the compiler refuses even when their shape is valid', () => {
    expect(validateFeatureConfiguration('regex-rules', [{
      match: true,
      name: 'Invalid expression',
      regex: {
        flags: 'i',
        pattern: '[',
      },
    }], () => undefined)).toEqual([{
      field: 'configuration.0.regex',
      message: 'Regular expression pattern or flags are invalid.',
      path: [
        'configuration',
        '0',
        'regex',
      ],
    }]);

    return;
  });

  it('compiles with the real secret values', () => {
    expect(validateFeatureConfiguration('message-proxies', createProxyConfiguration('1209383231867326487'), resolveProxySecret)).toEqual([]);

    expect(validateFeatureConfiguration('message-proxies', createProxyConfiguration('1209383231867326487'), () => 'not-a-webhook')).toEqual([{
      field: 'configuration.0.webhook.webhook-url',
      message: 'Enter a Discord webhook URL, starting with https://discord.com/api/webhooks/.',
      path: [
        'configuration',
        '0',
        'webhook',
        'webhook-url',
      ],
    }]);

    return;
  });

  it('keeps the compiler\'s rejection logs out of a settings check', () => {
    const output: Tests_Lib_FeatureConfigurationValidation_OutputSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

    try {
      expect(validateFeatureConfiguration('message-proxies', createProxyConfiguration('1209383231867326487'), () => 'not-a-webhook')).toHaveLength(1);

      expect(output).not.toHaveBeenCalled();
    } finally {
      output.mockRestore();
    }

    return;
  });

  it('checks only the schema without a secret resolver', () => {
    expect(validateFeatureConfiguration('message-proxies', createProxyConfiguration('1209383231867326487'), undefined)).toEqual([]);

    expect(validateFeatureConfiguration('message-proxies', createProxyConfiguration('general'), undefined)).toHaveLength(1);

    return;
  });

  it('stages legacy imports with a placeholder secret', () => {
    expect(isFeatureConfigurationValid('message-proxies', createProxyConfiguration('1209383231867326487'), () => 'https://discord.com/api/webhooks/1197999215838773279/fixture-token')).toBe(true);

    expect(isFeatureConfigurationValid('message-proxies', createProxyConfiguration('general'), () => 'https://discord.com/api/webhooks/1197999215838773279/fixture-token')).toBe(false);

    return;
  });

  it('explains a missing or wrongly typed value by what the field expects', () => {
    expect(messageAt('auto-replies', [{
      name: 'Greeting',
      regex: { pattern: '^hello$' },
    }], 'configuration.0.payloads')).toBe('Add at least one.');

    expect(messageAt('auto-replies', [{
      payloads: [{ content: 'Welcome!' }],
      regex: { pattern: '^hello$' },
    }], 'configuration.0.name')).toBe('Enter a value.');

    expect(messageAt('auto-replies', [{
      name: 'Greeting',
      payloads: [{ content: 'Welcome!' }],
      regex: { pattern: '^hello$' },
      reply: 'yes',
    }], 'configuration.0.reply')).toBe('Choose on or off.');

    expect(messageAt('auto-replies', [{
      name: 42,
      payloads: [{ content: 'Welcome!' }],
      regex: { pattern: '^hello$' },
    }], 'configuration.0.name')).toBe('Enter text.');

    expect(messageAt('auto-replies', [{
      name: 'Greeting',
      payloads: [{ content: 'Welcome!' }],
      regex: '^hello$',
    }], 'configuration.0.regex')).toBe('This value has the wrong shape.');

    expect(messageAt('sync-roles', {
      events: roleSyncEvents,
      timeout: 'ten',
    }, 'configuration.timeout')).toBe('Enter a number.');

    expect(messageAt('web-applications', {
      'invite-generator': {
        options: {
          'max-age': 1.5,
          'max-uses': 1,
          'path': '/invite',
        },
        recaptcha: {
          'secret-key': { $secret: 'recaptcha-secret' },
          'site-key': 'site-key',
        },
      },
    }, 'configuration.invite-generator.options.max-age')).toBe('Enter a whole number.');

    return;
  });

  it('explains values outside their allowed size or range', () => {
    expect(messageAt('auto-replies', [{
      name: '',
      payloads: [{ content: 'Welcome!' }],
      regex: { pattern: '^hello$' },
    }], 'configuration.0.name')).toBe('Enter a value.');

    expect(messageAt('auto-replies', [{
      name: 'Greeting',
      payloads: [],
      regex: { pattern: '^hello$' },
    }], 'configuration.0.payloads')).toBe('Add at least one.');

    expect(messageAt('auto-replies', [{
      name: 'x'.repeat(101),
      payloads: [{ content: 'Welcome!' }],
      regex: { pattern: '^hello$' },
    }], 'configuration.0.name')).toBe('Use 100 characters or fewer.');

    expect(messageAt('broadcast-alerts', [{
      'channel': { 'channel-id': '1209383231867326487' },
      'entity-types': [
        'EXTERNAL',
        'STAGE_INSTANCE',
        'VOICE',
        'VOICE',
      ],
      'message': 'Going live',
      'name': 'Live alerts',
      'status': 'ACTIVE',
    }], 'configuration.0.entity-types')).toBe('Use 3 or fewer.');

    expect(messageAt('sync-roles', {
      events: roleSyncEvents,
      timeout: -1,
    }, 'configuration.timeout')).toBe('Use 0 or more.');

    expect(messageAt('sync-roles', {
      events: roleSyncEvents,
      timeout: 31,
    }, 'configuration.timeout')).toBe('Use 30 or less.');

    expect(messageAt('rss-feeds', [{
      'fetch-on': { dates: [0] },
    }], 'configuration.0.fetch-on.dates.0')).toBe('Use 1 or more.');

    return;
  });

  it('explains values in the wrong format or outside the listed choices', () => {
    expect(messageAt('rss-feeds', [{
      'allowed-urls': ['not a url'],
    }], 'configuration.0.allowed-urls.0')).toBe('Enter a full URL, starting with https://.');

    expect(messageAt('toggle-perms', [{
      'name': 'Weekend lock',
      'skip-dates': ['2027-13-01'],
    }], 'configuration.0.skip-dates.0')).toBe('Use a date like 2027-01-31.');

    expect(messageAt('web-applications', {
      'invite-generator': {
        options: {
          'max-age': 300,
          'max-uses': 1,
          'path': '/nope',
        },
        recaptcha: {
          'secret-key': { $secret: 'recaptcha-secret' },
          'site-key': 'site-key',
        },
      },
    }, 'configuration.invite-generator.options.path')).toBe('Use a path like /invite or /join/members.');

    expect(messageAt('web-applications', {
      'map-webhooks': [{
        channel: { 'channel-id': '1209383231867326487' },
        name: 'Orders',
        path: '/hooks/orders',
      }],
    }, 'configuration.map-webhooks.0.path')).toBe('Use a path like /webhooks/orders.');

    expect(messageAt('role-messages', [{
      channel: { 'channel-id': '1209383231867326487' },
      direction: 'up',
      name: 'Welcome',
      payload: { content: 'Welcome!' },
      role: { 'role-id': '1209383231867326487' },
    }], 'configuration.0.direction')).toBe('Choose one of the options.');

    expect(messageAt('message-copiers', [{
      destinations: [{ method: 'carrier-pigeon' }],
    }], 'configuration.0.destinations.0.method')).toBe('Choose a valid option.');

    expect(messageAt('sync-roles', {
      events: [{
        'has-some-roles': true,
        'name': 'Members',
        'some-roles': [{
          'role-id': '1209383231867326487',
        }],
      }],
      timeout: 5,
    }, 'configuration.events.0')).toBe('Exactly one of to-add-roles or to-remove-roles is required.');

    return;
  });

  return;
});
