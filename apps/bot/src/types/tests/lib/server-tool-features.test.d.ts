import type { Mock } from 'vitest';

import type { Tests_Support_ChatPlatform_Client } from '../support/chat-platform.d.ts';

export type Tests_Lib_ServerToolFeatures_Client = Tests_Support_ChatPlatform_Client;
export type Tests_Lib_ServerToolFeatures_CreateGuild_Options_Emojis = (string | null)[];
export type Tests_Lib_ServerToolFeatures_CreateGuild_Options_Me = Tests_Lib_ServerToolFeatures_CreateMember_Returns | null;
export type Tests_Lib_ServerToolFeatures_CreateGuild_Options_Members = Tests_Lib_ServerToolFeatures_CreateMember_Returns[];
export type Tests_Lib_ServerToolFeatures_CreateGuild_Options = {
  emojis: Tests_Lib_ServerToolFeatures_CreateGuild_Options_Emojis;
  me: Tests_Lib_ServerToolFeatures_CreateGuild_Options_Me;
  members: Tests_Lib_ServerToolFeatures_CreateGuild_Options_Members;
};
export type Tests_Lib_ServerToolFeatures_CreateGuild_Returns_Emojis = {
  cache: Tests_Lib_ServerToolFeatures_Collection<Tests_Lib_ServerToolFeatures_Emoji>;
  fetch: Mock;
};
export type Tests_Lib_ServerToolFeatures_CreateGuild_Returns_Members = {
  ban: Mock;
  cache: Tests_Lib_ServerToolFeatures_Collection<Tests_Lib_ServerToolFeatures_CreateMember_Returns>;
  fetch: Mock;
  me: Tests_Lib_ServerToolFeatures_CreateGuild_Options_Me;
};
export type Tests_Lib_ServerToolFeatures_CreateGuild_Returns = {
  emojis: Tests_Lib_ServerToolFeatures_CreateGuild_Returns_Emojis;
  id: string;
  memberCount: number;
  members: Tests_Lib_ServerToolFeatures_CreateGuild_Returns_Members;
  ownerId: string;
};
export type Tests_Lib_ServerToolFeatures_Collection<Value> = {
  has: (identifier: string) => boolean;
  map: <Mapped>(mapper: (value: Value) => Mapped) => Mapped[];
  size: number;
  some: (predicate: (value: Value) => boolean) => boolean;
};
export type Tests_Lib_ServerToolFeatures_CreateCollection_Returns<Value> = Tests_Lib_ServerToolFeatures_Collection<Value>;
export type Tests_Lib_ServerToolFeatures_CreateCollection_Values<Value> = Value[];
export type Tests_Lib_ServerToolFeatures_CreateInteraction_Options_Values = Record<string, unknown>;
export type Tests_Lib_ServerToolFeatures_CreateInteraction_Options = {
  commandName: string;
  guild: Tests_Lib_ServerToolFeatures_CreateGuild_Returns;
  invoker: Tests_Lib_ServerToolFeatures_CreateMember_Returns;
  values: Tests_Lib_ServerToolFeatures_CreateInteraction_Options_Values;
};
export type Tests_Lib_ServerToolFeatures_CreateInteraction_Returns = Record<string, unknown> & {
  deferReply: Mock;
  editReply: Mock;
  reply: Mock;
};
export type Tests_Lib_ServerToolFeatures_CreateInteraction_Value = (name: string) => unknown;
export type Tests_Lib_ServerToolFeatures_CreateGuild_Identifier = string;
export type Tests_Lib_ServerToolFeatures_CreateGuild_Member = Tests_Lib_ServerToolFeatures_CreateMember_Returns | undefined;
export type Tests_Lib_ServerToolFeatures_Identified = {
  id: string;
};
export type Tests_Lib_ServerToolFeatures_RunCommand_TrustedRoles = {
  'allowed-roles': {
    'role-id': string;
  }[];
};
export type Tests_Lib_ServerToolFeatures_CreateMember_Options = {
  displayName?: string;
  identifier: string;
  permissions: string[];
  position: number;
  roleIdentifiers: string[];
  voiceChannelIdentifier?: string | null;
};
export type Tests_Lib_ServerToolFeatures_CreateMember_Returns_Permissions = {
  has: (permission: string) => boolean;
};
export type Tests_Lib_ServerToolFeatures_CreateMember_Returns_Roles = {
  add: Mock;
  cache: Tests_Lib_ServerToolFeatures_Collection<Tests_Lib_ServerToolFeatures_Role>;
  highest: {
    position: number;
  };
  remove: Mock;
};
export type Tests_Lib_ServerToolFeatures_CreateMember_Returns_Voice = {
  channelId: string | null;
  disconnect: Mock;
  setChannel: Mock;
};
export type Tests_Lib_ServerToolFeatures_CreateMember_Returns = {
  displayName: string;
  id: string;
  permissions: Tests_Lib_ServerToolFeatures_CreateMember_Returns_Permissions;
  roles: Tests_Lib_ServerToolFeatures_CreateMember_Returns_Roles;
  voice: Tests_Lib_ServerToolFeatures_CreateMember_Returns_Voice;
};
export type Tests_Lib_ServerToolFeatures_Emoji = {
  id: string;
  name: string | null;
};
export type Tests_Lib_ServerToolFeatures_Role = {
  id: string;
};
export type Tests_Lib_ServerToolFeatures_RunCommand_Interaction = Tests_Lib_ServerToolFeatures_CreateInteraction_Returns;
export type Tests_Lib_ServerToolFeatures_RunCommand_Returns = Promise<unknown>;
export type Tests_Lib_ServerToolFeatures_RunCommand_Client = Tests_Lib_ServerToolFeatures_Client;
export type Tests_Lib_ServerToolFeatures_Guild = Tests_Lib_ServerToolFeatures_CreateGuild_Returns;
export type Tests_Lib_ServerToolFeatures_Invoker = Tests_Lib_ServerToolFeatures_CreateMember_Returns;
export type Tests_Lib_ServerToolFeatures_Target = Tests_Lib_ServerToolFeatures_CreateMember_Returns;
export type Tests_Lib_ServerToolFeatures_Bot = Tests_Lib_ServerToolFeatures_CreateMember_Returns;
export type Tests_Lib_ServerToolFeatures_CreateInvoker_Permissions = string[];
export type Tests_Lib_ServerToolFeatures_CreateInvoker_Returns = Tests_Lib_ServerToolFeatures_CreateMember_Returns;
export type Tests_Lib_ServerToolFeatures_Permissions = string[];
export type Tests_Lib_ServerToolFeatures_Values = Record<string, unknown>;
export type Tests_Lib_ServerToolFeatures_AdmissionCase = {
  commandName: string;
  invoker: Tests_Lib_ServerToolFeatures_CreateMember_Returns;
};
export type Tests_Lib_ServerToolFeatures_AdmissionCases = Tests_Lib_ServerToolFeatures_AdmissionCase[];
export type Tests_Lib_ServerToolFeatures_CommandCase = {
  expected: string;
  guild?: Tests_Lib_ServerToolFeatures_CreateGuild_Returns;
  values: Tests_Lib_ServerToolFeatures_Values;
};
export type Tests_Lib_ServerToolFeatures_CommandCases = Tests_Lib_ServerToolFeatures_CommandCase[];
export type Tests_Lib_ServerToolFeatures_Reply = unknown;
