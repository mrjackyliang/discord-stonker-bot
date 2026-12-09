import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  findExternalLinkHosts,
  prepareAuditFeatures,
  summarizeRoleChanges,
} from '../../lib/audit-features.js';
import {
  chatPlatformAssetUrlPattern,
  chatPlatformEvents,
  chatPlatformIntents,
} from '../../lib/chat-platform/index.js';
import { Runner as TestChatPlatformClient } from '../support/chat-platform.js';

import type { Lib_AuditFeatures_PrepareAuditFeatures_Returns } from '../../types/lib/audit-features.d.ts';
import type {
  Tests_Lib_AuditFeatures_Channel,
  Tests_Lib_AuditFeatures_Client,
  Tests_Lib_AuditFeatures_Contents,
  Tests_Lib_AuditFeatures_CreateAttachments_Names,
  Tests_Lib_AuditFeatures_CreateAttachments_Returns,
  Tests_Lib_AuditFeatures_CreateChannel_Returns,
  Tests_Lib_AuditFeatures_CreateChannel_Sendable,
  Tests_Lib_AuditFeatures_CreateGuild_Channel,
  Tests_Lib_AuditFeatures_CreateGuild_Identifier,
  Tests_Lib_AuditFeatures_CreateGuild_Returns,
  Tests_Lib_AuditFeatures_Event,
  Tests_Lib_AuditFeatures_Guild,
  Tests_Lib_AuditFeatures_LoggerModule,
  Tests_Lib_AuditFeatures_Mocks,
  Tests_Lib_AuditFeatures_Prepared,
  Tests_Lib_AuditFeatures_Register_Client,
  Tests_Lib_AuditFeatures_Register_Configuration,
  Tests_Lib_AuditFeatures_Register_Returns,
  Tests_Lib_AuditFeatures_SentContents_Channel,
  Tests_Lib_AuditFeatures_SentContents_Returns,
  Tests_Lib_AuditFeatures_Settle_Returns,
} from '../../types/tests/lib/audit-features.test.d.ts';

/**
 * Audit Features - Mocks.
 *
 * Stands in for the log writer so tests can check which failures were logged
 * without printing to the console.
 *
 * @since 4.2.3
 */
const mocks: Tests_Lib_AuditFeatures_Mocks = vi.hoisted(() => ({
  writeLog: vi.fn(),
}));

vi.mock('../../lib/logger.js', async (importOriginal) => ({
  ...(await importOriginal<Tests_Lib_AuditFeatures_LoggerModule>()),
  writeLog: mocks['writeLog'],
}));

/**
 * Audit Features - Guild Identifier.
 *
 * Identifies the invented server the listener tests run against.
 * Every member, channel, and message identifier below is invented as well.
 *
 * @since 4.2.3
 */
const GUILD_IDENTIFIER = '1197999049190674442';

/**
 * Audit Features - Other Guild Identifier.
 *
 * An invented second server whose events the listeners must ignore.
 * Events from it never reach the audit channel.
 *
 * @since 4.2.3
 */
const OTHER_GUILD_IDENTIFIER = '1197999049190674400';

/**
 * Audit Features - Audit Channel Identifier.
 *
 * The invented channel every audit route in these tests posts to.
 * Tests check the feature fetches it by this identifier.
 *
 * @since 4.2.3
 */
const AUDIT_CHANNEL_IDENTIFIER = '1209383231867326487';

/**
 * Audit Features - Create Channel.
 *
 * Builds the audit channel the feature fetches and posts to.
 * A channel that is not sendable makes the feature give up.
 *
 * @param {Tests_Lib_AuditFeatures_CreateChannel_Sendable} sendable - Sendable.
 *
 * @returns {Tests_Lib_AuditFeatures_CreateChannel_Returns}
 *
 * @since 4.2.3
 */
function createChannel(sendable: Tests_Lib_AuditFeatures_CreateChannel_Sendable): Tests_Lib_AuditFeatures_CreateChannel_Returns {
  return {
    isSendable: () => sendable,
    send: vi.fn().mockResolvedValue(undefined),
  };
}

/**
 * Audit Features - Create Guild.
 *
 * Builds a server whose channel lookup returns the given audit channel.
 * Member lookups reject until a test configures them.
 *
 * @param {Tests_Lib_AuditFeatures_CreateGuild_Identifier} identifier - Identifier.
 * @param {Tests_Lib_AuditFeatures_CreateGuild_Channel}    channel    - Channel.
 *
 * @returns {Tests_Lib_AuditFeatures_CreateGuild_Returns}
 *
 * @since 4.2.3
 */
function createGuild(identifier: Tests_Lib_AuditFeatures_CreateGuild_Identifier, channel: Tests_Lib_AuditFeatures_CreateGuild_Channel): Tests_Lib_AuditFeatures_CreateGuild_Returns {
  return {
    channels: {
      fetch: vi.fn().mockResolvedValue(channel),
    },
    id: identifier,
    members: {
      fetch: vi.fn().mockRejectedValue(new Error('Unknown Member')),
    },
  };
}

/**
 * Audit Features - Create Attachments.
 *
 * Builds the attachment collection of a message from a list of file names.
 * Only the size and map methods the feature reads are present.
 *
 * @param {Tests_Lib_AuditFeatures_CreateAttachments_Names} names - Names.
 *
 * @returns {Tests_Lib_AuditFeatures_CreateAttachments_Returns}
 *
 * @since 4.2.3
 */
function createAttachments(names: Tests_Lib_AuditFeatures_CreateAttachments_Names): Tests_Lib_AuditFeatures_CreateAttachments_Returns {
  return {
    map: (mapper) => names.map((name) => mapper({ name })),
    size: names.length,
  };
}

/**
 * Audit Features - Register.
 *
 * Enables the snitch feature with the given routes and registers its listeners
 * on a fresh test client.
 *
 * @param {Tests_Lib_AuditFeatures_Register_Configuration} configuration - Configuration.
 *
 * @returns {Tests_Lib_AuditFeatures_Register_Returns}
 *
 * @since 4.2.3
 */
function register(configuration: Tests_Lib_AuditFeatures_Register_Configuration): Tests_Lib_AuditFeatures_Register_Returns {
  const client: Tests_Lib_AuditFeatures_Register_Client = new TestChatPlatformClient();

  prepareAuditFeatures({
    features: {
      snitch: {
        configuration,
        enabled: true,
      },
    },
  }).register(client, GUILD_IDENTIFIER);

  return client;
}

/**
 * Audit Features - Sent Contents.
 *
 * Lists the text of every message the feature posted to a channel, in the
 * order the posts were made.
 *
 * @param {Tests_Lib_AuditFeatures_SentContents_Channel} channel - Channel.
 *
 * @returns {Tests_Lib_AuditFeatures_SentContents_Returns}
 *
 * @since 4.2.3
 */
function sentContents(channel: Tests_Lib_AuditFeatures_SentContents_Channel): Tests_Lib_AuditFeatures_SentContents_Returns {
  return channel['send'].mock.calls.map((call) => call[0]['content']);
}

/**
 * Audit Features - Settle.
 *
 * Waits long enough for every emitted event's asynchronous handler to finish,
 * so tests can also check that nothing was posted.
 *
 * @returns {Tests_Lib_AuditFeatures_Settle_Returns}
 *
 * @since 4.2.3
 */
async function settle(): Tests_Lib_AuditFeatures_Settle_Returns {
  await new Promise((resolve) => {
    setTimeout(resolve, 20);

    return;
  });

  return;
}

/**
 * Audit Features - Privacy Aware Audit Runtime.
 *
 * Verifies host-only link inspection, role differences, and intent admission.
 * No test stores message bodies or contacts a live Discord server.
 *
 * @since 4.0.0
 */
describe('privacy aware audit runtime', () => {
  it('reports unique external hosts after configured exclusions', () => {
    expect(findExternalLinkHosts(
      'See https://example.com/private?token=hidden and https://cdn.discordapp.com/file.png',
      [new RegExp(chatPlatformAssetUrlPattern, 'i')],
    )).toEqual(['example.com']);

    return;
  });

  it('summarizes deterministic role changes', () => {
    expect(summarizeRoleChanges(
      [
        'everyone',
        'old-role',
      ],
      [
        'everyone',
        'new-role',
      ],
    )).toEqual({
      added: ['new-role'],
      removed: ['old-role'],
    });

    return;
  });

  it('derives member, message, and content intents from enabled routes', () => {
    const prepared: Lib_AuditFeatures_PrepareAuditFeatures_Returns = prepareAuditFeatures({
      features: {
        snitch: {
          configuration: {
            'guild-join': {
              channel: {
                'channel-id': '1209383231867326487',
              },
            },
            'includes-link': {
              channel: {
                'channel-id': '1209383231867326487',
              },
            },
          },
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual(['snitch']);

    expect(prepared['intents']).toEqual([
      chatPlatformIntents['GuildMembers'],
      chatPlatformIntents['GuildMessages'],
      chatPlatformIntents['MessageContent'],
    ]);

    return;
  });

  return;
});

/**
 * Audit Features - Audit Configuration.
 *
 * Checks that missing, disabled, and invalid snitch settings register nothing
 * and explain what is wrong.
 *
 * @since 4.2.3
 */
describe('audit configuration', () => {
  beforeEach(() => {
    mocks['writeLog'].mockClear();

    return;
  });

  it('stays off when the snitch feature is missing or disabled', () => {
    const missing: Tests_Lib_AuditFeatures_Prepared = prepareAuditFeatures({
      features: [],
    });
    const disabled: Tests_Lib_AuditFeatures_Prepared = prepareAuditFeatures({
      features: {
        snitch: {
          configuration: {},
          enabled: false,
        },
      },
    });

    for (const prepared of [
      missing,
      disabled,
    ]) {
      expect(prepared['activeFeatureKeys']).toEqual([]);

      expect(prepared['configurationErrors']).toEqual([]);

      expect(prepared['intents']).toEqual([]);
    }

    return;
  });

  it('rejects settings without any route and names a bad channel field', () => {
    const empty: Tests_Lib_AuditFeatures_Prepared = prepareAuditFeatures({
      features: {
        snitch: {
          configuration: {},
          enabled: true,
        },
      },
    });
    const badChannel: Tests_Lib_AuditFeatures_Prepared = prepareAuditFeatures({
      features: {
        snitch: {
          configuration: {
            'guild-join': {
              channel: {
                'channel-id': 'general',
              },
            },
          },
          enabled: true,
        },
      },
    });

    expect(empty['configurationErrors']).toEqual(['snitch: At least one audit route is required.']);

    expect(empty['activeFeatureKeys']).toEqual([]);

    expect(empty['intents']).toEqual([]);

    expect(badChannel['configurationErrors']).toHaveLength(1);

    expect(badChannel['configurationErrors'][0]).toContain('snitch: guild-join.channel.channel-id: ');

    expect(mocks['writeLog']).toHaveBeenCalledWith('warn', 'bot', 'audit_feature_configuration_rejected', {
      featureKey: 'snitch',
      message: 'snitch: At least one audit route is required.',
    });

    return;
  });

  it('rejects an excluded link with an invalid regular expression', () => {
    const prepared: Tests_Lib_AuditFeatures_Prepared = prepareAuditFeatures({
      features: {
        snitch: {
          configuration: {
            'includes-link': {
              'channel': {
                'channel-id': AUDIT_CHANNEL_IDENTIFIER,
              },
              'excluded-links': [{
                name: 'Broken',
                regex: {
                  pattern: '(',
                },
              }],
            },
          },
          enabled: true,
        },
      },
    });

    expect(prepared['configurationErrors']).toEqual(['snitch: includes-link.excluded-links.0.regex: Regular expression pattern or flags are invalid.']);

    return;
  });

  it('asks only for message intents when only message routes are on', () => {
    const prepared: Tests_Lib_AuditFeatures_Prepared = prepareAuditFeatures({
      features: {
        snitch: {
          configuration: {
            'delete-message': {
              channel: {
                'channel-id': AUDIT_CHANNEL_IDENTIFIER,
              },
            },
          },
          enabled: true,
        },
      },
    });

    expect(prepared['intents']).toEqual([chatPlatformIntents['GuildMessages']]);

    return;
  });

  return;
});

/**
 * Audit Features - Audit Listeners.
 *
 * Sends stand-in Discord events through the registered listeners and checks
 * what lands in the audit channel.
 *
 * @since 4.2.3
 */
describe('audit listeners', () => {
  const route: Tests_Lib_AuditFeatures_Register_Configuration = {
    channel: {
      'channel-id': AUDIT_CHANNEL_IDENTIFIER,
    },
  };

  beforeEach(() => {
    mocks['writeLog'].mockClear();

    return;
  });

  it('posts joins and departures and skips other servers', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const otherGuild: Tests_Lib_AuditFeatures_Guild = createGuild(OTHER_GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'guild-join': route,
      'guild-leave': route,
    });
    const member: Tests_Lib_AuditFeatures_Event = {
      guild,
      id: '1182746392018374660',
      user: {
        createdTimestamp: 1_700_000_000_500,
      },
    };

    client.emit(chatPlatformEvents['GuildMemberAdd'], member);

    client.emit(chatPlatformEvents['GuildMemberRemove'], member);

    client.emit(chatPlatformEvents['GuildMemberAdd'], {
      ...member,
      guild: otherGuild,
    });

    client.emit(chatPlatformEvents['GuildMemberRemove'], {
      ...member,
      guild: otherGuild,
    });

    await settle();

    expect(sentContents(channel)).toEqual([
      [
        'Member joined the server.',
        'Member: <@1182746392018374660> (1182746392018374660)',
        'Account created: <t:1700000000:F>',
      ].join('\n'),
      [
        'Member left the server.',
        'Member: <@1182746392018374660> (1182746392018374660)',
      ].join('\n'),
    ]);

    expect(channel['send']).toHaveBeenCalledWith(expect.objectContaining({
      allowedMentions: {
        parse: [],
      },
    }));

    expect(guild['channels']['fetch']).toHaveBeenCalledWith(AUDIT_CHANNEL_IDENTIFIER);

    client.destroy();

    return;
  });

  it('reports nickname and role changes as separate posts', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'change-nickname': route,
      'role-change': route,
    });
    const oldMember: Tests_Lib_AuditFeatures_Event = {
      guild,
      id: '1182746392018374661',
      nickname: null,
      roles: {
        cache: new Map([
          [
            '1209383231867326480',
            true,
          ],
          [
            '1209383231867326481',
            true,
          ],
        ]),
      },
    };
    const newMember: Tests_Lib_AuditFeatures_Event = {
      guild,
      id: '1182746392018374661',
      nickname: 'A'.repeat(120),
      roles: {
        cache: new Map([
          [
            '1209383231867326480',
            true,
          ],
          [
            '1209383231867326482',
            true,
          ],
        ]),
      },
    };
    const onlyNickname: Tests_Lib_AuditFeatures_Event = {
      ...oldMember,
      nickname: 'Ace',
    };

    client.emit(chatPlatformEvents['GuildMemberUpdate'], oldMember, newMember);

    client.emit(chatPlatformEvents['GuildMemberUpdate'], onlyNickname, oldMember);

    client.emit(chatPlatformEvents['GuildMemberUpdate'], oldMember, oldMember);

    client.emit(chatPlatformEvents['GuildMemberUpdate'], oldMember, {
      ...newMember,
      guild: createGuild(OTHER_GUILD_IDENTIFIER, channel),
    });

    await settle();

    expect(sentContents(channel)).toEqual([
      [
        'Member nickname changed.',
        'Member: <@1182746392018374661> (1182746392018374661)',
        'Previous: none',
        `Current: ${'A'.repeat(100)}`,
      ].join('\n'),
      [
        'Member nickname changed.',
        'Member: <@1182746392018374661> (1182746392018374661)',
        'Previous: Ace',
        'Current: none',
      ].join('\n'),
      [
        'Member roles changed.',
        'Member: <@1182746392018374661> (1182746392018374661)',
        'Added: <@&1209383231867326482>',
        'Removed: <@&1209383231867326481>',
      ].join('\n'),
    ]);

    client.destroy();

    return;
  });

  it('shows none for the side of a role change that is empty', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'role-change': route,
    });
    const before: Tests_Lib_AuditFeatures_Event = {
      guild,
      id: '1182746392018374662',
      nickname: 'Same',
      roles: {
        cache: new Map(),
      },
    };
    const after: Tests_Lib_AuditFeatures_Event = {
      ...before,
      roles: {
        cache: new Map([[
          '1209383231867326483',
          true,
        ]]),
      },
    };

    client.emit(chatPlatformEvents['GuildMemberUpdate'], before, after);

    await settle();

    expect(sentContents(channel)).toEqual([[
      'Member roles changed.',
      'Member: <@1182746392018374662> (1182746392018374662)',
      'Added: <@&1209383231867326483>',
      'Removed: none',
    ].join('\n')]);

    client.destroy();

    return;
  });

  it('reports link hosts and attachment names from members only', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'includes-link': {
        'channel': {
          'channel-id': AUDIT_CHANNEL_IDENTIFIER,
        },
        'excluded-links': [{
          name: 'Discord files',
          regex: {
            flags: 'i',
            pattern: 'cdn\\.discordapp\\.com',
          },
        }],
      },
      'upload-attachment': route,
    });
    const message: Tests_Lib_AuditFeatures_Event = {
      attachments: createAttachments([
        'notes.txt',
        `${'b'.repeat(120)}.png`,
      ]),
      author: {
        bot: false,
        id: '1182746392018374663',
      },
      channelId: '1209383231867326490',
      content: 'See https://Example.com/a?token=secret and https://CDN.discordapp.com/x.png',
      guild,
      guildId: GUILD_IDENTIFIER,
      inGuild: () => true,
      system: false,
      url: 'https://discord.com/channels/1197999049190674442/1209383231867326490/1300000000000000000',
    };
    const plainMessage: Tests_Lib_AuditFeatures_Event = {
      ...message,
      attachments: createAttachments([]),
      content: 'Only https://cdn.discordapp.com/y.png here',
    };

    client.emit(chatPlatformEvents['MessageCreate'], message);

    client.emit(chatPlatformEvents['MessageCreate'], plainMessage);

    client.emit(chatPlatformEvents['MessageCreate'], {
      ...message,
      author: {
        bot: true,
        id: '1182746392018374651',
      },
    });

    client.emit(chatPlatformEvents['MessageCreate'], {
      ...message,
      system: true,
    });

    client.emit(chatPlatformEvents['MessageCreate'], {
      ...message,
      inGuild: () => false,
    });

    client.emit(chatPlatformEvents['MessageCreate'], {
      ...message,
      guildId: OTHER_GUILD_IDENTIFIER,
    });

    await settle();

    expect(sentContents(channel)).toEqual([
      [
        'Message contains an external link.',
        'Member: <@1182746392018374663> (1182746392018374663)',
        'Channel: <#1209383231867326490>',
        'Hosts: example.com',
        'Message: https://discord.com/channels/1197999049190674442/1209383231867326490/1300000000000000000',
      ].join('\n'),
      [
        'Message contains attachments.',
        'Member: <@1182746392018374663> (1182746392018374663)',
        'Channel: <#1209383231867326490>',
        `Files: notes.txt, ${'b'.repeat(100)}`,
        'Message: https://discord.com/channels/1197999049190674442/1209383231867326490/1300000000000000000',
      ].join('\n'),
    ]);

    client.destroy();

    return;
  });

  it('reports deletions without content and hides unknown authors', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'delete-message': route,
    });
    const message: Tests_Lib_AuditFeatures_Event = {
      author: {
        id: '1182746392018374664',
      },
      channelId: '1209383231867326491',
      guild,
      guildId: GUILD_IDENTIFIER,
      id: '1300000000000000001',
      partial: false,
    };

    client.emit(chatPlatformEvents['MessageDelete'], message);

    client.emit(chatPlatformEvents['MessageDelete'], {
      ...message,
      partial: true,
    });

    client.emit(chatPlatformEvents['MessageDelete'], {
      ...message,
      author: null,
    });

    client.emit(chatPlatformEvents['MessageDelete'], {
      ...message,
      guild: null,
    });

    client.emit(chatPlatformEvents['MessageDelete'], {
      ...message,
      guildId: OTHER_GUILD_IDENTIFIER,
    });

    await settle();

    expect(sentContents(channel)).toEqual([
      [
        'Message deleted.',
        'Message ID: 1300000000000000001',
        'Author ID: 1182746392018374664',
        'Channel: <#1209383231867326491>',
        'Content was not retained by the audit feature.',
      ].join('\n'),
      [
        'Message deleted.',
        'Message ID: 1300000000000000001',
        'Author ID: unknown',
        'Channel: <#1209383231867326491>',
        'Content was not retained by the audit feature.',
      ].join('\n'),
      [
        'Message deleted.',
        'Message ID: 1300000000000000001',
        'Author ID: unknown',
        'Channel: <#1209383231867326491>',
        'Content was not retained by the audit feature.',
      ].join('\n'),
    ]);

    client.destroy();

    return;
  });

  it('reports content edits only when a member changed the text', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'update-message': route,
    });
    const before: Tests_Lib_AuditFeatures_Event = {
      author: {
        bot: false,
        id: '1182746392018374665',
      },
      channelId: '1209383231867326492',
      content: 'first draft',
      guild,
      guildId: GUILD_IDENTIFIER,
      url: 'https://discord.com/channels/1197999049190674442/1209383231867326492/1300000000000000002',
    };
    const after: Tests_Lib_AuditFeatures_Event = {
      ...before,
      content: 'second draft',
    };

    client.emit(chatPlatformEvents['MessageUpdate'], before, after);

    client.emit(chatPlatformEvents['MessageUpdate'], before, before);

    client.emit(chatPlatformEvents['MessageUpdate'], before, {
      ...after,
      author: {
        bot: true,
        id: '1182746392018374651',
      },
    });

    client.emit(chatPlatformEvents['MessageUpdate'], before, {
      ...after,
      guild: null,
    });

    client.emit(chatPlatformEvents['MessageUpdate'], before, {
      ...after,
      guildId: OTHER_GUILD_IDENTIFIER,
    });

    await settle();

    expect(sentContents(channel)).toEqual([[
      'Message content changed.',
      'Member: <@1182746392018374665> (1182746392018374665)',
      'Channel: <#1209383231867326492>',
      'Message: https://discord.com/channels/1197999049190674442/1209383231867326492/1300000000000000002',
      'Content was not copied into the audit notification.',
    ].join('\n')]);

    client.destroy();

    return;
  });

  it('reports username changes only for members of this server', async () => {
    const channel: Tests_Lib_AuditFeatures_Channel = createChannel(true);
    const guild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, channel);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'change-username': route,
    });
    const oldUser: Tests_Lib_AuditFeatures_Event = {
      id: '1182746392018374666',
      username: null,
    };
    const newUser: Tests_Lib_AuditFeatures_Event = {
      id: '1182746392018374666',
      username: 'dana',
    };

    Reflect.set(client['guilds'], 'cache', {
      get: vi.fn().mockReturnValueOnce(guild).mockReturnValueOnce(guild).mockReturnValue(undefined),
    });

    guild['members']['fetch'].mockResolvedValueOnce({
      id: '1182746392018374666',
    });

    client.emit(chatPlatformEvents['UserUpdate'], oldUser, newUser);

    await settle();

    client.emit(chatPlatformEvents['UserUpdate'], oldUser, newUser);

    await settle();

    client.emit(chatPlatformEvents['UserUpdate'], oldUser, newUser);

    client.emit(chatPlatformEvents['UserUpdate'], newUser, newUser);

    await settle();

    expect(sentContents(channel)).toEqual([[
      'Member username changed.',
      'Member: <@1182746392018374666> (1182746392018374666)',
      'Previous: unknown',
      'Current: dana',
    ].join('\n')]);

    expect(guild['members']['fetch']).toHaveBeenCalledTimes(2);

    client.destroy();

    return;
  });

  it('logs a failure when the audit channel is missing or cannot take messages', async () => {
    const closedChannel: Tests_Lib_AuditFeatures_Channel = createChannel(false);
    const closedGuild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, closedChannel);
    const missingGuild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, null);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'guild-join': route,
      'guild-leave': route,
    });

    client.emit(chatPlatformEvents['GuildMemberAdd'], {
      guild: closedGuild,
      id: '1182746392018374667',
      user: {
        createdTimestamp: 1_700_000_000_000,
      },
    });

    client.emit(chatPlatformEvents['GuildMemberRemove'], {
      guild: missingGuild,
      id: '1182746392018374667',
    });

    await settle();

    expect(closedChannel['send']).not.toHaveBeenCalled();

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'audit_member_join_failed', {
      error: 'Configured audit channel is unavailable.',
      guildIdentifier: GUILD_IDENTIFIER,
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'audit_member_leave_failed', {
      error: 'Configured audit channel is unavailable.',
      guildIdentifier: GUILD_IDENTIFIER,
    });

    client.destroy();

    return;
  });

  it('logs failures from every other listener without leaking content', async () => {
    const missingGuild: Tests_Lib_AuditFeatures_Guild = createGuild(GUILD_IDENTIFIER, null);
    const client: Tests_Lib_AuditFeatures_Client = register({
      'change-nickname': route,
      'change-username': route,
      'delete-message': route,
      'update-message': route,
      'upload-attachment': route,
    });
    const author: Tests_Lib_AuditFeatures_Event = {
      bot: false,
      id: '1182746392018374668',
    };
    const message: Tests_Lib_AuditFeatures_Event = {
      attachments: createAttachments(['secret.txt']),
      author,
      channelId: '1209383231867326493',
      content: 'secret text',
      guild: missingGuild,
      guildId: GUILD_IDENTIFIER,
      id: '1300000000000000003',
      inGuild: () => true,
      partial: false,
      system: false,
      url: 'https://discord.com/channels/1197999049190674442/1209383231867326493/1300000000000000003',
    };

    Reflect.set(client['guilds'], 'cache', {
      get: () => missingGuild,
    });

    missingGuild['members']['fetch'].mockResolvedValue({
      id: author['id'],
    });

    client.emit(chatPlatformEvents['GuildMemberUpdate'], {
      guild: missingGuild,
      id: author['id'],
      nickname: 'old',
      roles: {
        cache: new Map(),
      },
    }, {
      guild: missingGuild,
      id: author['id'],
      nickname: 'new',
      roles: {
        cache: new Map(),
      },
    });

    client.emit(chatPlatformEvents['MessageCreate'], message);

    client.emit(chatPlatformEvents['MessageDelete'], message);

    client.emit(chatPlatformEvents['MessageUpdate'], message, {
      ...message,
      content: 'edited secret text',
    });

    client.emit(chatPlatformEvents['UserUpdate'], {
      id: author['id'],
      username: 'old',
    }, {
      id: author['id'],
      username: 'new',
    });

    await settle();

    const events: Tests_Lib_AuditFeatures_Contents = mocks['writeLog'].mock.calls
      .filter((call) => call[0] === 'error')
      .map((call) => call[2]);

    expect(new Set(events)).toEqual(new Set([
      'audit_member_update_failed',
      'audit_message_create_failed',
      'audit_message_delete_failed',
      'audit_message_update_failed',
      'audit_username_update_failed',
    ]));

    expect(events).toHaveLength(5);

    expect(JSON.stringify(mocks['writeLog'].mock.calls)).not.toContain('secret');

    client.destroy();

    return;
  });

  return;
});
