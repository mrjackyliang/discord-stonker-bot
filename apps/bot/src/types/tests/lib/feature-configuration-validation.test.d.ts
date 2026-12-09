import type { MockInstance } from 'vitest';

import type { Lib_FeatureConfigurationValidation_ValidateFeatureConfiguration_FeatureKey } from '../../lib/feature-configuration-validation.d.ts';
import type {
  Shared_ErrorIssues,
  Shared_JsonObject,
} from '../../shared.d.ts';

export type Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_ChannelId = string;
export type Tests_Lib_FeatureConfigurationValidation_CreateProxyConfiguration_Returns = Shared_JsonObject[];
export type Tests_Lib_FeatureConfigurationValidation_Issues = Shared_ErrorIssues;
export type Tests_Lib_FeatureConfigurationValidation_MessageAt_Configuration = unknown;
export type Tests_Lib_FeatureConfigurationValidation_MessageAt_FeatureKey = Lib_FeatureConfigurationValidation_ValidateFeatureConfiguration_FeatureKey;
export type Tests_Lib_FeatureConfigurationValidation_MessageAt_Field = string;
export type Tests_Lib_FeatureConfigurationValidation_MessageAt_Issue = Shared_ErrorIssues[number] | undefined;
export type Tests_Lib_FeatureConfigurationValidation_MessageAt_Returns = string | undefined;
export type Tests_Lib_FeatureConfigurationValidation_RoleSyncEvents = Shared_JsonObject[];
export type Tests_Lib_FeatureConfigurationValidation_OutputSpy = MockInstance<typeof process.stdout.write>;
export type Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Key = string;
export type Tests_Lib_FeatureConfigurationValidation_ResolveProxySecret_Returns = string | undefined;
