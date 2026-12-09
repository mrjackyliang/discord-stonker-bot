import type { Pool } from 'pg';
import type { Mock } from 'vitest';

import type { Lib_NotificationTargets_CreateNotificationTarget_Returns } from '../../lib/notification-targets.d.ts';
import type { Lib_Notifications_Notification } from '../../lib/notifications.d.ts';
import type {
  Lib_Notifier_JobPayload,
  Lib_Notifier_Send,
} from '../../lib/notifier.d.ts';
import type { Tests_Support_ChatPlatform_Client } from '../support/chat-platform.d.ts';
import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_Notifier_Client = Tests_Support_ChatPlatform_Client;
export type Tests_Lib_Notifier_Created = Awaited<Lib_NotificationTargets_CreateNotificationTarget_Returns>;
export type Tests_Lib_Notifier_GetTestDatabase_Returns = Tests_Support_Database_TestDatabase;
export type Tests_Lib_Notifier_Key = Buffer;
export type Tests_Lib_Notifier_ListJobs_Pool = Pool;
export type Tests_Lib_Notifier_ListJobs_Returns = Promise<Lib_Notifier_JobPayload[]>;
export type Tests_Lib_Notifier_Notification = Lib_Notifications_Notification;
export type Tests_Lib_Notifier_Pool = Pool;
export type Tests_Lib_Notifier_Send = Mock<Lib_Notifier_Send>;
export type Tests_Lib_Notifier_TestDatabase = Tests_Support_Database_TestDatabase | undefined;
export type Tests_Lib_Notifier_Jobs = Lib_Notifier_JobPayload[];
export type Tests_Lib_Notifier_Wait_Milliseconds = number;
export type Tests_Lib_Notifier_Wait_Returns = Promise<void>;
