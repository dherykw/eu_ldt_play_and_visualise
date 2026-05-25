// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { RawApiResponse } from './apiResponseAnalyzer/types.js';
import type { IGetDataFromAPI } from './dataLayerData/interfaces.js';

interface InferenceOutput {
  datatype: string;
  data: string[];
}

interface InferenceResponse {
  inferenceResponse?: {
    outputs?: InferenceOutput[];
  };
}

interface BatchParameterResponse {
  id: string;
  name: string;
  type: string;
  unit: string;
  values: string[];
}

interface BatchExecutionResponse {
  id: string;
  parameters: {id: string; value: string}[];
}

interface RawBatchParameter {
  parameterId: string;
  nameSnapshot: string;
  type: string;
  unitOfMeasurementSnapshot: string;
  generatedValues: string[];
}

interface RawBatchExecution {
  executionId: string;
  batchOrdinal: number;
  parameterValues: Record<string, string>;
}

export interface BatchResponse {
  batch: {
    parameters: BatchParameterResponse[];
    executions: BatchExecutionResponse[];
  } | null;
  errors: string[];
}

const getUCSData = (parsedBody: InferenceResponse): string | null => {
  const predictionOutput = parsedBody?.inferenceResponse?.outputs?.find(
    (output: InferenceOutput) => output.datatype === 'BYTES'
  );

  if (
    predictionOutput &&
    Array.isArray(predictionOutput.data) &&
    predictionOutput.data.length > 0
  ) {
    return predictionOutput.data[0];
  }

  return null;
};

const processInferenceBody = (
  body: ArrayBuffer,
  errors: string[]
): ArrayBuffer => {
  const decodedBody = new TextDecoder().decode(body);
  const parsedBody: InferenceResponse = JSON.parse(decodedBody);
  const dataString = getUCSData(parsedBody);
  
  if (!dataString) {
    errors.push(
      'Invalid EU_LDT_USE_CASES_SCENARIOS response format: invalid data output.'
    );
    return body;
  }
  
  return new TextEncoder().encode(dataString).buffer;
};

export const getUCSResponse = async (
  body: ArrayBuffer,
  headers: Record<string, string>,
  url: string,
  getDataFromAPI: IGetDataFromAPI
): Promise<RawApiResponse> => {
  const errors: string[] = [];

  try {
    const decodedBody = new TextDecoder().decode(body);
    const parsedBody: Record<string, unknown> = JSON.parse(decodedBody);
    const detectedBatch = getBatchResponse(parsedBody);

    if (detectedBatch === null) {
      return {
        body: processInferenceBody(body, errors),
        headers,
        errors,
        batch: null,
      };
    }

    if (detectedBatch.batch === null) {
      return {
        body,
        headers,
        errors: [...errors, ...detectedBatch.errors],
        batch: detectedBatch,
      };
    }

    const executionId = detectedBatch.batch.executions[0].id;
    const { body: executionBody, errors: executionErrors } =
      await getDataFromAPI(`${url}/${executionId}`, headers);

    if (executionErrors.length > 0 || !executionBody) {
      return {
        body,
        headers,
        errors: [...errors, ...executionErrors],
        batch: detectedBatch,
      };
    }

    return {
      body: processInferenceBody(executionBody, errors),
      headers,
      errors,
      batch: detectedBatch,
    };
  } catch (e) {
    errors.push(`Failed to parse EU_LDT_USE_CASES_SCENARIOS body: ${String(e)}`);
    return { body, headers, errors, batch: null };
  }
};

export const DEFAULT_BATCH_EXECUTION_ERROR = 'Batch execution did not complete successfully';

export const getBatchResponse = (
  parsedBody: Record<string, unknown>
): BatchResponse | null => {
  const indexedResults = parsedBody.indexedResults as Record<string, RawBatchExecution> | undefined;
  
  if (!indexedResults) { return null; }

  const status = parsedBody.status as string;
  const errorSummary = parsedBody.errorSummary as string | null;
  const batchParameters = parsedBody.batchParameters as RawBatchParameter[] | undefined;

  if (status !== 'COMPLETED' || !batchParameters) {
    return {
      batch: null,
      errors: errorSummary ? [errorSummary] : [DEFAULT_BATCH_EXECUTION_ERROR],
    };
  }

  const parameters: BatchParameterResponse[] = batchParameters.map(param => ({
    id: param.parameterId,
    name: param.nameSnapshot,
    type: param.type,
    unit: param.unitOfMeasurementSnapshot,
    values: param.generatedValues,
  }));
  
  const executions: BatchExecutionResponse[] = Object.values(indexedResults)
    .sort((a, b) => a.batchOrdinal - b.batchOrdinal)
    .map(execution => ({
      id: execution.executionId,
      parameters: Object.entries(execution.parameterValues).map(([id, value]) => ({
        id,
        value,
      })),
    }));

  return {
    batch: {
      parameters,
      executions,
    },
    errors: [],
  };
};
