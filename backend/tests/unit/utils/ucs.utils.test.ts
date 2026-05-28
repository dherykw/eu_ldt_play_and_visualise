// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import {
  DEFAULT_BATCH_EXECUTION_ERROR,
  BatchResponse,
  getBatchResponse,
  getUCSResponse,
} from '../../../src/utils/ucs.utils';

const stringToArrayBuffer = (str: string) => {
  const buf = new ArrayBuffer(str.length);
  const bufView = new Uint8Array(buf);
  for (let i = 0; i < str.length; i += 1) {
    bufView[i] = str.charCodeAt(i);
  }
  return buf;
};

const batchResponse = {
  status: 'COMPLETED',
  errorSummary: null,
  batchParameters: [
    {
      parameterId: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b',
      nameSnapshot: 'Budget Valencia',
      type: 'numeric',
      unitOfMeasurementSnapshot: '€',
      generatedValues: ['5000000', '15000000'],
    },
    {
      parameterId: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619',
      nameSnapshot: 'Target Valencia',
      type: 'numeric',
      unitOfMeasurementSnapshot: 'm',
      generatedValues: ['0', '1'],
    },
  ],
  indexedResults: {
    'b180e763-fef4-4c4a-b09e-e88f81a7ac6b=5000000|f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619=0':
      {
        executionId: '7cc23004-9770-4d42-a88d-639a4b0442fb',
        batchOrdinal: 0,
        parameterValues: {
          'b180e763-fef4-4c4a-b09e-e88f81a7ac6b': '5000000',
          'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619': '0',
        },
      },
    'b180e763-fef4-4c4a-b09e-e88f81a7ac6b=5000000|f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619=1':
      {
        executionId: '51fa27ea-98ad-4433-a7ca-0deb638ade62',
        batchOrdinal: 1,
        parameterValues: {
          'b180e763-fef4-4c4a-b09e-e88f81a7ac6b': '5000000',
          'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619': '1',
        },
      },
    'b180e763-fef4-4c4a-b09e-e88f81a7ac6b=15000000|f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619=0':
      {
        executionId: '75e7aafd-071c-4ade-ade1-686df5f4063d',
        batchOrdinal: 2,
        parameterValues: {
          'b180e763-fef4-4c4a-b09e-e88f81a7ac6b': '15000000',
          'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619': '0',
        },
      },
    'b180e763-fef4-4c4a-b09e-e88f81a7ac6b=15000000|f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619=1':
      {
        executionId: '12e6df2e-a9e4-4c3d-9d0a-b67afb6855bd',
        batchOrdinal: 3,
        parameterValues: {
          'b180e763-fef4-4c4a-b09e-e88f81a7ac6b': '15000000',
          'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619': '1',
        },
      },
  },
};

const getItemResponse = (testData: any) => ({
  inferenceResponse: {
    id: 'req-20250925-223000',
    model_name: 'my-geo-model',
    outputs: [
      {
        name: 'test_output',
        datatype: 'BYTES',
        shape: [1],
        data: [JSON.stringify(testData)],
        parameters: {
          content_type: 'application/geo+json; charset=utf-8',
        },
      },
    ],
  },
});

describe('getUCSResponse', () => {
  const MOCK_URL = 'https://example.com/api';
  const MOCK_HEADERS = { 'content-type': 'application/json' };
  const DEFAULT_MOCK_GET_DATA = async () => ({ body: null, headers: {}, errors: [] });

  it('should process valid UCS response and extract BYTES data', async () => {
    const testData = { test: 'data' };
    const testBody = getItemResponse(testData);
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, DEFAULT_MOCK_GET_DATA);

    expect(result).toStrictEqual({
      body: stringToArrayBuffer(JSON.stringify(testData)),
      headers: MOCK_HEADERS,
      errors: [],
      batch: null,
    });
  });

  it('should return an error if UCS body is invalid JSON', async () => {
    const mockBody = stringToArrayBuffer('invalid json');

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, DEFAULT_MOCK_GET_DATA);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Failed to parse EU_LDT_USE_CASES_SCENARIOS body: SyntaxError: Unexpected token \'i\', "invalid json" is not valid JSON',
    ]);
    expect(result.headers).toEqual(MOCK_HEADERS);
    expect(result.batch).toEqual(null);
  });

  it('should return an error if UCS body is missing output', async () => {
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, DEFAULT_MOCK_GET_DATA);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.',
    ]);
    expect(result.headers).toEqual(MOCK_HEADERS);
    expect(result.batch).toEqual(null);
  });

  it('should return an error if UCS output data is empty', async () => {
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [
          {
            name: 'predictions',
            datatype: 'BYTES',
            data: [],
            parameters: {
              content_type: 'application/geo+json; charset=utf-8',
            },
          },
        ],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, DEFAULT_MOCK_GET_DATA);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.',
    ]);
    expect(result.headers).toEqual(MOCK_HEADERS);
    expect(result.batch).toEqual(null);
  });

  it('should return an error if UCS output datatype is not BYTES', async () => {
    const testData = { test: 'data' };
    const testBody = {
      inferenceResponse: {
        id: 'req-20250925-223000',
        model_name: 'my-geo-model',
        outputs: [
          {
            name: 'predictions',
            datatype: 'STRING',
            shape: [1],
            data: [JSON.stringify(testData)],
            parameters: {
              content_type: 'application/geo+json; charset=utf-8',
            },
          },
        ],
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(testBody));

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, DEFAULT_MOCK_GET_DATA);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual([
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.',
    ]);
    expect(result.headers).toEqual(MOCK_HEADERS);
    expect(result.batch).toEqual(null);
  });

  it('should handle failed batch response without making additional request', async () => {
    const failedBatchBody = {
      status: 'FAILED',
      errorSummary: 'Batch execution failed',
      batchParameters: [],
      indexedResults: {
        'test-key': {
          executionId: 'test-id',
          batchOrdinal: 0,
          parameterValues: {},
        },
      },
    };
    const mockBody = stringToArrayBuffer(JSON.stringify(failedBatchBody));

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, DEFAULT_MOCK_GET_DATA);

    expect(result.body).toEqual(mockBody);
    expect(result.errors).toEqual(['Batch execution failed']);
    expect(result.headers).toEqual(MOCK_HEADERS);
    expect(result.batch).toStrictEqual({
      batch: null,
      errors: ['Batch execution failed'],
    });
  });

  it('should handle valid batch response and make additional HTTP request', async () => {
    const executionData = { features: [], type: 'FeatureCollection' };
    const executionResponse = getItemResponse(executionData);
    const validBatchBody = { ...batchResponse };
    const mockBody = stringToArrayBuffer(JSON.stringify(validBatchBody));
    const mockGetDataFromAPI = async () => ({
      body: stringToArrayBuffer(JSON.stringify(executionResponse)),
      headers: {},
      errors: [],
    });

    const result = await getUCSResponse(mockBody, MOCK_HEADERS, MOCK_URL, mockGetDataFromAPI);

    expect(result.body).toEqual(stringToArrayBuffer(JSON.stringify(executionData)));
    expect(result.errors).toEqual([]);
    expect(result.headers).toEqual(MOCK_HEADERS);
    expect(result.batch).toBeDefined();
    expect(result.batch?.batch?.executions).toHaveLength(4);
    expect(result.batch?.batch?.executions[0].id).toEqual('7cc23004-9770-4d42-a88d-639a4b0442fb');
  });
});

describe('getBatchResponse', () => {
  it('should return a batch response', () => {
    const testData = { ...batchResponse };

    const result = getBatchResponse(testData);

    const expectedResponse: BatchResponse = {
      batch: {
        parameters: [
          {
            id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b',
            name: 'Budget Valencia',
            type: 'numeric',
            unit: '€',
            values: ['5000000', '15000000'],
          },
          {
            id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619',
            name: 'Target Valencia',
            type: 'numeric',
            unit: 'm',
            values: ['0', '1'],
          },
        ],
        executions: [
          {
            id: '7cc23004-9770-4d42-a88d-639a4b0442fb',
            parameters: [
              { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '5000000' },
              { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
            ],
          },
          {
            id: '51fa27ea-98ad-4433-a7ca-0deb638ade62',
            parameters: [
              { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '5000000' },
              { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
            ],
          },
          {
            id: '75e7aafd-071c-4ade-ade1-686df5f4063d',
            parameters: [
              { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '15000000' },
              { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '0' },
            ],
          },
          {
            id: '12e6df2e-a9e4-4c3d-9d0a-b67afb6855bd',
            parameters: [
              { id: 'b180e763-fef4-4c4a-b09e-e88f81a7ac6b', value: '15000000' },
              { id: 'f77b06ef-0c3a-41f7-8ff3-c1e05b3a2619', value: '1' },
            ],
          },
        ],
      },
      errors: [],
    };
    expect(result).toStrictEqual(expectedResponse);
  });

  it('should work only with COMPLETE batch responses', () => {
    const testData = {
      ...batchResponse,
      status: 'FAILED',
      errorSummary: 'Some error',
    };

    const result = getBatchResponse(testData);

    const expectedResponse: BatchResponse = {
      batch: null,
      errors: [testData.errorSummary],
    };
    expect(result).toStrictEqual(expectedResponse);
  });

  it('should return default error message when batch fails without error summary', () => {
    const testData = { ...batchResponse, status: 'FAILED', errorSummary: null };

    const result = getBatchResponse(testData);

    const expectedResponse: BatchResponse = {
      batch: null,
      errors: [DEFAULT_BATCH_EXECUTION_ERROR],
    };
    expect(result).toStrictEqual(expectedResponse);
  });

  it('should handle missing data when indexedResults exists but other fields are missing', () => {
    const testData = {
      indexedResults: {
        'test-key': {
          executionId: 'test-id',
          batchOrdinal: 0,
          parameterValues: {},
        },
      },
      status: 'COMPLETED',
    };

    const result = getBatchResponse(testData);

    const expectedResponse: BatchResponse = {
      batch: null,
      errors: [DEFAULT_BATCH_EXECUTION_ERROR],
    };
    expect(result).toStrictEqual(expectedResponse);
  });

  it('should return null when no indexedResults (not a batch)', () => {
    const testData = { test: 'data' };

    const result = getBatchResponse(testData);

    expect(result).toBeNull();
  });

  it('should return null when has status but no indexedResults (inference response)', () => {
    const testData = { status: 'COMPLETED', someOtherField: 'value' };

    const result = getBatchResponse(testData);

    expect(result).toBeNull();
  });
});
