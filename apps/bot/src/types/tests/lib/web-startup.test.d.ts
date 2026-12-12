import type { Server as HttpServer } from 'node:http';

import type {
  Pool,
  PoolClient,
} from 'pg';

import type { Runner as Server } from '../../../server.js';
import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_WebStartup_BoundPort = number;
export type Tests_Lib_WebStartup_Client = PoolClient;
export type Tests_Lib_WebStartup_Deferred = {
  promise: Promise<void>;
  resolve: () => void;
};
export type Tests_Lib_WebStartup_DeferredPromise = Promise<void>;
export type Tests_Lib_WebStartup_DeferredResolve = () => void;
export type Tests_Lib_WebStartup_HealthResponse = Response;
export type Tests_Lib_WebStartup_HttpServer = HttpServer;
export type Tests_Lib_WebStartup_ListeningPort = Promise<number>;
export type Tests_Lib_WebStartup_OriginalClientQuery = PoolClient['query'];
export type Tests_Lib_WebStartup_OriginalConnect = Pool['connect'];
export type Tests_Lib_WebStartup_Pool = Pool;
export type Tests_Lib_WebStartup_QueryText = string;
export type Tests_Lib_WebStartup_QueryValues = unknown[] | undefined;
export type Tests_Lib_WebStartup_ResolvePort = (port: number) => void;
export type Tests_Lib_WebStartup_RunPromise = Promise<void>;
export type Tests_Lib_WebStartup_Server = Server;
export type Tests_Lib_WebStartup_TestDatabase = Tests_Support_Database_TestDatabase;
export type Tests_Lib_WebStartup_WebRoot = string;
