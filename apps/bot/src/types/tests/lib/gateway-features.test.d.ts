import type { Mock } from 'vitest';

import type { Lib_GatewayFeatures_PrepareGatewayFeatures_Returns } from '../../lib/gateway-features.d.ts';
import type { Shared_JsonObject } from '../../shared.d.ts';
import type { Tests_Support_ChatPlatform_Client } from '../support/chat-platform.d.ts';

export type Tests_Lib_GatewayFeatures_Mocks = {
  writeLog: Mock;
};
export type Tests_Lib_GatewayFeatures_LoggerModule = typeof import('../../../lib/logger.js');
export type Tests_Lib_GatewayFeatures_Client = Tests_Support_ChatPlatform_Client;
export type Tests_Lib_GatewayFeatures_Event = Record<string, unknown>;
export type Tests_Lib_GatewayFeatures_Settings = Shared_JsonObject;
export type Tests_Lib_GatewayFeatures_Prepared = Lib_GatewayFeatures_PrepareGatewayFeatures_Returns;
export type Tests_Lib_GatewayFeatures_Channel = Record<string, unknown> & {
  send: Mock;
  setArchived: Mock;
};
export type Tests_Lib_GatewayFeatures_Channels = Record<string, Tests_Lib_GatewayFeatures_Channel>;
export type Tests_Lib_GatewayFeatures_Guild = {
  channels: {
    fetch: Mock;
  };
  id: string;
};
export type Tests_Lib_GatewayFeatures_CreateChannel_Overrides = Record<string, unknown>;
export type Tests_Lib_GatewayFeatures_CreateChannel_Returns = Tests_Lib_GatewayFeatures_Channel;
export type Tests_Lib_GatewayFeatures_CreateGuild_Identifier = string;
export type Tests_Lib_GatewayFeatures_CreateGuild_Channels = Tests_Lib_GatewayFeatures_Channels;
export type Tests_Lib_GatewayFeatures_CreateGuild_Returns = Tests_Lib_GatewayFeatures_Guild;
export type Tests_Lib_GatewayFeatures_CreateGuild_ChannelIdentifier = string;
export type Tests_Lib_GatewayFeatures_Register_Settings = Shared_JsonObject;
export type Tests_Lib_GatewayFeatures_Register_Guild = Tests_Lib_GatewayFeatures_Guild | Error;
export type Tests_Lib_GatewayFeatures_Register_Returns = Tests_Lib_GatewayFeatures_Client;
export type Tests_Lib_GatewayFeatures_Register_Client = Tests_Lib_GatewayFeatures_Client;
export type Tests_Lib_GatewayFeatures_SentContents_Channel = Tests_Lib_GatewayFeatures_Channel;
export type Tests_Lib_GatewayFeatures_SentContents_Returns = unknown[];
export type Tests_Lib_GatewayFeatures_Settle_Returns = Promise<void>;
export type Tests_Lib_GatewayFeatures_CreateEvent_Overrides = Record<string, unknown>;
export type Tests_Lib_GatewayFeatures_CreateEvent_Returns = Tests_Lib_GatewayFeatures_Event;
export type Tests_Lib_GatewayFeatures_CreateMember_Guild = Tests_Lib_GatewayFeatures_Guild;
export type Tests_Lib_GatewayFeatures_CreateMember_RoleIdentifiers = string[];
export type Tests_Lib_GatewayFeatures_CreateMember_Bot = boolean;
export type Tests_Lib_GatewayFeatures_CreateMember_Returns = Tests_Lib_GatewayFeatures_Event;
