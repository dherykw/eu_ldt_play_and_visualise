import {
  AtomicAnalyzer,
  AnalysisResult,
  DataTypeResult,
  SPECIFIC_TYPES,
  SUPER_TYPES,
} from '../../types.js';

export const analyzeNgsiLd: AtomicAnalyzer<
  Readonly<Record<string, unknown>>
> = (payload: Readonly<Record<string, unknown>>): AnalysisResult => {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return { success: false };
  }

  if (
    payload['@context'] === undefined ||
    payload.id === undefined ||
    payload.type === undefined
  ) {
    return { success: false };
  }

  const hasAtLeastOneValidNgsiLdAttribute = Object.keys(payload).some((key) => {
    if (['@context', 'id', 'type'].includes(key)) {
      return false;
    }

    const prop = payload[key];
    return (
      typeof prop === 'object' &&
      prop !== null &&
      !Array.isArray(prop) &&
      (prop as Record<string, unknown>).type !== undefined &&
      (prop as Record<string, unknown>).value !== undefined
    );
  });

  const hasOnlyCoreFields = Object.keys(payload).every((key) =>
    ['@context', 'id', 'type'].includes(key)
  );

  if (!hasAtLeastOneValidNgsiLdAttribute && !hasOnlyCoreFields) {
    return { success: false };
  }
  const result: DataTypeResult = {
    specificType: SPECIFIC_TYPES.NGSI_LD,
    genericType: SUPER_TYPES.JSON_LIKE,
  };
  return { success: true, value: result };
};
