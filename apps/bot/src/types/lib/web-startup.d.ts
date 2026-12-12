import type { Server as HttpServer } from 'node:http';

import type { Pool } from 'pg';

export type Lib_WebStartup_CloseServer_Returns = Promise<void>;
export type Lib_WebStartup_CloseServer_Server = HttpServer;

export type Lib_WebStartup_Listen_Host = string | undefined;
export type Lib_WebStartup_Listen_Port = number;
export type Lib_WebStartup_Listen_Returns = Promise<void>;
export type Lib_WebStartup_Listen_Server = HttpServer;

export type Lib_WebStartup_RunWebService_BoundAddress = ReturnType<HttpServer['address']>;
export type Lib_WebStartup_RunWebService_HeartbeatTimer = ReturnType<typeof setInterval> | undefined;
export type Lib_WebStartup_RunWebService_Host = string | undefined;
export type Lib_WebStartup_RunWebService_HttpServer = HttpServer;
export type Lib_WebStartup_RunWebService_OnListening = (boundAddress: Lib_WebStartup_RunWebService_BoundAddress) => void;
export type Lib_WebStartup_RunWebService_Options = {
  host: Lib_WebStartup_RunWebService_Host;
  httpServer: Lib_WebStartup_RunWebService_HttpServer;
  onListening?: Lib_WebStartup_RunWebService_OnListening;
  pool: Lib_WebStartup_RunWebService_Pool;
  port: Lib_WebStartup_RunWebService_Port;
  waitForShutdown: Lib_WebStartup_RunWebService_WaitForShutdown;
};
export type Lib_WebStartup_RunWebService_Pool = Pool;
export type Lib_WebStartup_RunWebService_Port = number;
export type Lib_WebStartup_RunWebService_Returns = Promise<void>;
export type Lib_WebStartup_RunWebService_SetupClaim = {
  code: string;
  expiresAt: string;
} | undefined;
export type Lib_WebStartup_RunWebService_StopDebugLogging = (() => void) | undefined;
export type Lib_WebStartup_RunWebService_WaitForShutdown = () => Promise<void>;
