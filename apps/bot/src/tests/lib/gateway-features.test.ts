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
import { prepareGatewayFeatures } from '../../lib/gateway-features.js';
import { Runner as TestChatPlatformClient } from '../support/chat-platform.js';

import type { Lib_GatewayFeatures_PrepareGatewayFeatures_Returns } from '../../types/lib/gateway-features.d.ts';
import type {
  Tests_Lib_GatewayFeatures_Channel,
  Tests_Lib_GatewayFeatures_Client,
  Tests_Lib_GatewayFeatures_CreateChannel_Overrides,
  Tests_Lib_GatewayFeatures_CreateChannel_Returns,
  Tests_Lib_GatewayFeatures_CreateEvent_Overrides,
  Tests_Lib_GatewayFeatures_CreateEvent_Returns,
  Tests_Lib_GatewayFeatures_CreateGuild_ChannelIdentifier,
  Tests_Lib_GatewayFeatures_CreateGuild_Channels,
  Tests_Lib_GatewayFeatures_CreateGuild_Identifier,
  Tests_Lib_GatewayFeatures_CreateGuild_Returns,
  Tests_Lib_GatewayFeatures_CreateMember_Bot,
  Tests_Lib_GatewayFeatures_CreateMember_Guild,
  Tests_Lib_GatewayFeatures_CreateMember_Returns,
  Tests_Lib_GatewayFeatures_CreateMember_RoleIdentifiers,
  Tests_Lib_GatewayFeatures_Event,
  Tests_Lib_GatewayFeatures_Guild,
  Tests_Lib_GatewayFeatures_LoggerModule,
  Tests_Lib_GatewayFeatures_Mocks,
  Tests_Lib_GatewayFeatures_Prepared,
  Tests_Lib_GatewayFeatures_Register_Client,
  Tests_Lib_GatewayFeatures_Register_Guild,
  Tests_Lib_GatewayFeatures_Register_Returns,
  Tests_Lib_GatewayFeatures_Register_Settings,
  Tests_Lib_GatewayFeatures_SentContents_Channel,
  Tests_Lib_GatewayFeatures_SentContents_Returns,
  Tests_Lib_GatewayFeatures_Settings,
  Tests_Lib_GatewayFeatures_Settle_Returns,
} from '../../types/tests/lib/gateway-features.test.d.ts';

/**
 * Gateway Features - Mocks.
 *
 * Stands in for the log writer so tests can check which failures were logged
 * without printing to the console.
 *
 * @since 4.2.3
 */
const mocks: Tests_Lib_GatewayFeatures_Mocks = vi.hoisted(() => ({
  writeLog: vi.fn(),
}));

vi.mock('../../lib/logger.js', async (importOriginal) => ({
  ...(await importOriginal<Tests_Lib_GatewayFeatures_LoggerModule>()),
  writeLog: mocks['writeLog'],
}));

/**
 * Gateway Features - Guild Identifier.
 *
 * Identifies the invented server the listener tests run against.
 * Every member, role, channel, and event identifier below is invented as well.
 *
 * @since 4.2.3
 */
const GUILD_IDENTIFIER = '1197999049190674442';

/**
 * Gateway Features - Other Guild Identifier.
 *
 * An invented second server whose events the listeners must ignore.
 * Nothing from it should ever be posted.
 *
 * @since 4.2.3
 */
const OTHER_GUILD_IDENTIFIER = '1197999049190674400';

/**
 * Gateway Features - Announcement Channel Identifier.
 *
 * The invented channel the announcement and role message rules post to.
 * It is also the parent of the configured threads.
 *
 * @since 4.2.3
 */
const ANNOUNCEMENT_CHANNEL_IDENTIFIER = '1197999049811439729';

/**
 * Gateway Features - Create Channel.
 *
 * Builds a sendable text channel, or a thread when the overrides say so,
 * with send and archive methods a test can inspect.
 *
 * @param {Tests_Lib_GatewayFeatures_CreateChannel_Overrides} overrides - Overrides.
 *
 * @returns {Tests_Lib_GatewayFeatures_CreateChannel_Returns}
 *
 * @since 4.2.3
 */
function createChannel(overrides: Tests_Lib_GatewayFeatures_CreateChannel_Overrides): Tests_Lib_GatewayFeatures_CreateChannel_Returns {
  return {
    archived: false,
    id: '1209383231867326400',
    isSendable: () => true,
    isThread: () => false,
    parentId: null,
    send: vi.fn().mockResolvedValue(undefined),
    setArchived: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

/**
 * Gateway Features - Create Guild.
 *
 * Builds a server whose channel lookup answers from the given channels and
 * returns null for anything else.
 *
 * @param {Tests_Lib_GatewayFeatures_CreateGuild_Identifier} identifier - Identifier.
 * @param {Tests_Lib_GatewayFeatures_CreateGuild_Channels}   channels   - Channels.
 *
 * @returns {Tests_Lib_GatewayFeatures_CreateGuild_Returns}
 *
 * @since 4.2.3
 */
function createGuild(identifier: Tests_Lib_GatewayFeatures_CreateGuild_Identifier, channels: Tests_Lib_GatewayFeatures_CreateGuild_Channels): Tests_Lib_GatewayFeatures_CreateGuild_Returns {
  return {
    channels: {
      fetch: vi.fn((channelIdentifier: Tests_Lib_GatewayFeatures_CreateGuild_ChannelIdentifier) => Promise.resolve(channels[channelIdentifier] ?? null)),
    },
    id: identifier,
  };
}

/**
 * Gateway Features - Create Event.
 *
 * Builds a scheduled voice event in the test server with every field filled,
 * with any field replaced by the overrides.
 *
 * @param {Tests_Lib_GatewayFeatures_CreateEvent_Overrides} overrides - Overrides.
 *
 * @returns {Tests_Lib_GatewayFeatures_CreateEvent_Returns}
 *
 * @since 4.2.3
 */
function createEvent(overrides: Tests_Lib_GatewayFeatures_CreateEvent_Overrides): Tests_Lib_GatewayFeatures_CreateEvent_Returns {
  return {
    channelId: '1209383231867326401',
    creatorId: '1182746392018374660',
    description: 'Monthly catch-up',
    entityMetadata: null,
    entityType: 'VOICE',
    guildId: GUILD_IDENTIFIER,
    id: '1300000000000000010',
    name: 'Town hall',
    scheduledStartTimestamp: 1_700_000_000_000,
    status: 'SCHEDULED',
    userCount: 12,
    ...overrides,
  };
}

/**
 * Gateway Features - Create Member.
 *
 * Builds a server member holding the given roles.
 * The bot flag marks members whose role changes are ignored.
 *
 * @param {Tests_Lib_GatewayFeatures_CreateMember_Guild}           guild           - Guild.
 * @param {Tests_Lib_GatewayFeatures_CreateMember_RoleIdentifiers} roleIdentifiers - Role identifiers.
 * @param {Tests_Lib_GatewayFeatures_CreateMember_Bot}             bot             - Bot.
 *
 * @returns {Tests_Lib_GatewayFeatures_CreateMember_Returns}
 *
 * @since 4.2.3
 */
function createMember(guild: Tests_Lib_GatewayFeatures_CreateMember_Guild, roleIdentifiers: Tests_Lib_GatewayFeatures_CreateMember_RoleIdentifiers, bot: Tests_Lib_GatewayFeatures_CreateMember_Bot): Tests_Lib_GatewayFeatures_CreateMember_Returns {
  return {
    guild,
    id: '1182746392018374670',
    roles: {
      cache: new Set(roleIdentifiers),
    },
    user: {
      bot,
    },
  };
}

/**
 * Gateway Features - Register.
 *
 * Prepares the gateway features from the given settings and registers their
 * listeners on a fresh client whose server lookup returns the given guild.
 *
 * @param {Tests_Lib_GatewayFeatures_Register_Settings} settings - Settings.
 * @param {Tests_Lib_GatewayFeatures_Register_Guild}    guild    - Guild.
 *
 * @returns {Tests_Lib_GatewayFeatures_Register_Returns}
 *
 * @since 4.2.3
 */
function register(settings: Tests_Lib_GatewayFeatures_Register_Settings, guild: Tests_Lib_GatewayFeatures_Register_Guild): Tests_Lib_GatewayFeatures_Register_Returns {
  const client: Tests_Lib_GatewayFeatures_Register_Client = new TestChatPlatformClient();

  Reflect.set(client['guilds'], 'fetch', (guild instanceof Error) ? vi.fn().mockRejectedValue(guild) : vi.fn().mockResolvedValue(guild));

  prepareGatewayFeatures(settings).register(client, GUILD_IDENTIFIER);

  return client;
}

/**
 * Gateway Features - Sent Contents.
 *
 * Lists the text of every message the features posted to a channel, in the
 * order the posts were made.
 *
 * @param {Tests_Lib_GatewayFeatures_SentContents_Channel} channel - Channel.
 *
 * @returns {Tests_Lib_GatewayFeatures_SentContents_Returns}
 *
 * @since 4.2.3
 */
function sentContents(channel: Tests_Lib_GatewayFeatures_SentContents_Channel): Tests_Lib_GatewayFeatures_SentContents_Returns {
  return channel['send'].mock.calls.map((call) => call[0]['content']);
}

/**
 * Gateway Features - Settle.
 *
 * Waits long enough for every emitted event's asynchronous handler to finish,
 * so tests can also check that nothing was posted.
 *
 * @returns {Tests_Lib_GatewayFeatures_Settle_Returns}
 *
 * @since 4.2.3
 */
async function settle(): Tests_Lib_GatewayFeatures_Settle_Returns {
  await new Promise((resolve) => {
    setTimeout(resolve, 20);

    return;
  });

  return;
}

/**
 * Gateway Features - Gateway Feature Preparation.
 *
 * Verifies event modules request privileged access only after validation.
 * Invalid feature settings remain isolated from other Gateway capabilities.
 *
 * @since 4.0.0
 */
describe('gateway feature preparation', () => {
  it('keeps optional Gateway intents disabled when every feature is disabled', () => {
    expect(prepareGatewayFeatures({
      features: {
        'role-messages': {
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

  it('compiles scheduled events, thread reconciliation, and role messages', () => {
    const prepared: Lib_GatewayFeatures_PrepareGatewayFeatures_Returns = prepareGatewayFeatures({
      features: {
        'broadcast-alerts': {
          configuration: [{
            'channel': {
              'channel-id': '1197999049811439729',
            },
            'entity-types': [
              'STAGE_INSTANCE',
              'VOICE',
              'EXTERNAL',
            ],
            'message': 'Event: %EVENT_NAME%',
            'name': 'Event announcement',
            'status': 'SCHEDULED',
          }],
          enabled: true,
        },
        'bump-threads': {
          configuration: [{
            channel: {
              'channel-id': '1197999049811439729',
            },
            name: 'Daily thread',
            thread: {
              'thread-id': '1209383231867326487',
            },
          }],
          enabled: true,
        },
        'role-messages': {
          configuration: [{
            channel: {
              'channel-id': '1197999049811439729',
            },
            direction: 'add',
            name: 'Welcome members',
            payload: {
              content: 'Welcome, %MEMBER_MENTION%!',
              footer: {
                text: 'Community • %YEAR%',
              },
            },
            role: {
              'role-id': '1209383231867326487',
            },
          }],
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual([
      'broadcast-alerts',
      'bump-threads',
      'role-messages',
    ]);

    expect(prepared['configurationErrors']).toEqual([]);

    expect(prepared['intents']).toEqual([
      chatPlatformIntents['GuildScheduledEvents'],
      chatPlatformIntents['GuildMembers'],
    ]);

    return;
  });

  it('rejects a missing broadcast destination without blocking thread rules', () => {
    const prepared: Lib_GatewayFeatures_PrepareGatewayFeatures_Returns = prepareGatewayFeatures({
      features: {
        'broadcast-alerts': {
          configuration: [{
            'entity-types': ['VOICE'],
            'message': 'Event: %EVENT_NAME%',
            'name': 'Missing destination',
            'status': 'SCHEDULED',
          }],
          enabled: true,
        },
        'bump-threads': {
          configuration: [{
            channel: {
              'channel-id': '1197999049811439729',
            },
            name: 'Daily thread',
            thread: {
              'thread-id': '1209383231867326487',
            },
          }],
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual(['bump-threads']);

    expect(prepared['configurationErrors']).toHaveLength(1);

    expect(prepared['configurationErrors'][0]).toContain('broadcast-alerts');

    return;
  });

  it('names the broken field of rejected thread and role message rules', () => {
    const prepared: Tests_Lib_GatewayFeatures_Prepared = prepareGatewayFeatures({
      features: {
        'bump-threads': {
          configuration: [],
          enabled: true,
        },
        'role-messages': {
          configuration: [{
            channel: {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            direction: 'add',
            name: 'Empty message',
            payload: {},
            role: {
              'role-id': '1209383231867326487',
            },
          }],
          enabled: true,
        },
      },
    });
    const missing: Tests_Lib_GatewayFeatures_Prepared = prepareGatewayFeatures({
      features: 'off',
    });

    expect(prepared['activeFeatureKeys']).toEqual([]);

    expect(prepared['intents']).toEqual([]);

    expect(prepared['configurationErrors']).toHaveLength(2);

    expect(prepared['configurationErrors'][0]).toContain('bump-threads: ');

    expect(prepared['configurationErrors'][1]).toBe('role-messages: 0.payload: A role message needs content or footer text.');

    expect(missing['activeFeatureKeys']).toEqual([]);

    expect(missing['configurationErrors']).toEqual([]);

    return;
  });

  return;
});

/**
 * Gateway Features - Scheduled Event Announcements.
 *
 * Sends stand-in scheduled event changes through the listeners and checks
 * which rules post and what the posts say.
 *
 * @since 4.2.3
 */
describe('scheduled event announcements', () => {
  const settings: Tests_Lib_GatewayFeatures_Settings = {
    features: {
      'broadcast-alerts': {
        configuration: [
          {
            'channel': {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            'entity-types': ['VOICE'],
            'message': '%EVENT_NAME% by %CREATOR_TAG% in %CHANNEL_TAG% at %SCHEDULED_TIME%: %EVENT_DESCRIPTION% (%USER_COUNT%)%LOCATION%',
            'name': 'Voice events',
            'status': 'SCHEDULED',
          },
          {
            'channel': {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            'entity-types': ['VOICE'],
            'message': 'Updated: %EVENT_NAME%',
            'name': 'Voice updates',
            'status': 'UPDATED',
          },
          {
            'channel': {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            'entity-types': ['STAGE_INSTANCE'],
            'message': 'Live: %EVENT_NAME% %CHANNEL_TAG%',
            'name': 'Stage live',
            'status': 'ACTIVE',
          },
          {
            'channel': {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            'entity-types': ['VOICE'],
            'message': 'Done: %EVENT_NAME% with %USER_COUNT%',
            'name': 'Voice finished',
            'status': 'COMPLETED',
          },
          {
            'channel': {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            'creator': {
              'user-id': '1182746392018374661',
            },
            'entity-types': ['EXTERNAL'],
            'message': 'Canceled: %EVENT_NAME% at %LOCATION%',
            'name': 'Organizer cancellations',
            'status': 'CANCELED',
          },
        ],
        enabled: true,
      },
    },
  };

  beforeEach(() => {
    mocks['writeLog'].mockClear();

    return;
  });

  it('posts each event change to the rule that matches its status and type', async () => {
    const channel: Tests_Lib_GatewayFeatures_Channel = createChannel({});
    const guild: Tests_Lib_GatewayFeatures_Guild = createGuild(GUILD_IDENTIFIER, {
      [ANNOUNCEMENT_CHANNEL_IDENTIFIER]: channel,
    });
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, guild);
    const scheduled: Tests_Lib_GatewayFeatures_Event = createEvent({});
    const blank: Tests_Lib_GatewayFeatures_Event = createEvent({
      channelId: null,
      creatorId: null,
      description: null,
      entityMetadata: {
        location: null,
      },
      name: null,
      scheduledStartTimestamp: null,
      userCount: null,
    });
    const stage: Tests_Lib_GatewayFeatures_Event = createEvent({
      entityType: 'STAGE_INSTANCE',
      status: 'ACTIVE',
    });
    const external: Tests_Lib_GatewayFeatures_Event = createEvent({
      creatorId: '1182746392018374661',
      entityMetadata: {
        location: 'Main street hall',
      },
      entityType: 'EXTERNAL',
      name: 'Meetup',
    });

    client.emit(chatPlatformEvents['GuildScheduledEventCreate'], scheduled);

    await settle();

    client.emit(chatPlatformEvents['GuildScheduledEventCreate'], blank);

    await settle();

    client.emit(chatPlatformEvents['GuildScheduledEventUpdate'], scheduled, {
      ...scheduled,
      name: 'Town hall (moved)',
    });

    await settle();

    client.emit(chatPlatformEvents['GuildScheduledEventUpdate'], null, stage);

    await settle();

    client.emit(chatPlatformEvents['GuildScheduledEventUpdate'], scheduled, {
      ...scheduled,
      status: 'COMPLETED',
      userCount: null,
    });

    await settle();

    client.emit(chatPlatformEvents['GuildScheduledEventDelete'], external);

    await settle();

    client.emit(chatPlatformEvents['GuildScheduledEventDelete'], {
      ...external,
      creatorId: '1182746392018374662',
    });

    client.emit(chatPlatformEvents['GuildScheduledEventCreate'], external);

    client.emit(chatPlatformEvents['GuildScheduledEventCreate'], {
      ...scheduled,
      guildId: OTHER_GUILD_IDENTIFIER,
    });

    await settle();

    expect(sentContents(channel)).toEqual([
      'Town hall by <@1182746392018374660> in <#1209383231867326401> at <t:1700000000:F>: Monthly catch-up (12)',
      'Unnamed event by Unknown creator in  at Not scheduled: No description (0)',
      'Updated: Town hall (moved)',
      'Live: Town hall <#1209383231867326401>',
      'Done: Town hall with 0',
      'Canceled: Meetup at Main street hall',
    ]);

    client.destroy();

    return;
  });

  it('logs a failure when the announcement channel cannot take messages', async () => {
    const closed: Tests_Lib_GatewayFeatures_Channel = createChannel({
      isSendable: () => false,
    });
    const guild: Tests_Lib_GatewayFeatures_Guild = createGuild(GUILD_IDENTIFIER, {
      [ANNOUNCEMENT_CHANNEL_IDENTIFIER]: closed,
    });
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, guild);
    const scheduled: Tests_Lib_GatewayFeatures_Event = createEvent({});

    client.emit(chatPlatformEvents['GuildScheduledEventCreate'], scheduled);

    client.emit(chatPlatformEvents['GuildScheduledEventUpdate'], scheduled, scheduled);

    client.emit(chatPlatformEvents['GuildScheduledEventDelete'], createEvent({
      creatorId: '1182746392018374661',
      entityType: 'EXTERNAL',
    }));

    await settle();

    expect(closed['send']).not.toHaveBeenCalled();

    for (const eventName of [
      'broadcast_event_create_failed',
      'broadcast_event_update_failed',
      'broadcast_event_delete_failed',
    ]) {
      expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', eventName, expect.objectContaining({
        eventIdentifier: '1300000000000000010',
      }));
    }

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'broadcast_event_create_failed', {
      error: 'Configured channel is not sendable for rule: Voice events',
      eventIdentifier: '1300000000000000010',
    });

    client.destroy();

    return;
  });

  return;
});

/**
 * Gateway Features - Role Messages.
 *
 * Changes stand-in member roles and checks which welcome or goodbye messages
 * are posted.
 *
 * @since 4.2.3
 */
describe('role messages', () => {
  const settings: Tests_Lib_GatewayFeatures_Settings = {
    features: {
      'role-messages': {
        configuration: [
          {
            channel: {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            direction: 'add',
            name: 'Welcome members',
            payload: {
              content: 'Welcome, %MEMBER_MENTION%!',
              footer: {
                text: 'Community %YEAR%',
              },
            },
            role: {
              'role-id': '1209383231867326481',
            },
          },
          {
            channel: {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            direction: 'remove',
            name: 'Goodbye members',
            payload: {
              footer: {
                text: 'Goodbye, %MEMBER_MENTION%.',
              },
            },
            role: {
              'role-id': '1209383231867326482',
            },
          },
        ],
        enabled: true,
      },
    },
  };

  beforeEach(() => {
    mocks['writeLog'].mockClear();

    return;
  });

  it('welcomes members who gain the role and says goodbye when they lose the other', async () => {
    const channel: Tests_Lib_GatewayFeatures_Channel = createChannel({});
    const guild: Tests_Lib_GatewayFeatures_Guild = createGuild(GUILD_IDENTIFIER, {
      [ANNOUNCEMENT_CHANNEL_IDENTIFIER]: channel,
    });
    const otherGuild: Tests_Lib_GatewayFeatures_Guild = createGuild(OTHER_GUILD_IDENTIFIER, {
      [ANNOUNCEMENT_CHANNEL_IDENTIFIER]: channel,
    });
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, guild);
    const year: Tests_Lib_GatewayFeatures_CreateGuild_Identifier = String(new Date().getUTCFullYear());

    client.emit(chatPlatformEvents['GuildMemberUpdate'], createMember(guild, ['1209383231867326482'], false), createMember(guild, [
      '1209383231867326482',
      '1209383231867326481',
    ], false));

    await settle();

    client.emit(chatPlatformEvents['GuildMemberUpdate'], createMember(guild, ['1209383231867326482'], false), createMember(guild, [], false));

    await settle();

    client.emit(chatPlatformEvents['GuildMemberUpdate'], createMember(guild, [], false), createMember(guild, [], false));

    client.emit(chatPlatformEvents['GuildMemberUpdate'], createMember(guild, [], true), createMember(guild, ['1209383231867326481'], true));

    client.emit(chatPlatformEvents['GuildMemberUpdate'], createMember(otherGuild, [], false), createMember(otherGuild, ['1209383231867326481'], false));

    await settle();

    expect(sentContents(channel)).toEqual([
      [
        'Welcome, <@1182746392018374670>!',
        `Community ${year}`,
      ].join('\n'),
      'Goodbye, <@1182746392018374670>.',
    ]);

    client.destroy();

    return;
  });

  it('logs a failure when the role message channel is missing', async () => {
    const guild: Tests_Lib_GatewayFeatures_Guild = createGuild(GUILD_IDENTIFIER, {});
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, guild);

    client.emit(chatPlatformEvents['GuildMemberUpdate'], createMember(guild, [], false), createMember(guild, ['1209383231867326481'], false));

    await settle();

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'role_message_dispatch_failed', {
      error: 'Configured channel is not sendable for rule: Welcome members',
      guildIdentifier: GUILD_IDENTIFIER,
      userIdentifier: '1182746392018374670',
    });

    client.destroy();

    return;
  });

  return;
});

/**
 * Gateway Features - Bump Threads.
 *
 * Checks that configured threads are reopened at startup and whenever Discord
 * archives them, and that broken rules are logged.
 *
 * @since 4.2.3
 */
describe('bump threads', () => {
  const settings: Tests_Lib_GatewayFeatures_Settings = {
    features: {
      'bump-threads': {
        configuration: [
          {
            channel: {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            name: 'Daily thread',
            thread: {
              'thread-id': '1209383231867326490',
            },
          },
          {
            channel: {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            name: 'Missing thread',
            thread: {
              'thread-id': '1209383231867326491',
            },
          },
          {
            channel: {
              'channel-id': ANNOUNCEMENT_CHANNEL_IDENTIFIER,
            },
            name: 'Moved thread',
            thread: {
              'thread-id': '1209383231867326492',
            },
          },
        ],
        enabled: true,
      },
    },
  };

  beforeEach(() => {
    mocks['writeLog'].mockClear();

    return;
  });

  it('reopens archived threads at startup and logs rules that cannot be checked', async () => {
    const daily: Tests_Lib_GatewayFeatures_Channel = createChannel({
      archived: true,
      id: '1209383231867326490',
      isThread: () => true,
      parentId: ANNOUNCEMENT_CHANNEL_IDENTIFIER,
    });
    const moved: Tests_Lib_GatewayFeatures_Channel = createChannel({
      archived: true,
      id: '1209383231867326492',
      isThread: () => true,
      parentId: '1197999049811439700',
    });
    const guild: Tests_Lib_GatewayFeatures_Guild = createGuild(GUILD_IDENTIFIER, {
      '1209383231867326490': daily,
      '1209383231867326492': moved,
    });
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, guild);

    client.emit(chatPlatformEvents['ClientReady'], client);

    await settle();

    expect(daily['setArchived']).toHaveBeenCalledWith(false, 'Configured thread visibility');

    expect(moved['setArchived']).not.toHaveBeenCalled();

    expect(mocks['writeLog']).toHaveBeenCalledWith('info', 'bot', 'configured_thread_unarchived', {
      ruleName: 'Daily thread',
      threadIdentifier: '1209383231867326490',
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'configured_thread_reconciliation_failed', {
      error: 'Configured thread is unavailable for rule: Missing thread',
      ruleName: 'Missing thread',
      threadIdentifier: '1209383231867326491',
    });

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'configured_thread_reconciliation_failed', {
      error: 'Configured thread parent does not match for rule: Moved thread',
      ruleName: 'Moved thread',
      threadIdentifier: '1209383231867326492',
    });

    client.destroy();

    return;
  });

  it('logs a startup failure when the server cannot be fetched', async () => {
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, new Error('Unknown Guild'));

    client.emit(chatPlatformEvents['ClientReady'], client);

    await settle();

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'thread_startup_reconciliation_failed', {
      error: 'Unknown Guild',
      guildIdentifier: GUILD_IDENTIFIER,
    });

    client.destroy();

    return;
  });

  it('reopens a configured thread only when it is archived in this server', async () => {
    const daily: Tests_Lib_GatewayFeatures_Channel = createChannel({
      archived: false,
      id: '1209383231867326490',
      isThread: () => true,
      parentId: ANNOUNCEMENT_CHANNEL_IDENTIFIER,
    });
    const guild: Tests_Lib_GatewayFeatures_Guild = createGuild(GUILD_IDENTIFIER, {
      '1209383231867326490': daily,
    });
    const client: Tests_Lib_GatewayFeatures_Client = register(settings, guild);
    const archivedThread: Tests_Lib_GatewayFeatures_Event = {
      archived: true,
      guild,
      guildId: GUILD_IDENTIFIER,
      id: '1209383231867326490',
    };

    client.emit(chatPlatformEvents['ThreadUpdate'], null, {
      ...archivedThread,
      archived: false,
    });

    client.emit(chatPlatformEvents['ThreadUpdate'], null, {
      ...archivedThread,
      guildId: OTHER_GUILD_IDENTIFIER,
    });

    client.emit(chatPlatformEvents['ThreadUpdate'], null, {
      ...archivedThread,
      id: '1209383231867326499',
    });

    await settle();

    expect(guild['channels']['fetch']).not.toHaveBeenCalled();

    Reflect.set(daily, 'archived', true);

    client.emit(chatPlatformEvents['ThreadUpdate'], null, archivedThread);

    client.emit(chatPlatformEvents['ThreadUpdate'], null, {
      ...archivedThread,
      id: '1209383231867326491',
    });

    await settle();

    expect(daily['setArchived']).toHaveBeenCalledOnce();

    expect(mocks['writeLog']).toHaveBeenCalledWith('error', 'bot', 'thread_update_reconciliation_failed', {
      error: 'Configured thread is unavailable for rule: Missing thread',
      guildIdentifier: GUILD_IDENTIFIER,
      threadIdentifier: '1209383231867326491',
    });

    client.destroy();

    return;
  });

  return;
});
