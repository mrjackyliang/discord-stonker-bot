import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  chatPlatformEvents,
  chatPlatformIntents,
} from '../../lib/chat-platform/index.js';
import {
  prepareMessageFeatures,
  truncateContent,
} from '../../lib/message-features.js';
import { Runner as TestChatPlatformClient } from '../support/chat-platform.js';

import type { Lib_MessageFeatures_PrepareMessageFeatures_Returns } from '../../types/lib/message-features.d.ts';
import type {
  Tests_Lib_MessageFeatures_Channel,
  Tests_Lib_MessageFeatures_Client,
  Tests_Lib_MessageFeatures_CreateChannel_Returns,
  Tests_Lib_MessageFeatures_CreateChannel_Sendable,
  Tests_Lib_MessageFeatures_CreateMessage_AlertChannel,
  Tests_Lib_MessageFeatures_CreateMessage_Overrides,
  Tests_Lib_MessageFeatures_CreateMessage_Returns,
  Tests_Lib_MessageFeatures_Embed,
  Tests_Lib_MessageFeatures_LoggerModule,
  Tests_Lib_MessageFeatures_Message,
  Tests_Lib_MessageFeatures_Messages,
  Tests_Lib_MessageFeatures_Mocks,
  Tests_Lib_MessageFeatures_Prepared,
  Tests_Lib_MessageFeatures_Register_Client,
  Tests_Lib_MessageFeatures_Register_Returns,
  Tests_Lib_MessageFeatures_Register_Settings,
  Tests_Lib_MessageFeatures_Settle_Returns,
  Tests_Lib_MessageFeatures_TruncatedContent,
} from '../../types/tests/lib/message-features.test.d.ts';

/**
 * Message Features - Mocks.
 *
 * Stands in for the log writer so tests can check which failures were logged
 * without printing to the console.
 *
 * @since 4.2.3
 */
const mocks: Tests_Lib_MessageFeatures_Mocks = vi.hoisted(() => ({
  writeLog: vi.fn(),
}));

vi.mock('../../lib/logger.js', async (importOriginal) => ({
  ...(await importOriginal<Tests_Lib_MessageFeatures_LoggerModule>()),
  writeLog: mocks['writeLog'],
}));

/**
 * Message Features - Guild Identifier.
 *
 * Identifies the invented server the listener tests run against.
 * Every member, role, channel, and message identifier below is invented as well.
 *
 * @since 4.2.3
 */
const GUILD_IDENTIFIER = '1197999049190674442';

/**
 * Message Features - Alert Channel Identifier.
 *
 * The invented moderator channel that receives moderation alerts.
 * Tests check the alert embeds posted there.
 *
 * @since 4.2.3
 */
const ALERT_CHANNEL_IDENTIFIER = '1209383231867326487';

/**
 * Message Features - General Channel Identifier.
 *
 * The invented channel most test messages are posted in.
 * Channel-limited rules point at it or away from it.
 *
 * @since 4.2.3
 */
const GENERAL_CHANNEL_IDENTIFIER = '1209383231867326401';

/**
 * Message Features - Moderator Role Identifier.
 *
 * The invented role that rules exclude from cleanup.
 * Members holding it are left alone.
 *
 * @since 4.2.3
 */
const MODERATOR_ROLE_IDENTIFIER = '1209383231867326480';

/**
 * Message Features - Create Channel.
 *
 * Builds a channel the feature can post alerts or replies to.
 * A channel that is not sendable makes the feature give up.
 *
 * @param {Tests_Lib_MessageFeatures_CreateChannel_Sendable} sendable - Sendable.
 *
 * @returns {Tests_Lib_MessageFeatures_CreateChannel_Returns}
 *
 * @since 4.2.3
 */
function createChannel(sendable: Tests_Lib_MessageFeatures_CreateChannel_Sendable): Tests_Lib_MessageFeatures_CreateChannel_Returns {
  return {
    isSendable: () => sendable,
    send: vi.fn().mockResolvedValue(undefined),
  };
}

/**
 * Message Features - Create Message.
 *
 * Builds a member's message in the general channel of the test server, whose
 * alert channel lookup returns the given channel.
 *
 * @param {Tests_Lib_MessageFeatures_CreateMessage_AlertChannel} alertChannel - Alert channel.
 * @param {Tests_Lib_MessageFeatures_CreateMessage_Overrides}    overrides    - Overrides.
 *
 * @returns {Tests_Lib_MessageFeatures_CreateMessage_Returns}
 *
 * @since 4.2.3
 */
function createMessage(alertChannel: Tests_Lib_MessageFeatures_CreateMessage_AlertChannel, overrides: Tests_Lib_MessageFeatures_CreateMessage_Overrides): Tests_Lib_MessageFeatures_CreateMessage_Returns {
  return {
    author: {
      bot: false,
      id: '1182746392018374660',
      send: vi.fn().mockResolvedValue(undefined),
      tag: 'alice',
    },
    channel: createChannel(true),
    channelId: GENERAL_CHANNEL_IDENTIFIER,
    content: 'hello world',
    createdAt: new Date('2026-01-02T03:04:05.000Z'),
    delete: vi.fn().mockResolvedValue(undefined),
    guild: {
      channels: {
        fetch: vi.fn().mockResolvedValue(alertChannel),
      },
    },
    guildId: GUILD_IDENTIFIER,
    id: '1300000000000000020',
    inGuild: () => true,
    member: {
      roles: {
        cache: new Set<string>(),
      },
    },
    reply: vi.fn().mockResolvedValue(undefined),
    system: false,
    url: 'https://discord.com/channels/1197999049190674442/1209383231867326401/1300000000000000020',
    ...overrides,
  };
}

/**
 * Message Features - Register.
 *
 * Prepares the message features from the given settings and registers their
 * listeners on a fresh test client.
 *
 * @param {Tests_Lib_MessageFeatures_Register_Settings} settings - Settings.
 *
 * @returns {Tests_Lib_MessageFeatures_Register_Returns}
 *
 * @since 4.2.3
 */
function register(settings: Tests_Lib_MessageFeatures_Register_Settings): Tests_Lib_MessageFeatures_Register_Returns {
  const client: Tests_Lib_MessageFeatures_Register_Client = new TestChatPlatformClient();

  prepareMessageFeatures(settings).register(client, GUILD_IDENTIFIER);

  return client;
}

/**
 * Message Features - Settle.
 *
 * Waits long enough for every emitted event's asynchronous handler to finish,
 * so tests can also check that nothing happened.
 *
 * @returns {Tests_Lib_MessageFeatures_Settle_Returns}
 *
 * @since 4.2.3
 */
async function settle(): Tests_Lib_MessageFeatures_Settle_Returns {
  await new Promise((resolve) => {
    setTimeout(resolve, 20);

    return;
  });

  return;
}

/**
 * Message Features - Message Feature Preparation.
 *
 * Verifies imported modules request privileged access only after validation.
 * Invalid feature settings remain isolated from other Gateway capabilities.
 *
 * @since 4.0.0
 */
describe('message feature preparation', () => {
  it('bounds complete moderation alert descriptions to Discord\'s embed limit', () => {
    const content: Tests_Lib_MessageFeatures_TruncatedContent = truncateContent('x'.repeat(5_000), 4_096);

    expect(content).toHaveLength(4_096);

    expect(content.endsWith('…')).toBe(true);

    return;
  });

  it('keeps message content access disabled when every feature is disabled', () => {
    expect(prepareMessageFeatures({
      features: {
        'auto-replies': {
          configuration: [],
          enabled: false,
        },
      },
    })).toMatchObject({
      activeFeatureKeys: [],
      configurationErrors: [],
      intents: [],
    });

    return;
  });

  it('compiles the first four migrated message modules', () => {
    const prepared: Lib_MessageFeatures_PrepareMessageFeatures_Returns = prepareMessageFeatures({
      features: {
        'auto-replies': {
          configuration: [{
            channels: [{
              'channel-id': '1197999049190674442',
            }],
            name: 'Greeting',
            payloads: [{
              content: 'Hello!',
            }],
            regex: {
              flags: 'i',
              pattern: '^hello$',
            },
            reply: true,
          }],
          enabled: true,
        },
        'detect-suspicious-words': {
          configuration: {
            categories: [{
              category: 'Recruitment scam',
              words: ['paid task'],
            }],
            channel: {
              'channel-id': '1197999049190674442',
            },
          },
          enabled: true,
        },
        'regex-rules': {
          configuration: [{
            match: true,
            name: 'Blocked phrase',
            regex: {
              flags: 'i',
              pattern: 'blocked',
            },
          }],
          enabled: true,
        },
        'remove-affiliates': {
          configuration: {
            platforms: [{
              platform: 'Example',
              regex: {
                flags: 'i',
                pattern: 'ref=',
              },
            }],
          },
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual([
      'remove-affiliates',
      'auto-replies',
      'regex-rules',
      'detect-suspicious-words',
    ]);

    expect(prepared['configurationErrors']).toEqual([]);

    expect(prepared['intents']).toEqual([
      chatPlatformIntents['GuildMessages'],
      chatPlatformIntents['MessageContent'],
    ]);

    return;
  });

  it('rejects one invalid module without blocking another valid module', () => {
    const prepared: Lib_MessageFeatures_PrepareMessageFeatures_Returns = prepareMessageFeatures({
      features: {
        'auto-replies': {
          configuration: [{
            name: 'Broken expression',
            payloads: [{
              content: 'Never sent',
            }],
            regex: {
              pattern: '(',
            },
          }],
          enabled: true,
        },
        'regex-rules': {
          configuration: [{
            match: true,
            name: 'Valid rule',
            regex: {
              pattern: 'blocked',
            },
          }],
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual(['regex-rules']);

    expect(prepared['configurationErrors']).toHaveLength(1);

    expect(prepared['configurationErrors'][0]).toContain('auto-replies');

    return;
  });

  it('rejects suspicious-word categories with nothing searchable', () => {
    const prepared: Tests_Lib_MessageFeatures_Prepared = prepareMessageFeatures({
      features: {
        'detect-suspicious-words': {
          configuration: {
            categories: [{
              category: 'Punctuation',
              words: ['!!!'],
            }],
            channel: {
              'channel-id': ALERT_CHANNEL_IDENTIFIER,
            },
          },
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual([]);

    expect(prepared['configurationErrors']).toEqual(['detect-suspicious-words: Suspicious-word categories must contain searchable letters or numbers.']);

    return;
  });

  return;
});

/**
 * Message Features - Message Moderation.
 *
 * Sends stand-in messages through the registered listeners and checks the
 * alerts, direct messages, deletions, and replies that follow.
 *
 * @since 4.2.3
 */
describe('message moderation', () => {
  beforeEach(() => {
    mocks['writeLog'].mockClear();

    return;
  });

  it('alerts moderators about suspicious phrases written with accents', async () => {
    const alertChannel: Tests_Lib_MessageFeatures_Channel = createChannel(true);
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'detect-suspicious-words': {
          configuration: {
            categories: [{
              category: 'Scams',
              words: ['free nitro'],
            }],
            channel: {
              'channel-id': ALERT_CHANNEL_IDENTIFIER,
            },
          },
          enabled: true,
        },
      },
    });
    const suspicious: Tests_Lib_MessageFeatures_Message = createMessage(alertChannel, {
      content: `Get FRÉE   nitro now ${'x'.repeat(800)}`,
    });

    client.emit(chatPlatformEvents['MessageCreate'], suspicious);

    client.emit(chatPlatformEvents['MessageCreate'], createMessage(alertChannel, {
      content: 'freedom of nitrogen',
    }));

    client.emit(chatPlatformEvents['MessageCreate'], createMessage(alertChannel, {
      content: '',
    }));

    await settle();

    expect(alertChannel['send']).toHaveBeenCalledOnce();

    const embed: Tests_Lib_MessageFeatures_Embed = alertChannel['send'].mock.calls[0]![0]['embeds'][0];

    expect(embed['title']).toBe('Suspicious phrase detected');

    expect(embed['timestamp']).toBe('2026-01-02T03:04:05.000Z');

    expect(embed['description']).toContain([
      'Author: alice (1182746392018374660)',
      `Channel: ${GENERAL_CHANNEL_IDENTIFIER}`,
      'Categories: Scams',
      'Excerpt: Get FRÉE   nitro now',
    ].join('\n'));

    expect(embed['description']).toContain([
      '…',
      '[Open message](https://discord.com/channels/1197999049190674442/1209383231867326401/1300000000000000020)',
    ].join('\n'));

    client.destroy();

    return;
  });

  it('logs a failure when the suspicious-word alert channel is missing', async () => {
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'detect-suspicious-words': {
          configuration: {
            categories: [{
              category: 'Scams',
              words: ['free nitro'],
            }],
            channel: {
              'channel-id': ALERT_CHANNEL_IDENTIFIER,
            },
          },
          enabled: true,
        },
      },
    });

    client.emit(chatPlatformEvents['MessageCreate'], createMessage(null, {
      content: 'free nitro',
    }));

    await settle();

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'suspicious_words_failed', {
      error: `Moderation alert channel is unavailable: ${ALERT_CHANNEL_IDENTIFIER}`,
      messageIdentifier: '1300000000000000020',
    });

    client.destroy();

    return;
  });

  it('deletes messages that break a regex rule and skips excluded members', async () => {
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'regex-rules': {
          configuration: [
            {
              'channel': {
                'channel-id': GENERAL_CHANNEL_IDENTIFIER,
              },
              'direct-message-payload': {
                content: 'Invites are not allowed here.',
              },
              'excluded-roles': [{
                'role-id': MODERATOR_ROLE_IDENTIFIER,
              }],
              'match': true,
              'name': 'No invites',
              'regex': {
                flags: 'i',
                pattern: 'discord\\.gg/',
              },
            },
            {
              channel: {
                'channel-id': '1209383231867326402',
              },
              match: false,
              name: 'Questions only',
              regex: {
                pattern: '\\?',
              },
            },
          ],
          enabled: true,
        },
      },
    });
    const invite: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'Join DISCORD.GG/abc',
    });
    const moderatorInvite: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'Join discord.gg/abc',
      member: {
        roles: {
          cache: new Set([MODERATOR_ROLE_IDENTIFIER]),
        },
      },
    });
    const statement: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      channelId: '1209383231867326402',
      content: 'This is not a question',
      member: null,
    });
    const question: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      channelId: '1209383231867326402',
      content: 'Is this a question?',
    });

    client.emit(chatPlatformEvents['MessageCreate'], invite);

    client.emit(chatPlatformEvents['MessageCreate'], moderatorInvite);

    client.emit(chatPlatformEvents['MessageCreate'], statement);

    client.emit(chatPlatformEvents['MessageCreate'], question);

    await settle();

    expect(invite['author']['send']).toHaveBeenCalledWith({
      allowedMentions: {
        parse: [],
        repliedUser: false,
      },
      content: 'Invites are not allowed here.',
    });

    expect(invite['delete']).toHaveBeenCalledOnce();

    expect(moderatorInvite['delete']).not.toHaveBeenCalled();

    expect(statement['delete']).toHaveBeenCalledOnce();

    expect(statement['author']['send']).not.toHaveBeenCalled();

    expect(question['delete']).not.toHaveBeenCalled();

    client.destroy();

    return;
  });

  it('logs regex rule direct message and delete failures', async () => {
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'regex-rules': {
          configuration: [{
            'direct-message-payload': {
              content: 'Please keep it clean.',
            },
            'match': true,
            'name': 'No shouting',
            'regex': {
              pattern: '^[A-Z ]+$',
            },
          }],
          enabled: true,
        },
      },
    });
    const shouting: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'STOP THAT',
    });

    shouting['author']['send'].mockRejectedValueOnce(new Error('Cannot send messages to this user'));

    shouting['delete'].mockRejectedValueOnce(new Error('Unknown Message'));

    client.emit(chatPlatformEvents['MessageCreate'], shouting);

    await settle();

    expect(mocks['writeLog']).toHaveBeenCalledWith('warn', 'bot', 'regex_rule_direct_message_failed', {
      error: 'Cannot send messages to this user',
      ruleName: 'No shouting',
      userIdentifier: '1182746392018374660',
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'regex_rule_delete_failed', {
      error: 'Unknown Message',
      messageIdentifier: '1300000000000000020',
      ruleName: 'No shouting',
    });

    client.destroy();

    return;
  });

  it('removes affiliate links, alerts moderators, and tells the author', async () => {
    const alertChannel: Tests_Lib_MessageFeatures_Channel = createChannel(true);
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'auto-replies': {
          configuration: [{
            name: 'Shopping',
            payloads: [{
              content: 'Happy shopping!',
            }],
            regex: {
              pattern: 'amzn',
            },
          }],
          enabled: true,
        },
        'remove-affiliates': {
          configuration: {
            'channel': {
              'channel-id': ALERT_CHANNEL_IDENTIFIER,
            },
            'direct-message-payload': {
              content: 'Affiliate links are removed automatically.',
            },
            'excluded-roles': [{
              'role-id': MODERATOR_ROLE_IDENTIFIER,
            }],
            'platforms': [
              {
                platform: 'Amazon',
                regex: {
                  pattern: 'amzn\\.to/',
                },
              },
              {
                platform: 'eBay',
                regex: {
                  pattern: 'ebay\\.us/',
                },
              },
            ],
          },
          enabled: true,
        },
      },
    });
    const affiliate: Tests_Lib_MessageFeatures_Message = createMessage(alertChannel, {
      content: 'Deal at amzn.to/x',
    });
    const moderatorAffiliate: Tests_Lib_MessageFeatures_Message = createMessage(alertChannel, {
      content: 'Deal at amzn.to/y',
      member: {
        roles: {
          cache: new Set([MODERATOR_ROLE_IDENTIFIER]),
        },
      },
    });

    client.emit(chatPlatformEvents['MessageCreate'], affiliate);

    await settle();

    client.emit(chatPlatformEvents['MessageCreate'], moderatorAffiliate);

    await settle();

    expect(affiliate['delete']).toHaveBeenCalledOnce();

    expect(affiliate['author']['send']).toHaveBeenCalledWith(expect.objectContaining({
      content: 'Affiliate links are removed automatically.',
    }));

    expect(affiliate['channel']['send']).not.toHaveBeenCalled();

    expect(alertChannel['send']).toHaveBeenCalledOnce();

    const embed: Tests_Lib_MessageFeatures_Embed = alertChannel['send'].mock.calls[0]![0]['embeds'][0];

    expect(embed['title']).toBe('Affiliate content removed');

    expect(embed['description']).toContain([
      'Matched: Amazon',
      'Excerpt: Deal at amzn.to/x',
    ].join('\n'));

    expect(moderatorAffiliate['delete']).not.toHaveBeenCalled();

    expect(moderatorAffiliate['channel']['send']).toHaveBeenCalledWith(expect.objectContaining({
      content: 'Happy shopping!',
    }));

    client.destroy();

    return;
  });

  it('logs every affiliate cleanup step that fails', async () => {
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'remove-affiliates': {
          configuration: {
            'channel': {
              'channel-id': ALERT_CHANNEL_IDENTIFIER,
            },
            'direct-message-payload': {
              content: 'Affiliate links are removed automatically.',
            },
            'platforms': [{
              platform: 'Amazon',
              regex: {
                pattern: 'amzn\\.to/',
              },
            }],
          },
          enabled: true,
        },
      },
    });
    const affiliate: Tests_Lib_MessageFeatures_Message = createMessage(createChannel(false), {
      content: 'Deal at amzn.to/x',
    });

    affiliate['author']['send'].mockRejectedValueOnce(new Error('Cannot send messages to this user'));

    affiliate['delete'].mockRejectedValueOnce(new Error('Missing Permissions'));

    client.emit(chatPlatformEvents['MessageCreate'], affiliate);

    await settle();

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'affiliate_cleanup_alert_failed', {
      error: `Moderation alert channel is unavailable: ${ALERT_CHANNEL_IDENTIFIER}`,
      messageIdentifier: '1300000000000000020',
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('warn', 'bot', 'affiliate_cleanup_direct_message_failed', {
      error: 'Cannot send messages to this user',
      userIdentifier: '1182746392018374660',
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'affiliate_cleanup_delete_failed', {
      error: 'Missing Permissions',
      messageIdentifier: '1300000000000000020',
    });

    client.destroy();

    return;
  });

  it('answers with the first matching auto reply as a reply or a channel post', async () => {
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'auto-replies': {
          configuration: [
            {
              channels: [{
                'channel-id': '1209383231867326403',
              }],
              name: 'Greeting',
              payloads: [{
                content: 'Hi there!',
              }],
              regex: {
                flags: 'i',
                pattern: 'hello',
              },
              reply: true,
            },
            {
              name: 'FAQ',
              payloads: [{
                content: 'See the FAQ.',
              }],
              regex: {
                pattern: 'help',
              },
            },
          ],
          enabled: true,
        },
      },
    });
    const greeting: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      channelId: '1209383231867326403',
      content: 'Hello everyone',
    });
    const elsewhere: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'Hello everyone',
    });
    const question: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'I need help',
    });
    const closedQuestion: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      channel: createChannel(false),
      content: 'I need help',
    });

    client.emit(chatPlatformEvents['MessageCreate'], greeting);

    client.emit(chatPlatformEvents['MessageCreate'], elsewhere);

    client.emit(chatPlatformEvents['MessageCreate'], question);

    client.emit(chatPlatformEvents['MessageCreate'], closedQuestion);

    client.emit(chatPlatformEvents['MessageUpdate'], createMessage(null, {
      content: 'I need',
    }), question);

    await settle();

    expect(greeting['reply']).toHaveBeenCalledWith({
      allowedMentions: {
        parse: [],
        repliedUser: false,
      },
      content: 'Hi there!',
    });

    expect(greeting['channel']['send']).not.toHaveBeenCalled();

    expect(elsewhere['reply']).not.toHaveBeenCalled();

    expect(elsewhere['channel']['send']).not.toHaveBeenCalled();

    expect(question['channel']['send']).toHaveBeenCalledOnce();

    expect(mocks['writeLog']).toHaveBeenCalledWith('info', 'bot', 'auto_reply_sent', {
      messageIdentifier: '1300000000000000020',
      ruleName: 'Greeting',
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'auto_replies_failed', {
      error: 'Auto reply channel is not sendable for rule: FAQ',
      messageIdentifier: '1300000000000000020',
    });

    client.destroy();

    return;
  });

  it('checks edited messages again and ignores bots, system posts, and other servers', async () => {
    const client: Tests_Lib_MessageFeatures_Client = register({
      features: {
        'regex-rules': {
          configuration: [{
            match: true,
            name: 'No spoilers',
            regex: {
              pattern: 'spoiler',
            },
          }],
          enabled: true,
        },
      },
    });
    const before: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'the ending was great',
    });
    const edited: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'spoiler: the ending was great',
    });
    const unchanged: Tests_Lib_MessageFeatures_Message = createMessage(null, {
      content: 'spoiler again',
    });
    const ignored: Tests_Lib_MessageFeatures_Messages = [
      createMessage(null, {
        author: {
          bot: true,
          id: '1182746392018374651',
          send: vi.fn(),
          tag: 'bot',
        },
        content: 'spoiler',
      }),
      createMessage(null, {
        content: 'spoiler',
        system: true,
      }),
      createMessage(null, {
        content: 'spoiler',
        inGuild: () => false,
      }),
      createMessage(null, {
        content: 'spoiler',
        guildId: '1197999049190674400',
      }),
    ];

    client.emit(chatPlatformEvents['MessageUpdate'], before, edited);

    client.emit(chatPlatformEvents['MessageUpdate'], unchanged, unchanged);

    for (const message of ignored) {
      client.emit(chatPlatformEvents['MessageCreate'], message);
    }

    await settle();

    expect(edited['delete']).toHaveBeenCalledOnce();

    expect(unchanged['delete']).not.toHaveBeenCalled();

    for (const message of ignored) {
      expect(message['delete']).not.toHaveBeenCalled();
    }

    client.destroy();

    return;
  });

  return;
});
