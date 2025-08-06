import { ConfigurationModel } from '../../models/dataLayers.model';

interface DataItem {
  [key: string]: string | number;
}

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

export default function getBarDiagramData(configuration: ConfigurationModel, data: DataItem[]) {
  const colors = ['#87CEFA', '#FFB6C1', '#90EE90', '#FFD700'];

  if (configuration.categories) {
    const xAxis = data.map((item) => item[configuration.categories]);
    const valuesArray = convertValuesToArray(configuration.values);
    const yAxis = valuesArray.map((valueKey: string) => data.map((item) => item[valueKey]));

    const barData = valuesArray.map((valueKey: string, idx: number) => ({
      type: 'bar' as const,
      name: `${valueKey}`,
      x: xAxis,
      y: yAxis[idx],
      marker: {
        color: colors[idx % colors.length],
      },
    }));

    return {
      title: configuration.title,
      data: barData,
    };
  }

  if (configuration.legend && configuration.values) {
    const valuesArray = convertValuesToArray(configuration.values);
    const barData = data.map((item, idx) => ({
      type: 'bar' as const,
      name: String(item[configuration.legend]),
      x: valuesArray,
      y: valuesArray.map((val) => item[val] ?? null),
      marker: {
        color: colors[idx % colors.length],
      },
    }));
    return {
      title: configuration.title,
      data: barData,
    };
  }

  return {
    title: configuration.title,
    data: [],
  };
}
