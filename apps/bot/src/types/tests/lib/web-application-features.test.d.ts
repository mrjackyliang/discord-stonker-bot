import type { Pool } from 'pg';

import type { Shared_JsonObject } from '../../shared.d.ts';
import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_WebApplicationFeatures_Database = Tests_Support_Database_TestDatabase;
export type Tests_Lib_WebApplicationFeatures_Configuration = Shared_JsonObject;
export type Tests_Lib_WebApplicationFeatures_Pool = Pool;
export type Tests_Lib_WebApplicationFeatures_Settings = Shared_JsonObject;
