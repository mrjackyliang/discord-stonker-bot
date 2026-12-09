import type { Pool } from 'pg';

import type { Lib_NotificationTargets_CreateNotificationTarget_Returns } from '../../lib/notification-targets.d.ts';
import type {
  Shared_AccessUser,
  Shared_RemovedSecrets,
} from '../../shared.d.ts';
import type { Tests_Support_Database_TestDatabase } from '../support/database.d.ts';

export type Tests_Lib_CredentialKey_Count = Record<string, unknown>[];
export type Tests_Lib_CredentialKey_Directory = string;
export type Tests_Lib_CredentialKey_GetTestDatabase_Returns = Tests_Support_Database_TestDatabase;
export type Tests_Lib_CredentialKey_Key = Buffer;
export type Tests_Lib_CredentialKey_KeyContents = string;
export type Tests_Lib_CredentialKey_KeyPath = string;
export type Tests_Lib_CredentialKey_Mode = string;
export type Tests_Lib_CredentialKey_Notification = Awaited<Lib_NotificationTargets_CreateNotificationTarget_Returns>;
export type Tests_Lib_CredentialKey_OtherKey = Buffer;
export type Tests_Lib_CredentialKey_Owner = Shared_AccessUser;
export type Tests_Lib_CredentialKey_OwnerId = string;
export type Tests_Lib_CredentialKey_Pool = Pool;
export type Tests_Lib_CredentialKey_RemovedSecrets = string[];
export type Tests_Lib_CredentialKey_RemovedSecretNotices = Shared_RemovedSecrets;
export type Tests_Lib_CredentialKey_RemovedSecretKinds = string[];
export type Tests_Lib_CredentialKey_TestDatabase = Tests_Support_Database_TestDatabase | undefined;
