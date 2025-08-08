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
  let result: string[] = [];
  try {
    const valuesArray = JSON.parse(valuesString);
    result = Array.isArray(valuesArray) ? valuesArray : [];
  } catch {
    result = [];
  }

  return result;
};

const createBarDataByColumnNames = (
  configCategories: string,
  configValues: string,
  data: DataItem[],
): BarSeriesData[] => {
  const xAxis = data.map((item) => item[configCategories]);
  const valuesArray = convertValuesToArray(configValues);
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
  configLegend: string,
  configValues: string,
  data: DataItem[],
): BarSeriesData[] => {
  const valuesArray = convertValuesToArray(configValues);

  return data.map((item, idx) => ({
    type: 'bar' as const,
    name: `${item[configLegend]}`,
    x: valuesArray,
    y: valuesArray.map((val) => item[val]),
    marker: {
      color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
    },
  }));
};

const createPieDataByColumnNames = (
  configCategories: string,
  configValues: string,
  data: DataItem[],
): PieSeriesData[] => {
  const valuesArray = convertValuesToArray(configValues);
  const valueKey = valuesArray[0];

  const labels = data.map((item) => item[configCategories]);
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
  configLegend: string,
  configValues: string,
  data: DataItem[],
): PieSeriesData[] => {
  const valuesArray = convertValuesToArray(configValues);
  const valueKey = valuesArray[0];

  const labels = data.map((item) => item[configLegend]);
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
  if (configuration.categories && configuration.values) {
    barData = createBarDataByColumnNames(configuration.categories, configuration.values, data);
  } else if (configuration.legend && configuration.values) {
    barData = createBarDataByColumnValues(configuration.legend, configuration.values, data);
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
  if (configuration.categories && configuration.values) {
    pieData = createPieDataByColumnNames(configuration.categories, configuration.values, data);
  } else if (configuration.legend && configuration.values) {
    pieData = createPieDataByColumnValues(configuration.legend, configuration.values, data);
  }

  return {
    title: configuration.title || '',
    data: pieData,
  };
}
