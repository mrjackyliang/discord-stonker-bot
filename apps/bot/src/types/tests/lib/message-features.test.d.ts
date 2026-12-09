import type { Mock } from 'vitest';

import type { Lib_MessageFeatures_PrepareMessageFeatures_Returns } from '../../lib/message-features.d.ts';
import type { Shared_JsonObject } from '../../shared.d.ts';
import type { Tests_Support_ChatPlatform_Client } from '../support/chat-platform.d.ts';

export type Tests_Lib_MessageFeatures_TruncatedContent = string;
export type Tests_Lib_MessageFeatures_Mocks = {
  writeLog: Mock;
};
export type Tests_Lib_MessageFeatures_LoggerModule = typeof import('../../../lib/logger.js');
export type Tests_Lib_MessageFeatures_Client = Tests_Support_ChatPlatform_Client;
export type Tests_Lib_MessageFeatures_Prepared = Lib_MessageFeatures_PrepareMessageFeatures_Returns;
export type Tests_Lib_MessageFeatures_Channel = {
  isSendable: () => boolean;
  send: Mock;
};
export type Tests_Lib_MessageFeatures_Message = Record<string, unknown> & {
  author: {
    bot: boolean;
    id: string;
    send: Mock;
    tag: string;
  };
  channel: Tests_Lib_MessageFeatures_Channel;
  delete: Mock;
  reply: Mock;
};
export type Tests_Lib_MessageFeatures_Messages = Tests_Lib_MessageFeatures_Message[];
export type Tests_Lib_MessageFeatures_CreateChannel_Sendable = boolean;
export type Tests_Lib_MessageFeatures_CreateChannel_Returns = Tests_Lib_MessageFeatures_Channel;
export type Tests_Lib_MessageFeatures_CreateMessage_AlertChannel = Tests_Lib_MessageFeatures_Channel | null;
export type Tests_Lib_MessageFeatures_CreateMessage_Overrides = Record<string, unknown>;
export type Tests_Lib_MessageFeatures_CreateMessage_Returns = Tests_Lib_MessageFeatures_Message;
export type Tests_Lib_MessageFeatures_Register_Settings = Shared_JsonObject;
export type Tests_Lib_MessageFeatures_Register_Returns = Tests_Lib_MessageFeatures_Client;
export type Tests_Lib_MessageFeatures_Register_Client = Tests_Lib_MessageFeatures_Client;
export type Tests_Lib_MessageFeatures_Settle_Returns = Promise<void>;
export type Tests_Lib_MessageFeatures_Embed = Record<string, unknown>;
