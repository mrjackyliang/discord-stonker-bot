import {
  Client,
  Pool,
} from 'pg';
import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  claimNextJob,
  saveLegacyImport,
} from '../../lib/database.js';
import { scheduleFeatureJobs } from '../../lib/worker-scheduler.js';
import { createTestDatabase } from '../support/database.js';

import type { PoolClient } from 'pg';
import type { Mock } from 'vitest';

import type {
  Tests_Lib_Database_ClientQuery,
  Tests_Lib_Database_ConnectReturns,
  Tests_Lib_Database_Job,
  Tests_Lib_Database_OriginalConnect,
  Tests_Lib_Database_OriginalQuery,
  Tests_Lib_Database_Pool,
  Tests_Lib_Database_QueryReturns,
  Tests_Lib_Database_QueryRows,
  Tests_Lib_Database_QueryText,
  Tests_Lib_Database_QueryTexts,
  Tests_Lib_Database_QueryValues,
  Tests_Lib_Database_TestDatabase,
  Tests_Lib_Database_WriteQueries,
} from '../../types/tests/lib/database.test.d.ts';

/**
 * Database - Legacy Import Transaction.
 *
 * Verifies every destructive legacy-import write shares one database client
 * and one transaction so a later failure cannot leave a partial migration.
 *
 * @since 4.0.0
 */
describe('legacy import transaction', () => {
  it('uses one transaction for configuration, secrets, and report writes', async () => {
    const queryTexts: Tests_Lib_Database_QueryTexts = [];
    const query: Mock = vi.fn(async (
      queryText: Tests_Lib_Database_QueryText,
    ): Tests_Lib_Database_QueryReturns => {
      queryTexts.push(queryText);
      const rows: Tests_Lib_Database_QueryRows = [];

      if (queryText.includes('RETURNING revision::text') === true) {
        rows.push({
          revision: '2',
        });
      }

      return {
        command: '',
        fields: [],
        oid: 0,
        rowCount: 1,
        rows,
      };
    });
    const release: Mock = vi.fn();
    const client: PoolClient = Object.assign(new Client(), {
      query,
      release,
    });
    const pool: Pool = new Pool();
    const connect: Mock = vi.fn(async (): Tests_Lib_Database_ConnectReturns => client);

    pool.connect = connect;

    await saveLegacyImport(
      pool,
      '1197999049190674442',
      {
        core: {},
        features: {},
      },
      [],
      {
        botTokenImported: true,
        enabled: [],
        imported: [],
        importedAt: '2026-10-22T12:00:00.000Z',
        needsAttention: [],
        secretsImported: 0,
        skipped: [],
        warnings: [],
      },
      'encrypted-discord-token',
    );

    expect(connect).toHaveBeenCalledTimes(1);

    expect(queryTexts.filter((queryText) => queryText === 'BEGIN')).toHaveLength(1);

    expect(queryTexts.filter((queryText) => queryText === 'COMMIT')).toHaveLength(1);

    expect(queryTexts.some((queryText) => queryText.includes(
      'SET discord_token_ciphertext = $1',
    ))).toBe(true);

    expect(release).toHaveBeenCalledTimes(1);

    await pool.end();

    return;
  });

  return;
});

/**
 * Database - Job Claiming.
 *
 * Verifies Discord work waits while the bot is stopped and a stale job already
 * at its attempt limit becomes failed instead of receiving another try.
 *
 * @since 4.0.0
 */
describe('job claiming', () => {
  it('does not spend Discord delivery attempts while the bot is stopped', async () => {
    const database: Tests_Lib_Database_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_Database_Pool = database['pool'];

    try {
      await pool.query('INSERT INTO jobs (type, payload) VALUES (\'discord.message.send\', \'{}\'::jsonb)');

      expect(await claimNextJob(pool, 'worker-one', 3)).toBeUndefined();

      expect((await pool.query('SELECT attempts, status FROM jobs')).rows).toEqual([{
        attempts: 0,
        status: 'pending',
      }]);

      await pool.query('UPDATE bot_runtime_control SET desired_state = \'running\', discord_token_ciphertext = \'fixture-token\' WHERE singleton = TRUE');

      expect(await claimNextJob(pool, 'worker-one', 3)).toEqual(expect.objectContaining({
        attempts: 1,
        type: 'discord.message.send',
      }));
    } finally {
      await pool.end();
    }

    return;
  });

  it('fails a stale job that has already reached its attempt limit', async () => {
    const database: Tests_Lib_Database_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_Database_Pool = database['pool'];

    try {
      await pool.query('INSERT INTO jobs (type, payload, status, attempts, locked_at, locked_by) VALUES (\'rss.feed.fetch\', \'{}\'::jsonb, \'running\', 3, NOW() - INTERVAL \'10 minutes\', \'gone-worker\')');

      expect(await claimNextJob(pool, 'worker-two', 3)).toBeUndefined();

      const job: Tests_Lib_Database_Job = (await pool.query('SELECT attempts, last_error, locked_at, locked_by, status FROM jobs')).rows[0];

      expect(job).toEqual({
        attempts: 3,
        last_error: 'The worker stopped during the final attempt.',
        locked_at: null,
        locked_by: null,
        status: 'failed',
      });
    } finally {
      await pool.end();
    }

    return;
  });

  it('reclaims a stale running job below its attempt limit', async () => {
    const database: Tests_Lib_Database_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_Database_Pool = database['pool'];

    try {
      await pool.query('INSERT INTO jobs (type, payload, status, attempts, locked_at, locked_by) VALUES (\'rss.feed.fetch\', \'{}\'::jsonb, \'running\', 1, NOW() - INTERVAL \'10 minutes\', \'gone-worker\')');

      expect(await claimNextJob(pool, 'worker-two', 3)).toEqual(expect.objectContaining({
        attempts: 2,
        type: 'rss.feed.fetch',
      }));
    } finally {
      await pool.end();
    }

    return;
  });

  it('does not open a write transaction when polling an idle queue', async () => {
    const database: Tests_Lib_Database_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_Database_Pool = database['pool'];
    const queryTexts: Tests_Lib_Database_QueryTexts = [];
    const originalConnect: Tests_Lib_Database_OriginalConnect = pool.connect.bind(pool);
    const originalQuery: Tests_Lib_Database_OriginalQuery = pool.query.bind(pool);
    const connectSpy: Mock = vi.fn(async () => {
      const client: PoolClient = await originalConnect();
      const clientQuery: Tests_Lib_Database_ClientQuery = client.query.bind(client);

      Object.assign(client, {
        query: async (text: Tests_Lib_Database_QueryText, values?: Tests_Lib_Database_QueryValues) => {
          queryTexts.push(text);

          return clientQuery(text, values);
        },
      });

      return client;
    });

    Object.assign(pool, {
      connect: connectSpy,
      query: async (text: Tests_Lib_Database_QueryText, values?: Tests_Lib_Database_QueryValues) => {
        queryTexts.push(text);

        return originalQuery(text, values);
      },
    });

    try {
      expect(await claimNextJob(pool, 'worker-idle', 3)).toBeUndefined();

      const writeQueries: Tests_Lib_Database_WriteQueries = queryTexts.filter(
        (queryText) => queryText === 'BEGIN'
          || queryText === 'COMMIT'
          || queryText.includes('UPDATE jobs') === true,
      );

      expect(connectSpy).not.toHaveBeenCalled();

      expect(writeQueries).toEqual([]);
    } finally {
      await pool.end();
    }

    return;
  });

  it('skips scheduler cursor write transactions on idle ticks within the flush interval', async () => {
    const database: Tests_Lib_Database_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_Database_Pool = database['pool'];

    try {
      await scheduleFeatureJobs(pool, new Date('2026-10-23T13:30:00.000Z'));

      const queryTexts: Tests_Lib_Database_QueryTexts = [];
      const originalConnect: Tests_Lib_Database_OriginalConnect = pool.connect.bind(pool);
      const connectSpy: Mock = vi.fn(async () => {
        const client: PoolClient = await originalConnect();
        const clientQuery: Tests_Lib_Database_ClientQuery = client.query.bind(client);

        Object.assign(client, {
          query: async (text: Tests_Lib_Database_QueryText, values?: Tests_Lib_Database_QueryValues) => {
            queryTexts.push(text);

            return clientQuery(text, values);
          },
        });

        return client;
      });

      Object.assign(pool, {
        connect: connectSpy,
      });

      await scheduleFeatureJobs(pool, new Date('2026-10-23T13:30:01.000Z'));

      expect(connectSpy).not.toHaveBeenCalled();

      expect(queryTexts).toEqual([]);

      await scheduleFeatureJobs(pool, new Date('2026-10-23T13:31:00.000Z'));

      expect(connectSpy).toHaveBeenCalledTimes(1);
    } finally {
      await pool.end();
    }

    return;
  });

  return;
});
