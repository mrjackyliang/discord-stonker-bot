import { randomBytes } from 'node:crypto';
import {
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { prepareCredentialKey } from '../../lib/credential-key.js';
import {
  encryptDiscordToken,
  encryptSecret,
} from '../../lib/credential-vault.js';
import { createNotificationTarget } from '../../lib/notification-targets.js';
import {
  dismissRemovedSecrets,
  listRemovedSecrets,
} from '../../lib/removed-secrets.js';
import { createTestDatabase } from '../support/database.js';
import { seedServer } from '../support/harness.js';
import { createTestUser } from '../support/sessions.js';

import type {
  Tests_Lib_CredentialKey_Count,
  Tests_Lib_CredentialKey_Directory,
  Tests_Lib_CredentialKey_GetTestDatabase_Returns,
  Tests_Lib_CredentialKey_Key,
  Tests_Lib_CredentialKey_KeyContents,
  Tests_Lib_CredentialKey_KeyPath,
  Tests_Lib_CredentialKey_Mode,
  Tests_Lib_CredentialKey_Notification,
  Tests_Lib_CredentialKey_OtherKey,
  Tests_Lib_CredentialKey_Owner,
  Tests_Lib_CredentialKey_OwnerId,
  Tests_Lib_CredentialKey_Pool,
  Tests_Lib_CredentialKey_RemovedSecretKinds,
  Tests_Lib_CredentialKey_RemovedSecretNotices,
  Tests_Lib_CredentialKey_RemovedSecrets,
  Tests_Lib_CredentialKey_TestDatabase,
} from '../../types/tests/lib/credential-key.test.d.ts';

/**
 * Credential Key - Directory.
 *
 * Holds the key file for the current test, in the system's temporary folder.
 * Each test gets a new, empty folder.
 *
 * @since 4.0.0
 */
let directory: Tests_Lib_CredentialKey_Directory = '';

/**
 * Credential Key - Test Database.
 *
 * Holds the migrated in-memory database for the current test.
 * Each test starts from a fresh copy.
 *
 * @since 4.0.0
 */
let testDatabase: Tests_Lib_CredentialKey_TestDatabase = undefined;

/**
 * Credential Key - Get Test Database.
 *
 * Returns the current test's database.
 * It fails loudly when no setup hook ran.
 *
 * @returns {Tests_Lib_CredentialKey_GetTestDatabase_Returns}
 *
 * @since 4.0.0
 */
function getTestDatabase(): Tests_Lib_CredentialKey_GetTestDatabase_Returns {
  if (testDatabase === undefined) {
    throw new Error('The test database is not ready.');
  }

  return testDatabase;
}

/**
 * Credential Key - Credential Key.
 *
 * Checks that a missing key gets a new one and costs only what the old key sealed,
 * and that a key file from another database stops startup instead.
 *
 * @since 4.0.0
 */
describe('credential key', () => {
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'dsb-credential-key-'));
    testDatabase = await createTestDatabase();

    return;
  });

  afterEach(async () => {
    await getTestDatabase()['pool'].end();

    testDatabase = undefined;

    await rm(directory, {
      force: true,
      recursive: true,
    });

    return;
  });

  it('makes a key on the first start and keeps it', async () => {
    const keyPath: Tests_Lib_CredentialKey_KeyPath = join(directory, 'keys', 'installation.key');

    expect(await prepareCredentialKey(getTestDatabase()['pool'], keyPath)).toEqual([]);

    const keyContents: Tests_Lib_CredentialKey_KeyContents = await readFile(keyPath, 'utf8');
    const key: Tests_Lib_CredentialKey_Key = Buffer.from(keyContents.slice(0, -1), 'hex');
    const mode: Tests_Lib_CredentialKey_Mode = ((await stat(keyPath)).mode % 512).toString(8);

    expect(keyContents).toHaveLength(65);

    expect(keyContents).toBe(`${key.toString('hex')}\n`);

    expect(key).toHaveLength(32);

    expect(mode).toBe('600');

    expect(await prepareCredentialKey(getTestDatabase()['pool'], keyPath)).toEqual([]);

    expect(await readFile(keyPath, 'utf8')).toBe(keyContents);

    return;
  });

  it('removes what a lost key sealed and lists it until it is dismissed', async () => {
    const pool: Tests_Lib_CredentialKey_Pool = getTestDatabase()['pool'];
    const keyPath: Tests_Lib_CredentialKey_KeyPath = join(directory, 'keys', 'installation.key');

    await prepareCredentialKey(pool, keyPath);

    const keyContents: Tests_Lib_CredentialKey_KeyContents = await readFile(keyPath, 'utf8');
    const key: Tests_Lib_CredentialKey_Key = Buffer.from(keyContents.slice(0, -1), 'hex');

    await seedServer(pool, '1197999049190674442', 'Stonker Lounge');

    const ownerId: Tests_Lib_CredentialKey_OwnerId = await createTestUser(pool, {
      allServers: true,
      role: 'owner',
      serverIds: [],
      username: 'owner',
    });
    const owner: Tests_Lib_CredentialKey_Owner = {
      allServers: true,
      id: ownerId,
      role: 'owner',
      serverIds: [],
      username: 'owner',
    };
    const secondOwnerId: Tests_Lib_CredentialKey_OwnerId = await createTestUser(pool, {
      allServers: true,
      role: 'operator',
      serverIds: [],
      username: 'owner2',
    });
    const secondOwner: Tests_Lib_CredentialKey_Owner = {
      allServers: true,
      id: secondOwnerId,
      role: 'operator',
      serverIds: [],
      username: 'owner2',
    };

    await pool.query('UPDATE bot_runtime_control SET discord_token_ciphertext = $1 WHERE singleton = TRUE', [encryptDiscordToken('fixture-bot-token', key)]);

    await pool.query('INSERT INTO guild_features (guild_id, feature_key, enabled) VALUES ($1, $2, TRUE)', [
      '1197999049190674442',
      'message-copiers',
    ]);

    await pool.query('INSERT INTO guild_feature_values (guild_id, feature_key, value_path, value_type, value_text) VALUES ($1, $2, $3, \'string\', $4)', [
      '1197999049190674442',
      'message-copiers',
      '$/webhook/$secret',
      'fixture-secret-key',
    ]);

    await pool.query('INSERT INTO guild_secrets (guild_id, secret_key, ciphertext) VALUES ($1, $2, $3)', [
      '1197999049190674442',
      'fixture-secret-key',
      encryptSecret('https://discord.com/api/webhooks/1/fixture', 'guild-secret:1197999049190674442:fixture-secret-key', key),
    ]);

    await pool.query('INSERT INTO panel_totp_credentials (user_id, secret_ciphertext, verified_at) VALUES ($1, $2, NOW())', [
      ownerId,
      encryptSecret('JBSWY3DPEHPK3PXP', `panel-totp:${ownerId}`, key),
    ]);

    await pool.query('INSERT INTO panel_recovery_codes (user_id, code_hash) VALUES ($1, $2)', [
      ownerId,
      'a'.repeat(64),
    ]);

    const modAlerts: Tests_Lib_CredentialKey_Notification = await createNotificationTarget(pool, key, {
      events: ['bot-disconnected'],
      name: 'Mod alerts',
      secrets: { webhookUrl: 'https://discord.com/api/webhooks/1/fixture' },
      service: 'discord',
      settings: {},
    });

    await createNotificationTarget(pool, key, {
      events: ['secrets-removed'],
      name: 'Phone',
      secrets: {},
      service: 'ntfy',
      settings: { url: 'https://ntfy.sh/stonker-alerts' },
    });

    if (modAlerts === 'name-taken') {
      throw new Error('The fixture notification could not be stored.');
    }

    await rm(keyPath);

    const removedSecrets: Tests_Lib_CredentialKey_RemovedSecrets = await prepareCredentialKey(pool, keyPath);

    expect(removedSecrets).toEqual([
      'the Bot Token',
      'the Message copiers secrets for Stonker Lounge',
      'the authenticator app for owner',
      'the Mod alerts notification',
    ]);

    expect((await pool.query('SELECT name, secrets_ciphertext, secret_fields, missing_secrets FROM notification_targets ORDER BY name')).rows).toEqual([
      {
        missing_secrets: ['webhookUrl'],
        name: 'Mod alerts',
        secret_fields: [],
        secrets_ciphertext: null,
      },
      {
        missing_secrets: [],
        name: 'Phone',
        secret_fields: [],
        secrets_ciphertext: null,
      },
    ]);

    expect(await readFile(keyPath, 'utf8')).not.toBe(keyContents);

    expect((await pool.query('SELECT discord_token_ciphertext FROM bot_runtime_control')).rows).toEqual([{
      discord_token_ciphertext: null,
    }]);

    const secretCount: Tests_Lib_CredentialKey_Count = (await pool.query('SELECT COUNT(*)::text AS count FROM guild_secrets')).rows;
    const valueCount: Tests_Lib_CredentialKey_Count = (await pool.query('SELECT COUNT(*)::text AS count FROM guild_feature_values')).rows;
    const totpCount: Tests_Lib_CredentialKey_Count = (await pool.query('SELECT COUNT(*)::text AS count FROM panel_totp_credentials UNION ALL SELECT COUNT(*)::text FROM panel_recovery_codes')).rows;

    expect(secretCount).toEqual([{ count: '0' }]);

    expect(valueCount).toEqual([{ count: '1' }]);

    expect(totpCount).toEqual([
      { count: '0' },
      { count: '0' },
    ]);

    expect(await listRemovedSecrets(pool, owner)).toEqual([
      {
        kind: 'authenticator',
        removedAt: expect.any(String),
      },
      {
        kind: 'bot-token',
        removedAt: expect.any(String),
      },
      {
        featureKey: 'message-copiers',
        featureName: 'Message copiers',
        kind: 'feature-secrets',
        removedAt: expect.any(String),
        serverId: '1197999049190674442',
        serverName: 'Stonker Lounge',
      },
      {
        kind: 'notification',
        name: 'Mod alerts',
        notificationId: modAlerts['id'],
        removedAt: expect.any(String),
      },
    ]);

    expect(await listRemovedSecrets(pool, {
      allServers: true,
      id: '999999',
      role: 'viewer',
      serverIds: [],
      username: 'viewer',
    })).toEqual([]);

    const secondOwnerNotices: Tests_Lib_CredentialKey_RemovedSecretNotices = await listRemovedSecrets(pool, secondOwner);
    const secondOwnerKinds: Tests_Lib_CredentialKey_RemovedSecretKinds = secondOwnerNotices.map((notice) => notice['kind']);

    expect(secondOwnerKinds).toEqual([
      'bot-token',
      'feature-secrets',
      'notification',
    ]);

    await dismissRemovedSecrets(pool, owner);

    expect(await listRemovedSecrets(pool, owner)).toEqual([]);

    expect(await listRemovedSecrets(pool, secondOwner)).toEqual(secondOwnerNotices);

    expect(await prepareCredentialKey(pool, keyPath)).toEqual([]);

    return;
  });

  it('converts a version 4 raw key without changing its bytes', async () => {
    const keyPath: Tests_Lib_CredentialKey_KeyPath = join(directory, 'keys', 'installation.key');

    await prepareCredentialKey(getTestDatabase()['pool'], keyPath);

    const keyContents: Tests_Lib_CredentialKey_KeyContents = await readFile(keyPath, 'utf8');
    const key: Tests_Lib_CredentialKey_Key = Buffer.from(keyContents.slice(0, -1), 'hex');

    await writeFile(keyPath, key);

    expect(await prepareCredentialKey(getTestDatabase()['pool'], keyPath)).toEqual([]);

    expect(await readFile(keyPath, 'utf8')).toBe(keyContents);

    const mode: Tests_Lib_CredentialKey_Mode = ((await stat(keyPath)).mode % 512).toString(8);

    expect(mode).toBe('600');

    return;
  });

  it('stops on a key file from another database or a damaged one', async () => {
    const keyPath: Tests_Lib_CredentialKey_KeyPath = join(directory, 'keys', 'installation.key');

    await prepareCredentialKey(getTestDatabase()['pool'], keyPath);

    const otherKey: Tests_Lib_CredentialKey_OtherKey = randomBytes(32);

    await writeFile(keyPath, `${otherKey.toString('hex')}\n`);

    await expect(prepareCredentialKey(getTestDatabase()['pool'], keyPath)).rejects.toThrow('doesn\'t belong to this database');

    await writeFile(keyPath, 'short');

    await expect(prepareCredentialKey(getTestDatabase()['pool'], keyPath)).rejects.toThrow('64 hexadecimal characters');

    return;
  });

  return;
});
