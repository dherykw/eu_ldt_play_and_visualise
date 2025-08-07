import { ConfigurationModel } from '../../models/dataLayers.model';

interface DataItem {
  [key: string]: string | number;
}
interface BarSeriesData {
  type: 'bar';
  name: string;
  x: (string | number)[];
  y: (string | number | null)[];
  marker: {
    color: string;
  };
}

interface PieSeriesData {
  type: 'pie';
  labels: (string | number)[];
  values: (string | number)[];
  marker: {
    colors: string[];
  };
}

interface BarDiagramResult {
  title: string;
  data: BarSeriesData[];
}

interface PieChartResult {
  title: string;
  data: PieSeriesData[];
}

const DEFAULT_COLORS = ['#87CEFA', '#FFB6C1', '#90EE90', '#FFD700'];

const convertValuesToArray = (valuesString: string): string[] => {
  try {
    const valuesArray = JSON.parse(valuesString);
    return Array.isArray(valuesArray) ? valuesArray : [];
  } catch {
    const regex = /^\[(.*)\]$/;
    const match = regex.exec(valuesString);
    if (match) {
      return match[1].split(',').map((item) => item.trim());
    }
    return [];
  }
};

const createBarDataByColumnNames = (
  configuration: ConfigurationModel,
  data: DataItem[],
): BarSeriesData[] => {
  if (!configuration.categories || !configuration.values) return [];

  const xAxis = data.map((item) => item[configuration.categories]);
  const valuesArray = convertValuesToArray(configuration.values);
  const yAxis = valuesArray.map((valueKey) => data.map((item) => item[valueKey]));

  return valuesArray.map((valueKey, idx) => ({
    type: 'bar' as const,
    name: `${valueKey}`,
    x: xAxis,
    y: yAxis[idx],
    marker: {
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    },
  }));
};

const createBarDataByColumnValues = (
  configuration: ConfigurationModel,
  data: DataItem[],
): BarSeriesData[] => {
  if (!configuration.legend || !configuration.values) return [];

  const valuesArray = convertValuesToArray(configuration.values);

  return data.map((item, idx) => ({
    type: 'bar' as const,
    name: `${item[configuration.legend]}`,
    x: valuesArray,
    y: valuesArray.map((val) => item[val] ?? null),
    marker: {
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    },
  }));
};

const createPieDataByColumnNames = (
  configuration: ConfigurationModel,
  data: DataItem[],
): PieSeriesData[] => {
  if (!configuration.categories || !configuration.values) return [];

  const valuesArray = convertValuesToArray(configuration.values);
  const valueKey = valuesArray[0];

  const labels = data.map((item) => item[configuration.categories]);
  const values = data.map((item) => item[valueKey]);

  return [
    {
      type: 'pie' as const,
      labels,
      values,
      marker: {
        colors: DEFAULT_COLORS.slice(0, data.length),
      },
    },
  ];
};

const createPieDataByColumnValues = (
  configuration: ConfigurationModel,
  data: DataItem[],
): PieSeriesData[] => {
  if (!configuration.legend || !configuration.values) return [];

  const valuesArray = convertValuesToArray(configuration.values);
  const valueKey = valuesArray[0];

  const labels = data.map((item) => item[configuration.legend]);
  const values = data.map((item) => item[valueKey]);

  return [
    {
      type: 'pie' as const,
      labels,
      values,
      marker: {
        colors: DEFAULT_COLORS.slice(0, data.length),
      },
    },
  ];
};

export function getBarDiagramData(
  configuration: ConfigurationModel,
  data: DataItem[],
): BarDiagramResult {
  let barData: BarSeriesData[] = [];
  if (configuration.categories) {
    barData = createBarDataByColumnNames(configuration, data);
  } else {
    barData = createBarDataByColumnValues(configuration, data);
  }

  return {
    title: configuration.title || '',
    data: barData,
  };
}

export function getPieChartData(
  configuration: ConfigurationModel,
  data: DataItem[],
): PieChartResult {
  let pieData: PieSeriesData[] = [];
  if (configuration.categories) {
    pieData = createPieDataByColumnNames(configuration, data);
  } else {
    pieData = createPieDataByColumnValues(configuration, data);
  }

  return {
    title: configuration.title || '',
    data: pieData,
  };
}
