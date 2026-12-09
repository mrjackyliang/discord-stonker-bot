import type { Shared_LogComponent, Shared_LogContext } from '../shared.d.ts';
import type {
  Lib_ChatPlatform_Contracts_Client,
  Lib_ChatPlatform_Contracts_Rest,
} from './chat-platform/index.d.ts';

export type Lib_DebugTiming_SlowQueryMilliseconds = number;
export type Lib_DebugTiming_SlowHandlerMilliseconds = number;

export type Lib_DebugTiming_DescribeStatement_Input = unknown;
export type Lib_DebugTiming_DescribeStatement_Returns = string;
export type Lib_DebugTiming_DescribeStatement_Text = string;
export type Lib_DebugTiming_DescribeStatement_ConfigText = unknown;

export type Lib_DebugTiming_TimeFeatureHandler_Module = string;
export type Lib_DebugTiming_TimeFeatureHandler_Event = string;
export type Lib_DebugTiming_TimeFeatureHandler_GuildIdentifier = string;
export type Lib_DebugTiming_TimeFeatureHandler_Run<Result> = () => Promise<Result>;
export type Lib_DebugTiming_TimeFeatureHandler_Returns<Result> = Promise<Result>;
export type Lib_DebugTiming_TimeFeatureHandler_StartedAt = number;
export type Lib_DebugTiming_TimeFeatureHandler_Elapsed = number;

export type Lib_DebugTiming_TimeQuery_Component = Shared_LogComponent;
export type Lib_DebugTiming_TimeQuery_Statement = string;
export type Lib_DebugTiming_TimeQuery_StartedAt = number;
export type Lib_DebugTiming_TimeQuery_Result = unknown;
export type Lib_DebugTiming_TimeQuery_Returns = unknown;
export type Lib_DebugTiming_TimeQuery_Pending = Promise<unknown>;
export type Lib_DebugTiming_TimeQuery_Elapsed = number;

export type Lib_DebugTiming_TimedPool_Target<Target extends object> = Target;
export type Lib_DebugTiming_TimedPool_Component = Shared_LogComponent;
export type Lib_DebugTiming_TimedPool_Returns<Target extends object> = Target;
export type Lib_DebugTiming_TimedPool_Value = unknown;
export type Lib_DebugTiming_TimedPool_Method = (...methodArguments: unknown[]) => unknown;
export type Lib_DebugTiming_TimedPool_Statement = string;
export type Lib_DebugTiming_TimedPool_StartedAt = number;
export type Lib_DebugTiming_TimedPool_Connected = unknown;
export type Lib_DebugTiming_TimedPool_PendingClient = Promise<object>;

export type Lib_DebugTiming_WatchDiscordDebug_Client = Lib_ChatPlatform_Contracts_Client;
export type Lib_DebugTiming_WatchDiscordDebug_Returns = void;
export type Lib_DebugTiming_WatchDiscordDebug_AttachedAt = number;
export type Lib_DebugTiming_WatchDiscordDebug_DownSince = Map<number, number>;
export type Lib_DebugTiming_WatchDiscordDebug_MarkDown = (shardId: number) => void;
export type Lib_DebugTiming_WatchDiscordDebug_Recovered = (shardId: number) => Shared_LogContext;
export type Lib_DebugTiming_WatchDiscordDebug_DroppedAt = number | undefined;
export type Lib_DebugTiming_WatchDiscordDebug_Context = Shared_LogContext;

export type Lib_DebugTiming_WatchRestRateLimits_Rest = Lib_ChatPlatform_Contracts_Rest;
export type Lib_DebugTiming_WatchRestRateLimits_Component = Shared_LogComponent;
export type Lib_DebugTiming_WatchRestRateLimits_Returns = void;
