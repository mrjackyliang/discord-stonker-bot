import type { Mock } from 'vitest';

import type { Lib_AuditFeatures_PrepareAuditFeatures_Returns } from '../../lib/audit-features.d.ts';
import type { Shared_JsonObject } from '../../shared.d.ts';
import type { Tests_Support_ChatPlatform_Client } from '../support/chat-platform.d.ts';

export type Tests_Lib_AuditFeatures_Mocks = {
  writeLog: Mock;
};
export type Tests_Lib_AuditFeatures_LoggerModule = typeof import('../../../lib/logger.js');
export type Tests_Lib_AuditFeatures_Channel = {
  isSendable: () => boolean;
  send: Mock;
};
export type Tests_Lib_AuditFeatures_Guild = {
  channels: {
    fetch: Mock;
  };
  id: string;
  members: {
    fetch: Mock;
  };
};
export type Tests_Lib_AuditFeatures_Attachment = {
  name: string;
};
export type Tests_Lib_AuditFeatures_Attachments = {
  map: <Mapped>(mapper: (attachment: Tests_Lib_AuditFeatures_Attachment) => Mapped) => Mapped[];
  size: number;
};
export type Tests_Lib_AuditFeatures_Client = Tests_Support_ChatPlatform_Client;
export type Tests_Lib_AuditFeatures_Event = Record<string, unknown>;
export type Tests_Lib_AuditFeatures_Contents = unknown[];
export type Tests_Lib_AuditFeatures_Prepared = Lib_AuditFeatures_PrepareAuditFeatures_Returns;
export type Tests_Lib_AuditFeatures_CreateChannel_Sendable = boolean;
export type Tests_Lib_AuditFeatures_CreateChannel_Returns = Tests_Lib_AuditFeatures_Channel;
export type Tests_Lib_AuditFeatures_CreateGuild_Identifier = string;
export type Tests_Lib_AuditFeatures_CreateGuild_Channel = Tests_Lib_AuditFeatures_Channel | null;
export type Tests_Lib_AuditFeatures_CreateGuild_Returns = Tests_Lib_AuditFeatures_Guild;
export type Tests_Lib_AuditFeatures_CreateAttachments_Names = string[];
export type Tests_Lib_AuditFeatures_CreateAttachments_Returns = Tests_Lib_AuditFeatures_Attachments;
export type Tests_Lib_AuditFeatures_Register_Configuration = Shared_JsonObject;
export type Tests_Lib_AuditFeatures_Register_Returns = Tests_Lib_AuditFeatures_Client;
export type Tests_Lib_AuditFeatures_Register_Client = Tests_Lib_AuditFeatures_Client;
export type Tests_Lib_AuditFeatures_SentContents_Channel = Tests_Lib_AuditFeatures_Channel;
export type Tests_Lib_AuditFeatures_SentContents_Returns = unknown[];
export type Tests_Lib_AuditFeatures_Settle_Returns = Promise<void>;
