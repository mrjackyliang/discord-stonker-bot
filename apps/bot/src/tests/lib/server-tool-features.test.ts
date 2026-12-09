import {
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
  createCommandData,
  findDuplicateMemberNames,
  prepareServerToolFeatures,
} from '../../lib/server-tool-features.js';
import { Runner as TestChatPlatformClient } from '../support/chat-platform.js';

import type {
  Lib_ServerToolFeatures_CreateCommandData_Returns,
  Lib_ServerToolFeatures_PrepareServerToolFeatures_Returns,
} from '../../types/lib/server-tool-features.d.ts';
import type {
  Tests_Lib_ServerToolFeatures_AdmissionCases,
  Tests_Lib_ServerToolFeatures_Bot,
  Tests_Lib_ServerToolFeatures_CommandCases,
  Tests_Lib_ServerToolFeatures_CreateCollection_Returns,
  Tests_Lib_ServerToolFeatures_CreateCollection_Values,
  Tests_Lib_ServerToolFeatures_CreateGuild_Identifier,
  Tests_Lib_ServerToolFeatures_CreateGuild_Member,
  Tests_Lib_ServerToolFeatures_CreateGuild_Options,
  Tests_Lib_ServerToolFeatures_CreateGuild_Returns,
  Tests_Lib_ServerToolFeatures_CreateInteraction_Options,
  Tests_Lib_ServerToolFeatures_CreateInteraction_Returns,
  Tests_Lib_ServerToolFeatures_CreateInteraction_Value,
  Tests_Lib_ServerToolFeatures_CreateInvoker_Permissions,
  Tests_Lib_ServerToolFeatures_CreateInvoker_Returns,
  Tests_Lib_ServerToolFeatures_CreateMember_Options,
  Tests_Lib_ServerToolFeatures_CreateMember_Returns,
  Tests_Lib_ServerToolFeatures_Guild,
  Tests_Lib_ServerToolFeatures_Identified,
  Tests_Lib_ServerToolFeatures_Invoker,
  Tests_Lib_ServerToolFeatures_Permissions,
  Tests_Lib_ServerToolFeatures_Reply,
  Tests_Lib_ServerToolFeatures_RunCommand_Client,
  Tests_Lib_ServerToolFeatures_RunCommand_Interaction,
  Tests_Lib_ServerToolFeatures_RunCommand_Returns,
  Tests_Lib_ServerToolFeatures_RunCommand_TrustedRoles,
  Tests_Lib_ServerToolFeatures_Target,
  Tests_Lib_ServerToolFeatures_Values,
} from '../../types/tests/lib/server-tool-features.test.d.ts';

/**
 * Server Tool Features - Guild Identifier.
 *
 * Identifies the invented server the command tests run against.
 * Every member and role identifier below is invented as well.
 *
 * @since 4.2.3
 */
const GUILD_IDENTIFIER = '1197999049190674442';

/**
 * Server Tool Features - Trusted Role Identifier.
 *
 * The role every tool in the test runtime trusts.
 * Invokers without it are refused.
 *
 * @since 4.2.3
 */
const TRUSTED_ROLE_IDENTIFIER = '1209383231867326487';

/**
 * Server Tool Features - Owner Identifier.
 *
 * The invented server owner, who can manage anyone below the bot.
 * Bulk bans refuse to target this member.
 *
 * @since 4.2.3
 */
const OWNER_IDENTIFIER = '1182746392018374650';

/**
 * Server Tool Features - Bot Identifier.
 *
 * The invented bot account the commands run as.
 * Bulk bans refuse to target it.
 *
 * @since 4.2.3
 */
const BOT_IDENTIFIER = '1182746392018374651';

/**
 * Server Tool Features - Create Collection.
 *
 * Builds the few collection methods the server tools read from a member,
 * role, or emoji cache.
 *
 * @param {Tests_Lib_ServerToolFeatures_CreateCollection_Values<Value>} values - Values.
 *
 * @returns {Tests_Lib_ServerToolFeatures_CreateCollection_Returns<Value>}
 *
 * @since 4.2.3
 */
function createCollection<Value extends Tests_Lib_ServerToolFeatures_Identified>(values: Tests_Lib_ServerToolFeatures_CreateCollection_Values<Value>): Tests_Lib_ServerToolFeatures_CreateCollection_Returns<Value> {
  return {
    has: (identifier) => values.some((value) => value['id'] === identifier),
    map: (mapper) => values.map((value) => mapper(value)),
    size: values.length,
    some: (predicate) => values.some((value) => predicate(value)),
  };
}

/**
 * Server Tool Features - Create Member.
 *
 * Builds a server member with roles, a top role position, Discord permissions,
 * and a voice state the tools can read and change.
 *
 * @param {Tests_Lib_ServerToolFeatures_CreateMember_Options} options - Options.
 *
 * @returns {Tests_Lib_ServerToolFeatures_CreateMember_Returns}
 *
 * @since 4.2.3
 */
function createMember(options: Tests_Lib_ServerToolFeatures_CreateMember_Options): Tests_Lib_ServerToolFeatures_CreateMember_Returns {
  return {
    displayName: options['displayName'] ?? options['identifier'],
    id: options['identifier'],
    permissions: {
      has: (permission) => options['permissions'].includes(permission),
    },
    roles: {
      add: vi.fn().mockResolvedValue(undefined),
      cache: createCollection(options['roleIdentifiers'].map((identifier) => ({ id: identifier }))),
      highest: {
        position: options['position'],
      },
      remove: vi.fn().mockResolvedValue(undefined),
    },
    voice: {
      channelId: options['voiceChannelIdentifier'] ?? null,
      disconnect: vi.fn().mockResolvedValue(undefined),
      setChannel: vi.fn().mockResolvedValue(undefined),
    },
  };
}

/**
 * Server Tool Features - Create Guild.
 *
 * Builds the server the command runs in, with its cached members, the bot's own
 * member, and its custom emojis.
 *
 * @param {Tests_Lib_ServerToolFeatures_CreateGuild_Options} options - Options.
 *
 * @returns {Tests_Lib_ServerToolFeatures_CreateGuild_Returns}
 *
 * @since 4.2.3
 */
function createGuild(options: Tests_Lib_ServerToolFeatures_CreateGuild_Options): Tests_Lib_ServerToolFeatures_CreateGuild_Returns {
  return {
    emojis: {
      cache: createCollection(options['emojis'].map((name, index) => ({
        id: `emoji-${String(index)}`,
        name,
      }))),
      fetch: vi.fn().mockResolvedValue(undefined),
    },
    id: GUILD_IDENTIFIER,
    memberCount: 120,
    members: {
      ban: vi.fn().mockResolvedValue(undefined),
      cache: createCollection(options['members']),
      fetch: vi.fn((identifier: Tests_Lib_ServerToolFeatures_CreateGuild_Identifier) => {
        const member: Tests_Lib_ServerToolFeatures_CreateGuild_Member = options['members'].find((entry) => entry['id'] === identifier);

        return (member === undefined) ? Promise.reject(new Error('Unknown Member')) : Promise.resolve(member);
      }),
      me: options['me'],
    },
    ownerId: OWNER_IDENTIFIER,
  };
}

/**
 * Server Tool Features - Create Interaction.
 *
 * Builds a slash command interaction whose options answer from the given values,
 * so a test can describe a command as a plain object.
 *
 * @param {Tests_Lib_ServerToolFeatures_CreateInteraction_Options} options - Options.
 *
 * @returns {Tests_Lib_ServerToolFeatures_CreateInteraction_Returns}
 *
 * @since 4.2.3
 */
function createInteraction(options: Tests_Lib_ServerToolFeatures_CreateInteraction_Options): Tests_Lib_ServerToolFeatures_CreateInteraction_Returns {
  /**
   * Server Tool Features - Create Interaction - Value.
   *
   * Answers one slash command option from the test's values, or null when
   * the option was left out.
   *
   * @param {string} name - Name.
   *
   * @returns {unknown}
   *
   * @since 4.2.3
   */
  const value: Tests_Lib_ServerToolFeatures_CreateInteraction_Value = (name) => options['values'][name] ?? null;

  return {
    client: {
      user: {
        id: BOT_IDENTIFIER,
      },
    },
    commandName: options['commandName'],
    deferReply: vi.fn().mockResolvedValue(undefined),
    deferred: false,
    editReply: vi.fn().mockResolvedValue(undefined),
    guild: options['guild'],
    guildId: options['guild']['id'],
    inCachedGuild: () => true,
    isChatInputCommand: () => true,
    member: options['invoker'],
    options: {
      getBoolean: value,
      getChannel: value,
      getInteger: value,
      getRole: value,
      getString: value,
      getUser: value,
    },
    replied: false,
    reply: vi.fn().mockResolvedValue(undefined),
    user: {
      id: options['invoker']['id'],
    },
  };
}

/**
 * Server Tool Features - All Permissions.
 *
 * Every Discord permission the server tools check before running.
 * The default invoker holds all of them.
 *
 * @since 4.2.3
 */
const allPermissions: Tests_Lib_ServerToolFeatures_Permissions = [
  'BanMembers',
  'ManageGuild',
  'ManageRoles',
  'MoveMembers',
];

/**
 * Server Tool Features - Create Invoker.
 *
 * Builds a trusted moderator with the given Discord permissions.
 * Tests strip permissions from it to check refusals.
 *
 * @param {Tests_Lib_ServerToolFeatures_CreateInvoker_Permissions} permissions - Permissions.
 *
 * @returns {Tests_Lib_ServerToolFeatures_CreateInvoker_Returns}
 *
 * @since 4.2.3
 */
function createInvoker(permissions: Tests_Lib_ServerToolFeatures_CreateInvoker_Permissions): Tests_Lib_ServerToolFeatures_CreateInvoker_Returns {
  return createMember({
    identifier: '1182746392018374652',
    permissions,
    position: 10,
    roleIdentifiers: [TRUSTED_ROLE_IDENTIFIER],
  });
}

/**
 * Server Tool Features - Run Command.
 *
 * Registers every server tool on a fresh client, sends it the interaction, and
 * returns what the bot answered privately.
 *
 * @param {Tests_Lib_ServerToolFeatures_RunCommand_Interaction} interaction - Interaction.
 *
 * @returns {Tests_Lib_ServerToolFeatures_RunCommand_Returns}
 *
 * @since 4.2.3
 */
async function runCommand(interaction: Tests_Lib_ServerToolFeatures_RunCommand_Interaction): Tests_Lib_ServerToolFeatures_RunCommand_Returns {
  const client: Tests_Lib_ServerToolFeatures_RunCommand_Client = new TestChatPlatformClient();
  const trustedRoles: Tests_Lib_ServerToolFeatures_RunCommand_TrustedRoles = {
    'allowed-roles': [{
      'role-id': TRUSTED_ROLE_IDENTIFIER,
    }],
  };

  prepareServerToolFeatures({
    features: {
      'server-tools': {
        configuration: {
          'bulk-ban': trustedRoles,
          'fetch-duplicates': trustedRoles,
          'fetch-emojis': trustedRoles,
          'fetch-members': trustedRoles,
          'role-manager': trustedRoles,
          'voice-tools': trustedRoles,
        },
        enabled: true,
      },
    },
  }).register(client, GUILD_IDENTIFIER);

  client.emit(chatPlatformEvents['InteractionCreate'], interaction);

  await vi.waitFor(() => {
    expect(interaction['editReply']).toHaveBeenCalled();

    return;
  });

  client.destroy();

  return interaction['editReply'].mock.calls[0]![0];
}

/**
 * Server Tool Features - Server Tool Runtime.
 *
 * Verifies bounded command admission and duplicate-name decisions without Discord mutations.
 * The tests never register commands or moderate a live server.
 *
 * @since 4.0.0
 */
describe('server tool runtime', () => {
  it('groups normalized duplicate display names deterministically', () => {
    expect(findDuplicateMemberNames([
      {
        displayName: 'Alice',
        identifier: '1',
      },
      {
        displayName: ' alice ',
        identifier: '2',
      },
      {
        displayName: 'Bob',
        identifier: '3',
      },
    ])).toEqual([{
      displayName: 'Alice',
      identifiers: [
        '1',
        '2',
      ],
    }]);

    return;
  });

  it('requests member and voice events for the full valid command set', () => {
    const prepared: Lib_ServerToolFeatures_PrepareServerToolFeatures_Returns = prepareServerToolFeatures({
      features: {
        'server-tools': {
          configuration: {
            'bulk-ban': {
              'allowed-roles': [{
                'role-id': '1209383231867326487',
              }],
            },
            'fetch-duplicates': {
              'allowed-roles': [{
                'role-id': '1209383231867326487',
              }],
            },
            'fetch-emojis': {
              'allowed-roles': [{
                'role-id': '1209383231867326487',
              }],
            },
            'fetch-members': {
              'allowed-roles': [{
                'role-id': '1209383231867326487',
              }],
            },
            'role-manager': {
              'allowed-roles': [{
                'role-id': '1209383231867326487',
              }],
            },
            'voice-tools': {
              'allowed-roles': [{
                'role-id': '1209383231867326487',
              }],
            },
          },
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual(['server-tools']);

    expect(prepared['configurationErrors']).toEqual([]);

    expect(prepared['intents']).toEqual([
      chatPlatformIntents['GuildMembers'],
      chatPlatformIntents['GuildVoiceStates'],
    ]);

    return;
  });

  it('rejects commands without an explicit trusted role', () => {
    const prepared: Lib_ServerToolFeatures_PrepareServerToolFeatures_Returns = prepareServerToolFeatures({
      features: {
        'server-tools': {
          configuration: {
            'bulk-ban': {
              'allowed-roles': [],
            },
          },
          enabled: true,
        },
      },
    });

    expect(prepared['activeFeatureKeys']).toEqual([]);

    expect(prepared['configurationErrors'][0]).toContain('bulk-ban.allowed-roles');

    return;
  });

  it('places required Discord options before optional options', () => {
    const commands: Lib_ServerToolFeatures_CreateCommandData_Returns = createCommandData({
      tools: {
        'bulk-ban': new Set(['1209383231867326487']),
        'voice-tools': new Set(['1209383231867326487']),
      },
    });

    expect(commands).toEqual(expect.arrayContaining([
      expect.objectContaining({
        name: 'stonker-voice',
        options: [
          expect.objectContaining({
            name: 'action',
            required: true,
          }),
          expect.objectContaining({
            name: 'member',
            required: true,
          }),
          expect.objectContaining({
            name: 'confirm',
            required: true,
          }),
          expect.objectContaining({
            name: 'channel',
            required: false,
          }),
        ],
      }),
      expect.objectContaining({
        name: 'stonker-bulk-ban',
        options: [
          expect.objectContaining({
            name: 'user-ids',
            required: true,
          }),
          expect.objectContaining({
            name: 'confirm',
            required: true,
          }),
          expect.objectContaining({
            name: 'delete-message-seconds',
            required: false,
          }),
        ],
      }),
    ]));

    return;
  });

  return;
});

/**
 * Server Tool Features - Server Tool Commands.
 *
 * Runs each slash command against stand-in members and roles, checking the private
 * answer and every change the command asks Discord to make.
 *
 * @since 4.2.3
 */
describe('server tool commands', () => {
  const bot: Tests_Lib_ServerToolFeatures_Bot = createMember({
    identifier: BOT_IDENTIFIER,
    permissions: [
      'BanMembers',
      'ManageRoles',
    ],
    position: 50,
    roleIdentifiers: [],
  });

  it('shows member counts and duplicate display names from the cache', async () => {
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [
        createMember({
          displayName: 'Alice',
          identifier: '1182746392018374660',
          permissions: [],
          position: 1,
          roleIdentifiers: [],
        }),
        createMember({
          displayName: ' alice ',
          identifier: '1182746392018374661',
          permissions: [],
          position: 1,
          roleIdentifiers: [],
        }),
        createMember({
          displayName: 'Bob',
          identifier: '1182746392018374662',
          permissions: [],
          position: 1,
          roleIdentifiers: [],
        }),
      ],
    });
    const emptyGuild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [],
    });

    expect(await runCommand(createInteraction({
      commandName: 'stonker-members',
      guild,
      invoker: createInvoker(allPermissions),
      values: {},
    }))).toBe('Server members: 120. Cached members: 3.');

    expect(await runCommand(createInteraction({
      commandName: 'stonker-duplicates',
      guild,
      invoker: createInvoker(allPermissions),
      values: {},
    }))).toBe([
      'Cache coverage: 3 of 120 server members.',
      'Alice: 2 cached members',
    ].join('\n'));

    expect(await runCommand(createInteraction({
      commandName: 'stonker-duplicates',
      guild: emptyGuild,
      invoker: createInvoker(allPermissions),
      values: {},
    }))).toBe([
      'Cache coverage: 0 of 120 server members.',
      'No duplicate display names were found in the current cache.',
    ].join('\n'));

    return;
  });

  it('lists server emojis in order and notes how many were left out', async () => {
    const manyEmojis: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: Array.from({ length: 52 }, (_value, index) => `emoji_${String(index).padStart(2, '0')}`),
      me: bot,
      members: [],
    });
    const unnamedEmoji: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [null],
      me: bot,
      members: [],
    });
    const noEmojis: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [],
    });

    const manyReply: Tests_Lib_ServerToolFeatures_Reply = await runCommand(createInteraction({
      commandName: 'stonker-emojis',
      guild: manyEmojis,
      invoker: createInvoker(allPermissions),
      values: {},
    }));

    expect(manyReply).toBe([
      'Server emojis: 52.',
      Array.from({ length: 50 }, (_value, index) => `emoji_${String(index).padStart(2, '0')}`).join(', '),
      '2 more omitted.',
    ].join('\n'));

    expect(manyEmojis['emojis']['fetch']).toHaveBeenCalledOnce();

    expect(await runCommand(createInteraction({
      commandName: 'stonker-emojis',
      guild: unnamedEmoji,
      invoker: createInvoker(allPermissions),
      values: {},
    }))).toBe([
      'Server emojis: 1.',
      'emoji-0',
    ].join('\n'));

    expect(await runCommand(createInteraction({
      commandName: 'stonker-emojis',
      guild: noEmojis,
      invoker: createInvoker(allPermissions),
      values: {},
    }))).toBe([
      'Server emojis: 0.',
      'No custom emojis are configured.',
    ].join('\n'));

    return;
  });

  it('refuses members without the trusted role or the needed discord permission', async () => {
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [],
    });
    const untrusted: Tests_Lib_ServerToolFeatures_Invoker = createMember({
      identifier: '1182746392018374653',
      permissions: allPermissions,
      position: 10,
      roleIdentifiers: [],
    });

    const admissionCases: Tests_Lib_ServerToolFeatures_AdmissionCases = [
      {
        commandName: 'stonker-members',
        invoker: untrusted,
      },
      {
        commandName: 'stonker-members',
        invoker: createInvoker([]),
      },
      {
        commandName: 'stonker-bulk-ban',
        invoker: createInvoker(['ManageGuild']),
      },
      {
        commandName: 'stonker-role',
        invoker: createInvoker(['ManageGuild']),
      },
      {
        commandName: 'stonker-voice',
        invoker: createInvoker(['ManageGuild']),
      },
    ];

    for (const admissionCase of admissionCases) {
      expect(await runCommand(createInteraction({
        commandName: admissionCase['commandName'],
        guild,
        invoker: admissionCase['invoker'],
        values: {},
      }))).toBe('You do not have both the configured trusted role and required Discord permission.');
    }

    return;
  });

  it('bulk bans confirmed targets and reports how many bans went through', async () => {
    const firstTarget: Tests_Lib_ServerToolFeatures_Target = createMember({
      identifier: '1182746392018374670',
      permissions: [],
      position: 1,
      roleIdentifiers: [],
    });
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [firstTarget],
    });

    guild['members']['ban'].mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('Missing Permissions'));

    expect(await runCommand(createInteraction({
      commandName: 'stonker-bulk-ban',
      guild,
      invoker: createInvoker(allPermissions),
      values: {
        'confirm': true,
        'delete-message-seconds': 3600,
        'user-ids': '1182746392018374670, 1182746392018374671 1182746392018374670',
      },
    }))).toBe('Bulk ban complete: 1 succeeded, 1 failed.');

    expect(guild['members']['ban']).toHaveBeenCalledWith('1182746392018374670', {
      deleteMessageSeconds: 3600,
      reason: 'Confirmed Stonker bulk ban by 1182746392018374652',
    });

    expect(guild['members']['ban']).toHaveBeenCalledTimes(2);

    return;
  });

  it('refuses unsafe or unconfirmed bulk bans before banning anyone', async () => {
    const seniorTarget: Tests_Lib_ServerToolFeatures_Target = createMember({
      identifier: '1182746392018374672',
      permissions: [],
      position: 20,
      roleIdentifiers: [],
    });
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [seniorTarget],
    });
    const botWithoutBan: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: createMember({
        identifier: BOT_IDENTIFIER,
        permissions: [],
        position: 50,
        roleIdentifiers: [],
      }),
      members: [],
    });
    const cases: Tests_Lib_ServerToolFeatures_CommandCases = [
      {
        expected: 'No members were banned because confirmation was false.',
        values: {
          'confirm': false,
          'user-ids': '1182746392018374672',
        },
      },
      {
        expected: 'Provide between 1 and 25 unique Discord user IDs.',
        values: {
          'confirm': true,
          'user-ids': ' , ',
        },
      },
      {
        expected: 'Every target must be a valid Discord user ID.',
        values: {
          'confirm': true,
          'user-ids': 'not-an-id',
        },
      },
      {
        expected: 'The invoker, server owner, and bot cannot be bulk-ban targets.',
        values: {
          'confirm': true,
          'user-ids': OWNER_IDENTIFIER,
        },
      },
      {
        expected: 'The bot does not currently have permission to ban members.',
        guild: botWithoutBan,
        values: {
          'confirm': true,
          'user-ids': '1182746392018374672',
        },
      },
      {
        expected: 'Target 1182746392018374672 is above a manageable role boundary; no bans were started.',
        values: {
          'confirm': true,
          'user-ids': '1182746392018374672',
        },
      },
    ];

    for (const testCase of cases) {
      expect(await runCommand(createInteraction({
        commandName: 'stonker-bulk-ban',
        guild: testCase['guild'] ?? guild,
        invoker: createInvoker(allPermissions),
        values: testCase['values'],
      }))).toBe(testCase['expected']);
    }

    expect(guild['members']['ban']).not.toHaveBeenCalled();

    return;
  });

  it('adds and removes roles only inside the manageable hierarchy', async () => {
    const target: Tests_Lib_ServerToolFeatures_Target = createMember({
      identifier: '1182746392018374680',
      permissions: [],
      position: 2,
      roleIdentifiers: ['1209383231867326480'],
    });
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [target],
    });
    const lowRole: Tests_Lib_ServerToolFeatures_Values = {
      id: '1209383231867326481',
      managed: false,
      name: 'Helper',
      position: 3,
    };
    const heldRole: Tests_Lib_ServerToolFeatures_Values = {
      id: '1209383231867326480',
      managed: false,
      name: 'Member',
      position: 2,
    };
    const highRole: Tests_Lib_ServerToolFeatures_Values = {
      id: '1209383231867326482',
      managed: false,
      name: 'Admin',
      position: 60,
    };
    const user: Tests_Lib_ServerToolFeatures_Values = {
      id: '1182746392018374680',
      username: 'alice',
    };
    const cases: Tests_Lib_ServerToolFeatures_CommandCases = [
      {
        expected: 'No role was changed because confirmation was false.',
        values: {
          action: 'add',
          confirm: false,
          member: user,
          role: lowRole,
        },
      },
      {
        expected: 'Added Helper to alice.',
        values: {
          action: 'add',
          confirm: true,
          member: user,
          role: lowRole,
        },
      },
      {
        expected: 'The member already has that role.',
        values: {
          action: 'add',
          confirm: true,
          member: user,
          role: heldRole,
        },
      },
      {
        expected: 'Removed Member from alice.',
        values: {
          action: 'remove',
          confirm: true,
          member: user,
          role: heldRole,
        },
      },
      {
        expected: 'The member does not have that role.',
        values: {
          action: 'remove',
          confirm: true,
          member: user,
          role: lowRole,
        },
      },
      {
        expected: 'That member or role is outside the manageable hierarchy.',
        values: {
          action: 'add',
          confirm: true,
          member: user,
          role: highRole,
        },
      },
      {
        expected: 'That member or role is outside the manageable hierarchy.',
        values: {
          action: 'add',
          confirm: true,
          member: user,
          role: {
            ...lowRole,
            managed: true,
          },
        },
      },
    ];

    for (const testCase of cases) {
      expect(await runCommand(createInteraction({
        commandName: 'stonker-role',
        guild,
        invoker: createInvoker(allPermissions),
        values: testCase['values'],
      }))).toBe(testCase['expected']);
    }

    expect(target['roles']['add']).toHaveBeenCalledOnce();

    expect(target['roles']['add']).toHaveBeenCalledWith(lowRole, 'Confirmed Stonker role action by 1182746392018374652');

    expect(target['roles']['remove']).toHaveBeenCalledOnce();

    return;
  });

  it('disconnects or moves members who are in voice', async () => {
    const inVoice: Tests_Lib_ServerToolFeatures_Target = createMember({
      identifier: '1182746392018374690',
      permissions: [],
      position: 1,
      roleIdentifiers: [],
      voiceChannelIdentifier: '1209383231867326490',
    });
    const notInVoice: Tests_Lib_ServerToolFeatures_Target = createMember({
      identifier: '1182746392018374691',
      permissions: [],
      position: 1,
      roleIdentifiers: [],
    });
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [
        inVoice,
        notInVoice,
      ],
    });
    const stage: Tests_Lib_ServerToolFeatures_Values = {
      guild: {
        id: GUILD_IDENTIFIER,
      },
      isVoiceBased: () => true,
      name: 'Stage',
    };
    const textChannel: Tests_Lib_ServerToolFeatures_Values = {
      guild: {
        id: GUILD_IDENTIFIER,
      },
      isVoiceBased: () => false,
      name: 'general',
    };
    const carol: Tests_Lib_ServerToolFeatures_Values = {
      id: inVoice['id'],
      username: 'carol',
    };
    const cases: Tests_Lib_ServerToolFeatures_CommandCases = [
      {
        expected: 'No voice state was changed because confirmation was false.',
        values: {
          action: 'disconnect',
          confirm: false,
          member: carol,
        },
      },
      {
        expected: 'The selected member is not connected to voice.',
        values: {
          action: 'disconnect',
          confirm: true,
          member: {
            id: notInVoice['id'],
            username: 'bob',
          },
        },
      },
      {
        expected: 'Disconnected carol from voice.',
        values: {
          action: 'disconnect',
          confirm: true,
          member: carol,
        },
      },
      {
        expected: 'Choose a destination voice channel for a move.',
        values: {
          action: 'move',
          confirm: true,
          member: carol,
        },
      },
      {
        expected: 'Choose a destination voice channel for a move.',
        values: {
          action: 'move',
          channel: textChannel,
          confirm: true,
          member: carol,
        },
      },
      {
        expected: 'Moved carol to Stage.',
        values: {
          action: 'move',
          channel: stage,
          confirm: true,
          member: carol,
        },
      },
    ];

    for (const testCase of cases) {
      expect(await runCommand(createInteraction({
        commandName: 'stonker-voice',
        guild,
        invoker: createInvoker(allPermissions),
        values: testCase['values'],
      }))).toBe(testCase['expected']);
    }

    expect(inVoice['voice']['disconnect']).toHaveBeenCalledWith('Confirmed Stonker voice action');

    expect(inVoice['voice']['setChannel']).toHaveBeenCalledWith(stage, 'Confirmed Stonker voice action');

    return;
  });

  it('tells the moderator when a command fails part way through', async () => {
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [],
    });

    const deferredInteraction: Tests_Lib_ServerToolFeatures_RunCommand_Interaction = {
      ...createInteraction({
        commandName: 'stonker-role',
        guild,
        invoker: createInvoker(allPermissions),
        values: {
          action: 'add',
          confirm: true,
          member: {
            id: '1182746392018374699',
            username: 'ghost',
          },
          role: {
            id: '1209383231867326481',
            managed: false,
            name: 'Helper',
            position: 3,
          },
        },
      }),
      deferred: true,
    };

    expect(await runCommand(deferredInteraction)).toBe('The command could not be completed. Review the bot logs.');

    return;
  });

  it('ignores interactions that are not its slash commands in this server', async () => {
    const client: Tests_Lib_ServerToolFeatures_RunCommand_Client = new TestChatPlatformClient();
    const guild: Tests_Lib_ServerToolFeatures_Guild = createGuild({
      emojis: [],
      me: bot,
      members: [],
    });
    const buttonPress: Tests_Lib_ServerToolFeatures_RunCommand_Interaction = {
      ...createInteraction({
        commandName: 'stonker-members',
        guild,
        invoker: createInvoker(allPermissions),
        values: {},
      }),
      isChatInputCommand: () => false,
    };
    const otherServer: Tests_Lib_ServerToolFeatures_RunCommand_Interaction = {
      ...createInteraction({
        commandName: 'stonker-members',
        guild,
        invoker: createInvoker(allPermissions),
        values: {},
      }),
      guildId: '1197999049190674400',
    };
    const otherCommand: Tests_Lib_ServerToolFeatures_RunCommand_Interaction = createInteraction({
      commandName: 'other-bot-command',
      guild,
      invoker: createInvoker(allPermissions),
      values: {},
    });

    prepareServerToolFeatures({
      features: {
        'server-tools': {
          configuration: {
            'fetch-members': {
              'allowed-roles': [{
                'role-id': TRUSTED_ROLE_IDENTIFIER,
              }],
            },
          },
          enabled: true,
        },
      },
    }).register(client, GUILD_IDENTIFIER);

    client.emit(chatPlatformEvents['InteractionCreate'], buttonPress);

    client.emit(chatPlatformEvents['InteractionCreate'], otherServer);

    client.emit(chatPlatformEvents['InteractionCreate'], otherCommand);

    await new Promise((resolve) => {
      setTimeout(resolve, 20);

      return;
    });

    expect(buttonPress['deferReply']).not.toHaveBeenCalled();

    expect(otherServer['deferReply']).not.toHaveBeenCalled();

    expect(otherCommand['deferReply']).not.toHaveBeenCalled();

    client.destroy();

    return;
  });

  return;
});
