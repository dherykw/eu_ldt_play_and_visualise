import { ConfigurationModel } from '../../../../src/models/dataLayers.model';
import { getBarDiagramData, getPieChartData } from '../../../../src/pages/Plots/plots.utils';

describe('getBarDiagramData', () => {
  it('should work with column category values', () => {
    const mockConfiguration: ConfigurationModel = {
      title: 'Plot Test Title',
      categories: 'Month',
      values: '[2024, 2025]',
    };

    const mockData = [
      { Month: 'January', 2024: 1200, 2025: 1253 },
      { Month: 'February', 2024: 1213, 2025: 1400 },
      { Month: 'March', 2024: 1004, 2025: 1700 },
    ];
    const response = getBarDiagramData(mockConfiguration, mockData);
    const expectedResponse = [
      {
        type: 'bar',
        name: '2024',
        x: ['January', 'February', 'March'],
        y: [1200, 1213, 1004],
        marker: {
          color: expect.any(String),
        },
      },
      {
        type: 'bar',
        name: '2025',
        x: ['January', 'February', 'March'],
        y: [1253, 1400, 1700],
        marker: {
          color: expect.any(String),
        },
      },
    ];
    expect(response?.title).toBe(mockConfiguration.title);
    expect(response?.data).toEqual(expectedResponse);
  });
  it('should work with column category names', () => {
    const mockConfiguration: ConfigurationModel = {
      title: 'Plot Men/Women Average per City',
      values: '["Men", "Women"]',
      legend: 'City',
    };

    const mockData = [
      { City: 'Tokio', Men: 153, Women: 185, Total: 338 },
      { City: 'Murcia', Men: 167, Women: 161, Total: 328 },
    ];
    const response = getBarDiagramData(mockConfiguration, mockData);
    const expectedResponse = [
      {
        type: 'bar',
        name: 'Tokio',
        x: ['Men', 'Women'],
        y: [153, 185],
        marker: {
          color: expect.any(String),
        },
      },
      {
        type: 'bar',
        name: 'Murcia',
        x: ['Men', 'Women'],
        y: [167, 161],
        marker: {
          color: expect.any(String),
        },
      },
    ];
    expect(response?.title).toBe(mockConfiguration.title);
    expect(response?.data).toEqual(expectedResponse);
  });
  it('should return empty arrays for x and y', () => {
    const mockConfiguration: ConfigurationModel = {
      title: 'Plot Men/Women Average per City',
      values: '[Men, Women]',
      legend: 'City',
    };

    const mockData = [
      { City: 'Tokio', Men: 153, Women: 185, Total: 338 },
      { City: 'Murcia', Men: 167, Women: 161, Total: 328 },
    ];
    const response = getBarDiagramData(mockConfiguration, mockData);
    const expectedResponse = [
      {
        type: 'bar',
        name: 'Tokio',
        x: [],
        y: [],
        marker: {
          color: expect.any(String),
        },
      },
      {
        type: 'bar',
        name: 'Murcia',
        x: [],
        y: [],
        marker: {
          color: expect.any(String),
        },
      },
    ];
    expect(response?.title).toBe(mockConfiguration.title);
    expect(response?.data).toEqual(expectedResponse);
  });
  it('should work without configuration', () => {
    const mockConfiguration: ConfigurationModel = {};

    const mockData = [
      { City: 'Tokio', Men: 153, Women: 185, Total: 338 },
      { City: 'Murcia', Men: 167, Women: 161, Total: 328 },
    ];
    const response = getBarDiagramData(mockConfiguration, mockData);
    expect(response?.title).toBe('');
    expect(response?.data).toEqual([]);
  });

  it('should work with invalid values type', () => {
    const mockConfiguration: ConfigurationModel = {
      title: 'Test with non-array values',
      categories: 'Month',
      values: '"singleString"', // Valid JSON but not an array
    };

    const mockData = [{ Month: 'January', singleString: 100 }];

    const response = getBarDiagramData(mockConfiguration, mockData);
    expect(response?.title).toBe(mockConfiguration.title);
    expect(response?.data).toEqual([]);
  });
});

describe('getPieChartData', () => {
  it('should work with column category values for pie chart', () => {
    const mockConfiguration: ConfigurationModel = {
      title: 'Plot Test Title',
      categories: 'Month',
      values: '[2024]',
    };

    const mockData = [
      { Month: 'January', 2024: 1200, 2025: 1253 },
      { Month: 'February', 2024: 1213, 2025: 1400 },
      { Month: 'March', 2024: 1004, 2025: 1700 },
    ];

    const response = getPieChartData(mockConfiguration, mockData);
    const expectedResponse = [
      {
        type: 'pie',
        labels: ['January', 'February', 'March'],
        values: [1200, 1213, 1004],
        marker: {
          colors: expect.any(Array),
        },
      },
    ];

    expect(response?.title).toBe(mockConfiguration.title);
    expect(response?.data).toEqual(expectedResponse);
  });
  it('should work with column category names for pie chart', () => {
    const mockConfiguration: ConfigurationModel = {
      title: 'Plot Men/Women Average per City',
      legend: 'City',
      values: '["Men"]',
    };

    const mockData = [
      { City: 'Tokio', Men: 153, Women: 185, Total: 338 },
      { City: 'Murcia', Men: 167, Women: 161, Total: 328 },
    ];

    const response = getPieChartData(mockConfiguration, mockData);
    const expectedResponse = [
      {
        type: 'pie',
        labels: ['Tokio', 'Murcia'],
        values: [153, 167],
        marker: {
          colors: expect.any(Array),
        },
      },
    ];

    expect(response?.title).toBe(mockConfiguration.title);
    expect(response?.data).toEqual(expectedResponse);
  });
});
