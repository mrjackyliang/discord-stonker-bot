import type { Pool } from 'pg';

import type { Lib_NotificationTargets_CreateNotificationTarget_Returns } from '../../lib/notification-targets.d.ts';
import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_NotificationTargets_Created = Awaited<Lib_NotificationTargets_CreateNotificationTarget_Returns>;
export type Tests_Lib_NotificationTargets_GetTestDatabase_Returns = Tests_Support_Database_TestDatabase;
export type Tests_Lib_NotificationTargets_Ids = string[];
export type Tests_Lib_NotificationTargets_Key = Buffer;
export type Tests_Lib_NotificationTargets_Pool = Pool;
export type Tests_Lib_NotificationTargets_Rows = Record<string, unknown>[];
export type Tests_Lib_NotificationTargets_TestDatabase = Tests_Support_Database_TestDatabase | undefined;
