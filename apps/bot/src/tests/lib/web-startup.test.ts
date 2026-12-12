import { randomBytes } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  describe,
  expect,
  it,
} from 'vitest';

import { runWebService } from '../../lib/web-startup.js';
import { Runner as Server } from '../../server.js';
import { createTestDatabase } from '../support/database.js';

import type {
  Tests_Lib_WebStartup_BoundPort,
  Tests_Lib_WebStartup_Client,
  Tests_Lib_WebStartup_Deferred,
  Tests_Lib_WebStartup_DeferredPromise,
  Tests_Lib_WebStartup_DeferredResolve,
  Tests_Lib_WebStartup_HealthResponse,
  Tests_Lib_WebStartup_HttpServer,
  Tests_Lib_WebStartup_ListeningPort,
  Tests_Lib_WebStartup_OriginalClientQuery,
  Tests_Lib_WebStartup_OriginalConnect,
  Tests_Lib_WebStartup_Pool,
  Tests_Lib_WebStartup_QueryText,
  Tests_Lib_WebStartup_QueryValues,
  Tests_Lib_WebStartup_ResolvePort,
  Tests_Lib_WebStartup_RunPromise,
  Tests_Lib_WebStartup_Server,
  Tests_Lib_WebStartup_TestDatabase,
  Tests_Lib_WebStartup_WebRoot,
} from '../../types/tests/lib/web-startup.test.d.ts';

/**
 * Web Startup - Create Deferred.
 *
 * Creates a manually controlled promise so tests can pause slow database
 * startup writes while probing HTTP endpoints.
 *
 * @returns {Tests_Lib_WebStartup_Deferred}
 *
 * @since 4.2.6
 */
function createDeferred(): Tests_Lib_WebStartup_Deferred {
  let resolvePromise: Tests_Lib_WebStartup_DeferredResolve = () => {
    return;
  };
  const promise: Tests_Lib_WebStartup_DeferredPromise = new Promise<void>((resolve) => {
    resolvePromise = resolve;

    return;
  });

  return {
    promise,
    resolve: resolvePromise,
  };
}

/**
 * Web Startup - Web Service Startup.
 *
 * Verifies /health answers while slow PostgreSQL startup writes are still in
 * flight, and that startup failures close the listening socket cleanly.
 *
 * @since 4.2.6
 */
describe('web service startup', () => {
  it('answers GET /health before slow PostgreSQL startup writes finish', async () => {
    const testDatabase: Tests_Lib_WebStartup_TestDatabase = await createTestDatabase();
    const webRoot: Tests_Lib_WebStartup_WebRoot = await mkdtemp(join(tmpdir(), 'dsb-web-startup-'));
    const setupGate: Tests_Lib_WebStartup_Deferred = createDeferred();
    const shutdownGate: Tests_Lib_WebStartup_Deferred = createDeferred();

    try {
      await mkdir(join(webRoot, 'assets'));

      await writeFile(join(webRoot, 'index.html'), '<!doctype html><title>Stonker Bot for Discord</title>');

      const pool: Tests_Lib_WebStartup_Pool = testDatabase['pool'];
      const originalConnect: Tests_Lib_WebStartup_OriginalConnect = pool.connect.bind(pool);

      Object.assign(pool, {
        connect: async () => {
          const client: Tests_Lib_WebStartup_Client = await originalConnect();
          const originalClientQuery: Tests_Lib_WebStartup_OriginalClientQuery = client.query.bind(client);

          return Object.assign(client, {
            query: async (text: Tests_Lib_WebStartup_QueryText, values?: Tests_Lib_WebStartup_QueryValues) => {
              if (text.includes('panel_users') === true) {
                await setupGate['promise'];
              }

              return originalClientQuery(text, values);
            },
          });
        },
      });

      const server: Tests_Lib_WebStartup_Server = new Server({
        configuration: {
          bot: {
            controlPollIntervalMilliseconds: 1000,
            credentialKeyFile: '',
          },
          database: {
            connectionString: '',
            maxConnections: 1,
          },
          web: {
            host: '127.0.0.1',
            port: 0,
          },
          worker: {
            attemptLimit: 5,
            pollIntervalMilliseconds: 1000,
          },
        },
        credentialKey: randomBytes(32),
        pool,
        starterSettings: {},
        webRoot,
      });
      const httpServer: Tests_Lib_WebStartup_HttpServer = createServer(server.getApplication());
      let resolveListeningPort: Tests_Lib_WebStartup_ResolvePort = () => {
        return;
      };
      const listeningPort: Tests_Lib_WebStartup_ListeningPort = new Promise<number>((resolve) => {
        resolveListeningPort = resolve;

        return;
      });
      const runPromise: Tests_Lib_WebStartup_RunPromise = runWebService({
        host: '127.0.0.1',
        httpServer,
        onListening: (boundAddress) => {
          if (boundAddress !== null && typeof boundAddress === 'object') {
            resolveListeningPort(boundAddress['port']);
          }

          return;
        },
        pool,
        port: 0,
        waitForShutdown: async () => {
          await shutdownGate['promise'];

          return;
        },
      });
      const boundPort: Tests_Lib_WebStartup_BoundPort = await Promise.race([
        listeningPort,
        new Promise<number>((_resolve, reject) => {
          setTimeout(() => {
            reject(new Error('HTTP server did not bind while PostgreSQL startup writes were pending.'));

            return;
          }, 500);

          return;
        }),
      ]);
      const healthResponse: Tests_Lib_WebStartup_HealthResponse = await fetch(`http://127.0.0.1:${boundPort}/health`);

      expect(healthResponse.status).toBe(200);

      expect(await healthResponse.text()).toBe('ok');

      setupGate.resolve();

      shutdownGate.resolve();

      await runPromise;

      expect(httpServer.listening).toBe(false);
    } finally {
      setupGate.resolve();

      shutdownGate.resolve();

      await rm(webRoot, {
        force: true,
        recursive: true,
      });
    }

    return;
  });

  it('closes the HTTP server if PostgreSQL startup fails after binding', async () => {
    const testDatabase: Tests_Lib_WebStartup_TestDatabase = await createTestDatabase();
    const webRoot: Tests_Lib_WebStartup_WebRoot = await mkdtemp(join(tmpdir(), 'dsb-web-startup-fail-'));

    try {
      await mkdir(join(webRoot, 'assets'));

      await writeFile(join(webRoot, 'index.html'), '<!doctype html><title>Stonker Bot for Discord</title>');

      const pool: Tests_Lib_WebStartup_Pool = testDatabase['pool'];
      const originalConnect: Tests_Lib_WebStartup_OriginalConnect = pool.connect.bind(pool);

      Object.assign(pool, {
        connect: async () => {
          const client: Tests_Lib_WebStartup_Client = await originalConnect();
          const originalClientQuery: Tests_Lib_WebStartup_OriginalClientQuery = client.query.bind(client);

          return Object.assign(client, {
            query: async (text: Tests_Lib_WebStartup_QueryText, values?: Tests_Lib_WebStartup_QueryValues) => {
              if (text.includes('panel_users') === true) {
                throw new Error('Simulated slow startup failure.');
              }

              return originalClientQuery(text, values);
            },
          });
        },
      });

      const server: Tests_Lib_WebStartup_Server = new Server({
        configuration: {
          bot: {
            controlPollIntervalMilliseconds: 1000,
            credentialKeyFile: '',
          },
          database: {
            connectionString: '',
            maxConnections: 1,
          },
          web: {
            host: '127.0.0.1',
            port: 0,
          },
          worker: {
            attemptLimit: 5,
            pollIntervalMilliseconds: 1000,
          },
        },
        credentialKey: randomBytes(32),
        pool,
        starterSettings: {},
        webRoot,
      });
      const httpServer: Tests_Lib_WebStartup_HttpServer = createServer(server.getApplication());

      await expect(runWebService({
        host: '127.0.0.1',
        httpServer,
        pool,
        port: 0,
        waitForShutdown: async () => {
          return;
        },
      })).rejects.toThrow('Simulated slow startup failure.');

      expect(httpServer.listening).toBe(false);
    } finally {
      await rm(webRoot, {
        force: true,
        recursive: true,
      });
    }

    return;
  });

  return;
});
