import { recordHeartbeat } from './database.js';
import { followDebugLogging } from './debug-logging.js';
import {
  configureLogPersistence,
  getErrorMessage,
  writeLog,
} from './logger.js';
import { preparePanelSetupClaim } from './panel-setup.js';

import type {
  Lib_WebStartup_CloseServer_Returns,
  Lib_WebStartup_CloseServer_Server,
  Lib_WebStartup_Listen_Host,
  Lib_WebStartup_Listen_Port,
  Lib_WebStartup_Listen_Returns,
  Lib_WebStartup_Listen_Server,
  Lib_WebStartup_RunWebService_BoundAddress,
  Lib_WebStartup_RunWebService_HeartbeatTimer,
  Lib_WebStartup_RunWebService_Options,
  Lib_WebStartup_RunWebService_Returns,
  Lib_WebStartup_RunWebService_SetupClaim,
  Lib_WebStartup_RunWebService_StopDebugLogging,
} from '../types/lib/web-startup.d.ts';

/**
 * Web Startup - Close Server.
 *
 * Stops accepting connections and waits for open requests to finish.
 * A close error is treated as already closed.
 *
 * @param {Lib_WebStartup_CloseServer_Server} server - Server.
 *
 * @returns {Lib_WebStartup_CloseServer_Returns}
 *
 * @since 4.2.6
 */
export async function closeServer(server: Lib_WebStartup_CloseServer_Server): Lib_WebStartup_CloseServer_Returns {
  if (server.listening === false) {
    return;
  }

  await new Promise<void>((resolvePromise) => {
    server.close(() => {
      resolvePromise();

      return;
    });

    server.closeAllConnections();

    return;
  });

  return;
}

/**
 * Web Startup - Listen.
 *
 * Converts the server's event-based startup into an awaitable operation.
 * Startup failures therefore propagate through the normal service error path.
 *
 * @param {Lib_WebStartup_Listen_Server} server - Server.
 * @param {Lib_WebStartup_Listen_Host}   host   - Host.
 * @param {Lib_WebStartup_Listen_Port}   port   - Port.
 *
 * @returns {Lib_WebStartup_Listen_Returns}
 *
 * @since 4.2.6
 */
export async function listen(
  server: Lib_WebStartup_Listen_Server,
  host: Lib_WebStartup_Listen_Host,
  port: Lib_WebStartup_Listen_Port,
): Lib_WebStartup_Listen_Returns {
  await new Promise<void>((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise);

    server.listen(port, host, () => {
      server.off('error', rejectPromise);

      resolvePromise();

      return;
    });

    return;
  });

  return;
}

/**
 * Web Startup - Run Web Service.
 *
 * Coordinates HTTP binding, database startup tasks, heartbeats, and orderly
 * shutdown for the control panel process.
 *
 * @param {Lib_WebStartup_RunWebService_Options} options - Options.
 *
 * @returns {Lib_WebStartup_RunWebService_Returns}
 *
 * @since 4.2.6
 */
export async function runWebService(options: Lib_WebStartup_RunWebService_Options): Lib_WebStartup_RunWebService_Returns {
  let heartbeatTimer: Lib_WebStartup_RunWebService_HeartbeatTimer = undefined;
  let stopDebugLogging: Lib_WebStartup_RunWebService_StopDebugLogging = undefined;

  try {
    await listen(options['httpServer'], options['host'], options['port']);

    const boundAddress: Lib_WebStartup_RunWebService_BoundAddress = options['httpServer'].address();

    if (options['onListening'] !== undefined) {
      options.onListening(boundAddress);
    }

    const setupClaim: Lib_WebStartup_RunWebService_SetupClaim = await preparePanelSetupClaim(options['pool']);

    if (setupClaim !== undefined) {
      writeLog('warn', 'web', 'setup_code_issued', {
        expiresAt: setupClaim['expiresAt'],
        message: 'No account exists yet. Open the control panel to create the owner account with the setup code.',
        setupCode: setupClaim['code'],
      });
    }

    configureLogPersistence(options['pool']);

    stopDebugLogging = followDebugLogging(options['pool'], 'web');

    await recordHeartbeat(options['pool'], 'web', 'ready', {
      port: options['port'],
    });

    heartbeatTimer = setInterval(() => {
      void recordHeartbeat(options['pool'], 'web', 'ready', {
        port: options['port'],
      }).catch((error) => {
        writeLog('warn', 'web', 'heartbeat_failed', {
          error: getErrorMessage(error),
        });

        return;
      });

      return;
    }, 15_000);

    writeLog('info', 'web', 'web_ready', {
      host: (boundAddress !== null && typeof boundAddress === 'object') ? boundAddress['address'] : options['host'],
      port: options['port'],
    });

    await options.waitForShutdown();
  } finally {
    if (heartbeatTimer !== undefined) {
      clearInterval(heartbeatTimer);
    }

    if (stopDebugLogging !== undefined) {
      stopDebugLogging();
    }

    await closeServer(options['httpServer']);

    await options['pool'].end();
  }

  return;
}
