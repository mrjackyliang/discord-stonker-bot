import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readCredentialKey } from './lib/credential-vault.js';
import { createDatabasePool } from './lib/database.js';
import { timedPool } from './lib/debug-timing.js';
import { importLegacyConfiguration } from './lib/legacy-import.js';
import {
  getErrorMessage,
  writeLog,
} from './lib/logger.js';
import {
  readRuntimeConfiguration,
  waitForShutdown,
} from './lib/runtime.js';
import { runWebService } from './lib/web-startup.js';
import { Runner as Server } from './server.js';

import type {
  Web_Main_Configuration,
  Web_Main_CredentialKey,
  Web_Main_HttpServer,
  Web_Main_Pool,
  Web_Main_Returns,
  Web_Main_Server,
  Web_Main_StarterConfiguration,
  Web_Main_StarterConfigurationPath,
  Web_Main_StarterSettings,
  Web_Main_WebRoot,
  Web_Run_Returns,
} from './types/web.d.ts';

/**
 * Web - Main.
 *
 * Starts the control panel, its API, and the public pages on top of the database.
 * While no account exists, the one-time setup code goes to the container log only.
 *
 * @returns {Web_Main_Returns}
 *
 * @since 4.0.0
 */
async function main(): Web_Main_Returns {
  const configuration: Web_Main_Configuration = readRuntimeConfiguration();
  const pool: Web_Main_Pool = timedPool(createDatabasePool(configuration['database'], 'web'), 'web');
  const credentialKey: Web_Main_CredentialKey = await readCredentialKey(configuration['bot']['credentialKeyFile']);
  const starterConfigurationPath: Web_Main_StarterConfigurationPath = process.env['STARTER_CONFIGURATION'] ?? resolve(process.cwd(), 'examples/legacy-config.e2e.json');
  const starterConfiguration: Web_Main_StarterConfiguration = await readFile(starterConfigurationPath, 'utf8');
  const starterSettings: Web_Main_StarterSettings = importLegacyConfiguration(starterConfiguration, false)['settings'];
  const webRoot: Web_Main_WebRoot = fileURLToPath(new URL('./console/', import.meta.url));
  const server: Web_Main_Server = new Server({
    configuration,
    credentialKey,
    pool,
    starterSettings,
    webRoot,
  });
  const httpServer: Web_Main_HttpServer = createServer(server.getApplication());

  await runWebService({
    host: configuration['web']['host'],
    httpServer,
    pool,
    port: configuration['web']['port'],
    waitForShutdown,
  });

  return;
}

/**
 * Web - Run.
 *
 * Runs the web process and records a startup or shutdown failure as a structured log.
 * A failure sets the exit code so s6 can halt the appliance.
 *
 * @returns {Web_Run_Returns}
 *
 * @since 4.0.0
 */
async function run(): Web_Run_Returns {
  try {
    await main();
  } catch (error) {
    writeLog('error', 'web', 'web_failed', {
      error: getErrorMessage(error),
    });

    process.exitCode = 1;
  }

  return;
}

await run();
