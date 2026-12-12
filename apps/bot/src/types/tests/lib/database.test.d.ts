import type {
  Pool,
  PoolClient,
  QueryResult,
} from 'pg';

import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_Database_QueryRow_Revision = string;
export type Tests_Lib_Database_ConnectReturns = Promise<PoolClient>;
export type Tests_Lib_Database_QueryRow = {
  revision: Tests_Lib_Database_QueryRow_Revision;
};
export type Tests_Lib_Database_QueryResult = QueryResult<Tests_Lib_Database_QueryRow>;
export type Tests_Lib_Database_QueryReturns = Promise<Tests_Lib_Database_QueryResult>;
export type Tests_Lib_Database_QueryRows = Tests_Lib_Database_QueryRow[];
export type Tests_Lib_Database_QueryText = string;
export type Tests_Lib_Database_QueryTexts = string[];
export type Tests_Lib_Database_ClientQuery = PoolClient['query'];
export type Tests_Lib_Database_Job = Record<string, unknown> | undefined;
export type Tests_Lib_Database_OriginalConnect = Pool['connect'];
export type Tests_Lib_Database_OriginalQuery = Pool['query'];
export type Tests_Lib_Database_Pool = Pool;
export type Tests_Lib_Database_QueryValues = unknown[] | undefined;
export type Tests_Lib_Database_TestDatabase = Tests_Support_Database_TestDatabase;
export type Tests_Lib_Database_WriteQueries = string[];
