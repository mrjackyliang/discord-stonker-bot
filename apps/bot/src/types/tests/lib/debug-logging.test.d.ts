import type { Pool } from 'pg';
import type { MockInstance } from 'vitest';

import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_DebugLogging_TestDatabase = Tests_Support_Database_TestDatabase;
export type Tests_Lib_DebugLogging_Pool = Pool;
export type Tests_Lib_DebugLogging_Write = MockInstance<typeof process.stdout.write>;
export type Tests_Lib_DebugLogging_Lines = string[];
export type Tests_Lib_DebugLogging_Stop = () => void;
