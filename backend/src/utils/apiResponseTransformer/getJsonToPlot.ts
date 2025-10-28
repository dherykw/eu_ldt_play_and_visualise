const transformColumnarJsonToRowOriented = (
  columnarData: Record<string, unknown[]>
): Record<string, unknown>[] => {
  const keys = Object.keys(columnarData);
  if (keys.length === 0) {
    return [];
  }

  const numRows = columnarData[keys[0]]?.length ?? 0;

  return Array.from({ length: numRows }).map((_, i) => {
    const row: Record<string, unknown> = {};
    // eslint-disable-next-line prettier/prettier
    keys.forEach((key) => { // NOSONARQ
      row[key] = columnarData[key][i];
    });
    return row;
  });
};

export const getJsonToPlot = (
  jsonData: unknown
): { data: unknown; errors: string[]; properties: string[] } => {
  if (typeof jsonData !== 'object' || jsonData === null) {
    return {
      data: null,
      errors: ['Invalid JSON data: Expected an array or an object'],
      properties: [],
    };
  }

  if (Array.isArray(jsonData)) {
    const firstElement = jsonData[0];
    const properties =
      firstElement && typeof firstElement === 'object'
        ? Object.keys(firstElement)
        : [];
    return { data: jsonData, errors: [], properties };
  }

  const values = Object.values(jsonData);
  const isColumnar = values.length > 0 && values.every(Array.isArray);

  if (!isColumnar) {
    return {
      data: jsonData,
      errors: [
        'Invalid JSON object: Expected columnar format or an array of objects.',
      ],
      properties: [],
    };
  }

  const data = transformColumnarJsonToRowOriented(
    jsonData as Record<string, unknown[]>
  );
  const firstElement = data[0];
  const properties = firstElement ? Object.keys(firstElement) : [];

  return { data, errors: [], properties };
};
