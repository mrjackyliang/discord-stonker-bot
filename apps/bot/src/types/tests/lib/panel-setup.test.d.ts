import type { PoolClient } from 'pg';

export type Tests_Lib_PanelSetup_ConnectReturns = Promise<PoolClient>;
export type Tests_Lib_PanelSetup_ExpiresAt = Date;
export type Tests_Lib_PanelSetup_QueryReturns = Promise<{
  command: string;
  fields: [];
  oid: number;
  rowCount: number;
  rows: Record<string, unknown>[];
}>;
export type Tests_Lib_PanelSetup_QueryRows = Record<string, unknown>[];
export type Tests_Lib_PanelSetup_QueryText = string;
export type Tests_Lib_PanelSetup_QueryTexts = string[];
export type Tests_Lib_PanelSetup_Result = {
  code: string;
  expiresAt: string;
} | undefined;
