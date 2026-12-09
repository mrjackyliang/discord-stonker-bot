import type { Readable } from 'node:stream';

import type { Pool } from 'pg';
import type { Mock } from 'vitest';

import type {
  Shared_Job,
  Shared_JsonObject,
} from '../../shared.d.ts';

export type Tests_Lib_RssWorker_CreateJob_Overrides = Shared_JsonObject;
export type Tests_Lib_RssWorker_CreateJob_Returns = Shared_Job;
export type Tests_Lib_RssWorker_FakeResponse_Body = string | undefined;
export type Tests_Lib_RssWorker_FakeResponse_Headers = Record<string, string | string[] | undefined>;
export type Tests_Lib_RssWorker_FakeResponse_Returns_StatusCode = number;
export type Tests_Lib_RssWorker_FakeResponse_Returns = Readable & {
  headers: Tests_Lib_RssWorker_FakeResponse_Headers;
  statusCode: Tests_Lib_RssWorker_FakeResponse_Returns_StatusCode;
};
export type Tests_Lib_RssWorker_FakeResponse_StatusCode = number;
export type Tests_Lib_RssWorker_FeedXml = string;
export type Tests_Lib_RssWorker_IdentifierOf_Returns = string;
export type Tests_Lib_RssWorker_IdentifierOf_Value = string;
export type Tests_Lib_RssWorker_LoggerModule = typeof import('../../../lib/logger.js');
export type Tests_Lib_RssWorker_Mocks = {
  enqueueRssItems: Mock;
  getRssFeedCursor: Mock;
  lookup: Mock;
  request: Mock;
  writeLog: Mock;
};
export type Tests_Lib_RssWorker_Pool = Pool;
export type Tests_Lib_RssWorker_RequestOptions = Record<string, unknown>;
export type Tests_Lib_RssWorker_RespondWith_EventName = string;
export type Tests_Lib_RssWorker_RespondWith_Listener = (error: Error) => void;
export type Tests_Lib_RssWorker_RespondWith_Next = Tests_Lib_RssWorker_FakeResponse_Returns | Error | undefined;
export type Tests_Lib_RssWorker_RespondWith_Responses = (Tests_Lib_RssWorker_FakeResponse_Returns | Error)[];
export type Tests_Lib_RssWorker_RespondWith_Returns = void;
