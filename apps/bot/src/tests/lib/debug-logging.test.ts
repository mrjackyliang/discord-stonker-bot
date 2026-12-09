import {
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  changeDebugLogging,
  followDebugLogging,
  readDebugLogging,
} from '../../lib/debug-logging.js';
import { isDebugLogging, setDebugLogging } from '../../lib/logger.js';
import { createTestDatabase } from '../support/database.js';

import type {
  Tests_Lib_DebugLogging_Lines,
  Tests_Lib_DebugLogging_Pool,
  Tests_Lib_DebugLogging_Stop,
  Tests_Lib_DebugLogging_TestDatabase,
  Tests_Lib_DebugLogging_Write,
} from '../../types/tests/lib/debug-logging.test.d.ts';

/**
 * Debug Logging - Debug Logging Switch.
 *
 * Covers the saved switch, the log line that marks each change, and how another
 * process follows a change within a few seconds.
 *
 * @since 4.0.0
 */
describe('debug logging switch', () => {
  it('starts off, saves each change, and marks each change in the log once', async () => {
    const database: Tests_Lib_DebugLogging_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_DebugLogging_Pool = database['pool'];
    const write: Tests_Lib_DebugLogging_Write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);

    try {
      expect(await readDebugLogging(pool)).toBe(false);

      await changeDebugLogging(pool, 'web', true, {
        userId: '1',
        username: 'owner',
      });

      expect(await readDebugLogging(pool)).toBe(true);

      expect(isDebugLogging()).toBe(true);

      await changeDebugLogging(pool, 'web', true, {
        userId: '1',
        username: 'owner',
      });

      await changeDebugLogging(pool, 'web', false, {
        userId: '1',
        username: 'owner',
      });

      expect(await readDebugLogging(pool)).toBe(false);

      expect(isDebugLogging()).toBe(false);

      const lines: Tests_Lib_DebugLogging_Lines = write.mock.calls.map((call) => String(call[0])).filter((line) => line.includes(': debug_logging_'));

      expect(lines).toHaveLength(2);

      expect(lines[0]).toContain('INFO web: debug_logging_on');

      expect(lines[0]).toContain('username=owner');

      expect(lines[1]).toContain('INFO web: debug_logging_off');
    } finally {
      setDebugLogging(false);

      write.mockRestore();

      await pool.end();
    }

    return;
  });

  it('follows a change that another process saved', async () => {
    const database: Tests_Lib_DebugLogging_TestDatabase = await createTestDatabase();
    const pool: Tests_Lib_DebugLogging_Pool = database['pool'];
    const write: Tests_Lib_DebugLogging_Write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);

    vi.useFakeTimers({
      toFake: [
        'clearInterval',
        'setInterval',
      ],
    });

    await pool.query('UPDATE runtime_settings SET debug_logging = TRUE WHERE singleton = TRUE');

    const stop: Tests_Lib_DebugLogging_Stop = followDebugLogging(pool, 'worker');

    try {
      await vi.waitFor(() => {
        expect(isDebugLogging()).toBe(true);

        return;
      });

      await pool.query('UPDATE runtime_settings SET debug_logging = FALSE WHERE singleton = TRUE');

      vi.advanceTimersByTime(5_000);

      await vi.waitFor(() => {
        expect(isDebugLogging()).toBe(false);

        return;
      });

      const lines: Tests_Lib_DebugLogging_Lines = write.mock.calls.map((call) => String(call[0])).filter((line) => line.includes(': debug_logging_'));

      expect(lines).toHaveLength(2);

      expect(lines[0]).toContain('INFO worker: debug_logging_on');

      expect(lines[1]).toContain('INFO worker: debug_logging_off');
    } finally {
      stop();

      vi.useRealTimers();

      setDebugLogging(false);

      write.mockRestore();

      await pool.end();
    }

    return;
  });

  return;
});
