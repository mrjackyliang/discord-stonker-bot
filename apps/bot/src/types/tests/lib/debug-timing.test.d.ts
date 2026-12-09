import type { Mock, MockInstance } from 'vitest';

import type { Tests_Support_ChatPlatform_Client } from '../support/chat-platform.d.ts';

export type Tests_Lib_DebugTiming_Write = MockInstance<typeof process.stdout.write>;
export type Tests_Lib_DebugTiming_ReadEntries_Write = Tests_Lib_DebugTiming_Write;
export type Tests_Lib_DebugTiming_ReadEntries_Returns = string[];
export type Tests_Lib_DebugTiming_QueryResult = {
  rows: Record<string, unknown>[];
};
export type Tests_Lib_DebugTiming_QueryFunction = (text: string, values?: unknown[]) => Promise<Tests_Lib_DebugTiming_QueryResult>;
export type Tests_Lib_DebugTiming_Query = Mock<Tests_Lib_DebugTiming_QueryFunction>;
export type Tests_Lib_DebugTiming_Release = Mock<() => void>;
export type Tests_Lib_DebugTiming_FakeClient = {
  query: Tests_Lib_DebugTiming_Query;
  release: Tests_Lib_DebugTiming_Release;
};
export type Tests_Lib_DebugTiming_FakePool = {
  connect: () => Promise<Tests_Lib_DebugTiming_FakeClient>;
  query: Tests_Lib_DebugTiming_Query;
};
export type Tests_Lib_DebugTiming_Client = Tests_Support_ChatPlatform_Client;
export type Tests_Lib_DebugTiming_Output = string;
