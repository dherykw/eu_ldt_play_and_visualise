import { ConfigurationModel } from '../../models/dataLayers.model';

export enum PlotType {
  BAR_DIAGRAM = 'BAR_DIAGRAM',
  PIE_CHART = 'PIE_CHART',
  HISTOGRAM = 'HISTOGRAM',
  SCATTERPLOT = 'SCATTERPLOT',
  TIME_SERIES_PLOT = 'TIME_SERIES_PLOT',
}
interface DataItem {
  [key: string]: string | number;
}
interface BarSeriesData {
  type: 'bar';
  name: string;
  x: (string | number)[];
  y: (string | number | null)[];
  orientation?: 'h' | 'v';
  marker: {
    color: string | string[];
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

interface HistogramSeriesData {
  type: 'bar';
  name: string;
  x: (string | number)[];
  y: (string | number)[];
  orientation?: 'h' | 'v';
  marker: {
    color: string;
  };
}

interface HistogramResult {
  title: string;
  data: HistogramSeriesData[];
}

const DEFAULT_COLORS = ['#87CEFA', '#FFB6C1', '#90EE90', '#FFD700'];

const convertValuesToArray = (valuesString: string): string[] => {
  let result: string[] = [];

  if (!valuesString || valuesString.trim() === '') {
    return result;
  }

  try {
    const valuesArray = JSON.parse(valuesString);
    result = Array.isArray(valuesArray) ? valuesArray : [];
  } catch {
    const trimmed = valuesString.trim();

    if (!trimmed.startsWith('[') && !trimmed.startsWith('"')) {
      result = [trimmed];
    } else {
      result = [];
    }
  }

  return result;
};

const createBarDataByColumnNames = (
  configCategories: string,
  configValues: string,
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
  const values = valuesArray.map((val) => data.map((item) => item[val]));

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

export function getHistogramChartData(
  configuration: ConfigurationModel,
  data: DataItem[],
): HistogramResult {
  const valuesColumn = configuration.values;
  const numberOfBinsConfig = configuration.interval;

  let numberOfBins = 10;
  if (numberOfBinsConfig) {
    const parsed = Number.parseInt(numberOfBinsConfig, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      numberOfBins = parsed;
    }
  }

  const isHorizontal = configuration.histogramStyle === 'HORIZONTAL';

  if (!valuesColumn || !data.length) {
    return {
      title: configuration.title || '',
      data: [],
    };
  }

  const numericValues = data
    .map((item) => {
      const value = item[valuesColumn];
      return typeof value === 'number' ? value : Number.parseFloat(String(value));
    })
    .filter((value) => !Number.isNaN(value));

  if (numericValues.length === 0) {
    return {
      title: configuration.title || '',
      data: [],
    };
  }

  const dataMinValue = Math.min(...numericValues);
  const dataMaxValue = Math.max(...numericValues);

  let minValue = dataMinValue;
  let maxValue = dataMaxValue;

  if (configuration.minValue) {
    const parsedMin = Number.parseFloat(configuration.minValue);
    if (!Number.isNaN(parsedMin)) {
      minValue = parsedMin;
    }
  }

  if (configuration.maxValue) {
    const parsedMax = Number.parseFloat(configuration.maxValue);
    if (!Number.isNaN(parsedMax)) {
      maxValue = parsedMax;
    }
  }

  if (minValue >= maxValue) {
    minValue = dataMinValue;
    maxValue = dataMaxValue;
  }

  const binWidth = (maxValue - minValue) / numberOfBins;

  const bins: number[] = new Array(numberOfBins).fill(0);
  const binLabels: string[] = [];

  for (let i = 0; i < numberOfBins; i += 1) {
    const binStart = minValue + i * binWidth;
    const binEnd = minValue + (i + 1) * binWidth;
    binLabels.push(`${binStart.toFixed(2)}-${binEnd.toFixed(2)}`);
  }

  numericValues.forEach((value) => {
    let binIndex = Math.floor((value - minValue) / binWidth);
    if (binIndex === numberOfBins) {
      binIndex = numberOfBins - 1;
    }
    if (binIndex >= 0 && binIndex < numberOfBins) {
      bins[binIndex] += 1;
    }
  });

  const xData = isHorizontal ? bins : binLabels;
  const yData = isHorizontal ? binLabels : bins;

  const histogramData: HistogramSeriesData[] = [
    {
      type: 'bar',
      name: `Frequency of ${valuesColumn}`,
      x: xData,
      y: yData,
      orientation: isHorizontal ? 'h' : 'v',
      marker: {
        color: DEFAULT_COLORS[0],
      },
    },
  ];

  return {
    title: configuration.title || `Histogram of ${valuesColumn}`,
    data: histogramData,
  };
}
