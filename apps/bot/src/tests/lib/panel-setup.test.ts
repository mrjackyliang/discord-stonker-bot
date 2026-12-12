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

import { preparePanelSetupClaim } from '../../lib/panel-setup.js';

import type { PoolClient } from 'pg';
import type { Mock } from 'vitest';

import type {
  Tests_Lib_PanelSetup_ConnectReturns,
  Tests_Lib_PanelSetup_ExpiresAt,
  Tests_Lib_PanelSetup_QueryReturns,
  Tests_Lib_PanelSetup_QueryRows,
  Tests_Lib_PanelSetup_QueryText,
  Tests_Lib_PanelSetup_QueryTexts,
  Tests_Lib_PanelSetup_Result,
} from '../../types/tests/lib/panel-setup.test.d.ts';

/**
 * Panel Setup - Prepare Panel Setup Claim Transaction.
 *
 * Verifies preparePanelSetupClaim locks panel_users inside a single checked-out
 * client transaction and cleans up cleanly on both commit and error.
 *
 * @since 4.2.6
 */
describe('prepare panel setup claim transaction', () => {
  it('locks panel_users inside a transaction and commits when issuing a setup claim', async () => {
    const queryTexts: Tests_Lib_PanelSetup_QueryTexts = [];
    const expiresAt: Tests_Lib_PanelSetup_ExpiresAt = new Date('2026-12-12T12:30:00.000Z');
    const query: Mock = vi.fn(async (
      queryText: Tests_Lib_PanelSetup_QueryText,
    ): Tests_Lib_PanelSetup_QueryReturns => {
      queryTexts.push(queryText);

      const rows: Tests_Lib_PanelSetup_QueryRows = [];

      if (queryText.includes('SELECT COUNT(*)::text AS count FROM panel_users') === true) {
        rows.push({
          count: '0',
        });
      } else if (queryText.includes('INSERT INTO panel_setup_claims') === true) {
        rows.push({
          expires_at: expiresAt,
        });
      }

      return {
        command: '',
        fields: [],
        oid: 0,
        rowCount: rows.length,
        rows,
      };
    });
    const release: Mock = vi.fn();
    const client: PoolClient = Object.assign(new Client(), {
      query,
      release,
    });
    const pool: Pool = new Pool();
    const connect: Mock = vi.fn(async (): Tests_Lib_PanelSetup_ConnectReturns => client);
    const poolQuery: Mock = vi.fn(async () => Promise.reject(new Error('preparePanelSetupClaim must use a checked-out client transaction.')));

    pool.connect = connect;

    Object.assign(pool, {
      query: poolQuery,
    });

    const result: Tests_Lib_PanelSetup_Result = await preparePanelSetupClaim(pool);

    expect(connect).toHaveBeenCalledTimes(1);

    expect(queryTexts[0]).toBe('BEGIN');

    expect(queryTexts[1]).toBe('LOCK TABLE panel_users IN EXCLUSIVE MODE');

    expect(queryTexts[2]).toContain('SELECT COUNT(*)::text AS count FROM panel_users');

    expect(queryTexts[3]).toContain('INSERT INTO panel_setup_claims');

    expect(queryTexts[4]).toBe('COMMIT');

    expect(queryTexts).toHaveLength(5);

    expect(release).toHaveBeenCalledTimes(1);

    expect(result).toBeDefined();

    if (result !== undefined) {
      expect(result['expiresAt']).toBe(expiresAt.toISOString());
    }

    await pool.end();

    return;
  });

  it('locks panel_users inside a transaction, clears stale claims, and commits when an account exists', async () => {
    const queryTexts: Tests_Lib_PanelSetup_QueryTexts = [];
    const query: Mock = vi.fn(async (
      queryText: Tests_Lib_PanelSetup_QueryText,
    ): Tests_Lib_PanelSetup_QueryReturns => {
      queryTexts.push(queryText);

      const rows: Tests_Lib_PanelSetup_QueryRows = [];

      if (queryText.includes('SELECT COUNT(*)::text AS count FROM panel_users') === true) {
        rows.push({
          count: '1',
        });
      }

      return {
        command: '',
        fields: [],
        oid: 0,
        rowCount: rows.length,
        rows,
      };
    });
    const release: Mock = vi.fn();
    const client: PoolClient = Object.assign(new Client(), {
      query,
      release,
    });
    const pool: Pool = new Pool();
    const connect: Mock = vi.fn(async (): Tests_Lib_PanelSetup_ConnectReturns => client);
    const poolQuery: Mock = vi.fn(async () => Promise.reject(new Error('preparePanelSetupClaim must use a checked-out client transaction.')));

    pool.connect = connect;

    Object.assign(pool, {
      query: poolQuery,
    });

    const result: Tests_Lib_PanelSetup_Result = await preparePanelSetupClaim(pool);

    expect(connect).toHaveBeenCalledTimes(1);

    expect(queryTexts).toEqual([
      'BEGIN',
      'LOCK TABLE panel_users IN EXCLUSIVE MODE',
      'SELECT COUNT(*)::text AS count FROM panel_users',
      'DELETE FROM panel_setup_claims',
      'COMMIT',
    ]);

    expect(release).toHaveBeenCalledTimes(1);

    expect(result).toBeUndefined();

    await pool.end();

    return;
  });

  it('rolls back the transaction and releases the client when a query fails', async () => {
    const queryTexts: Tests_Lib_PanelSetup_QueryTexts = [];
    const query: Mock = vi.fn(async (
      queryText: Tests_Lib_PanelSetup_QueryText,
    ): Tests_Lib_PanelSetup_QueryReturns => {
      queryTexts.push(queryText);

      if (queryText.includes('SELECT COUNT(*)::text AS count FROM panel_users') === true) {
        return {
          command: '',
          fields: [],
          oid: 0,
          rowCount: 1,
          rows: [{
            count: '0',
          }],
        };
      }

      if (queryText.includes('INSERT INTO panel_setup_claims') === true) {
        throw new Error('Simulated insert failure.');
      }

      return {
        command: '',
        fields: [],
        oid: 0,
        rowCount: 0,
        rows: [],
      };
    });
    const release: Mock = vi.fn();
    const client: PoolClient = Object.assign(new Client(), {
      query,
      release,
    });
    const pool: Pool = new Pool();
    const connect: Mock = vi.fn(async (): Tests_Lib_PanelSetup_ConnectReturns => client);
    const poolQuery: Mock = vi.fn(async () => Promise.reject(new Error('preparePanelSetupClaim must use a checked-out client transaction.')));

    pool.connect = connect;

    Object.assign(pool, {
      query: poolQuery,
    });

    await expect(preparePanelSetupClaim(pool)).rejects.toThrow('Simulated insert failure.');

    expect(connect).toHaveBeenCalledTimes(1);

    expect(queryTexts).toEqual([
      'BEGIN',
      'LOCK TABLE panel_users IN EXCLUSIVE MODE',
      'SELECT COUNT(*)::text AS count FROM panel_users',
      expect.stringContaining('INSERT INTO panel_setup_claims'),
      'ROLLBACK',
    ]);

    expect(release).toHaveBeenCalledTimes(1);

    await pool.end();

    return;
  });

  return;
});
