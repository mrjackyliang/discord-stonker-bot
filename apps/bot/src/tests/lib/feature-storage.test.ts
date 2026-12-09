import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  flattenFeatureConfiguration,
  inflateFeatureConfiguration,
} from '../../lib/feature-storage.js';

import type { Tests_Lib_FeatureStorage_Configuration } from '../../types/tests/lib/feature-storage.test.d.ts';

describe('feature storage', () => {
  it('round trips nested objects, arrays, and scalar values', () => {
    const configuration: Tests_Lib_FeatureStorage_Configuration = {
      enabled: true,
      emptyList: [],
      rules: [{
        channel: '1197999049811439729',
        count: 3,
        optional: null,
      }],
    };

    expect(inflateFeatureConfiguration(flattenFeatureConfiguration(configuration))).toEqual(configuration);

    return;
  });

  it('rejects values that cannot be represented as JSON', () => {
    expect(() => flattenFeatureConfiguration({ invalid: undefined })).toThrow(
      'Feature configuration contains a value that cannot be stored.',
    );

    return;
  });

  return;
});
