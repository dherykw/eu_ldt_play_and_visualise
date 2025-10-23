import { ConfigurationModel } from '../../../../models/dataLayers.model';
import { convertValuesToArray, DataItem, DEFAULT_COLORS } from '../shared';

export interface BarSeriesData {
  type: 'bar';
  name: string;
  x: (string | number)[];
  y: (string | number | null)[];
  orientation?: 'h' | 'v';
  marker: {
    color: string | string[];
  };
}

interface BarDiagramResult {
  title: string;
  data: BarSeriesData[];
  xAxisTitle: string;
  yAxisTitle: string;
}

const createBarDataByColumnNames = (
  configCategories: string,
  configValues: string | string[],
  data: DataItem[],
  isHorizontal: boolean = false,
): BarSeriesData[] => {
  const categories = data.map((item) => item[configCategories]);
  const valuesArray = convertValuesToArray(configValues);
  const values = valuesArray.map((valueKey) => data.map((item) => item[valueKey]));

  return valuesArray.map((valueKey, idx) => {
    let colors: string | string[];
    if (valuesArray.length === 1) {
      colors = categories.map((_, barIdx) => DEFAULT_COLORS[barIdx % DEFAULT_COLORS.length]);
    } else {
      colors = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
    }

    // Horizontal graphs, swap x and y
    const xData = isHorizontal ? values[idx] : categories;
    const yData = isHorizontal ? categories : values[idx];

    return {
      type: 'bar' as const,
      name: `${valueKey}`,
      x: xData,
      y: yData,
      orientation: isHorizontal ? 'h' : 'v',
      marker: {
        color: colors,
      },
    };
  });
};

const createBarDataByColumnValues = (
  configLegend: string,
  configValues: string,
  data: DataItem[],
  isHorizontal: boolean = false,
): BarSeriesData[] => {
  const valuesArray = convertValuesToArray(configValues);

  return data.map((item, idx) => {
    const itemValues = valuesArray.map((val) => item[val]);

    const xData = isHorizontal ? itemValues : valuesArray;
    const yData = isHorizontal ? valuesArray : itemValues;

    return {
      type: 'bar' as const,
      name: `${item[configLegend]}`,
      x: xData,
      y: yData,
      orientation: isHorizontal ? 'h' : 'v',
      marker: {
        color: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
      },
    };
  });
};

export default function getBarDiagramData(
  configuration: ConfigurationModel,
  data: DataItem[],
): BarDiagramResult {
  let barData: BarSeriesData[] = [];
  const isHorizontal = configuration.barStyle === 'HORIZONTAL';

  if (configuration.categories && configuration.values) {
    barData = createBarDataByColumnNames(
      configuration.categories,
      configuration.values,
      data,
      isHorizontal,
    );
  } else if (configuration.legend && configuration.values) {
    barData = createBarDataByColumnValues(configuration.legend, configuration.values, data);
  }

  return {
    title: configuration.title || '',
    data: barData,
    xAxisTitle: configuration.xAxisTitle || '',
    yAxisTitle: configuration.yAxisTitle || '',
  };
}
