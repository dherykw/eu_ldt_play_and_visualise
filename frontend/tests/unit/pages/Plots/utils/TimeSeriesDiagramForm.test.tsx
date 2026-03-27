// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import PVSelect from '../../../../../src/components/Forms/PVSelect';
import { PlotsFormData } from '../../../../../src/models/plots.model';
import { DataItem } from '../../../../../src/pages/Plots/utils/shared';
import TimeSeriesDiagramForm from '../../../../../src/pages/Plots/utils/timeSeries/TimesSeriesDiagramForm';
import formatString from '../../../../../src/utils/formatString';

// Mock the form components
jest.mock('../../../../../src/components/Forms/PVSelect');
jest.mock('../../../../../src/utils/formatString');

const mockedPVSelect = PVSelect as jest.MockedFunction<typeof PVSelect>;
const mockedFormatString = formatString as jest.MockedFunction<typeof formatString>;

// Setup mock implementation to handle both single and multiple modes
mockedPVSelect.mockImplementation(({ name, label, options, multiple }) => (
  <div data-testid={`pv-select-${name}`}>
    <label htmlFor={`select-${name}`}>{label}</label>
    <select
      id={`select-${name}`}
      data-testid={`select-${name}`}
      multiple={multiple}
      data-multiple={multiple ? 'true' : 'false'}
    >
      {options.map((opt: { value: string; label: string }) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
));

mockedFormatString.mockImplementation((str: string) => str.charAt(0).toUpperCase() + str.slice(1));

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<PlotsFormData>>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm<PlotsFormData>();
  return <>{children(methods)}</>;
}

describe('TimeSeriesDiagramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['date', 'temperature', 'humidity', 'pressure'];
  const mockData: DataItem[] = [
    { date: '2024-01-15', temperature: 20, humidity: 55, pressure: 1013 },
    { date: '2024-02-20', temperature: 22, humidity: 60, pressure: 1015 },
  ];

  beforeEach(() => {
    mockedPVSelect.mockClear();
    mockedFormatString.mockClear();
    mockT.mockClear();
  });

  describe('Rendering', () => {
    it('renders all form fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.categories')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.values')).toBeInTheDocument();
    });

    it('renders categories field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.categories');
    });

    it('renders values field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.values');
    });

    it('renders values field in multiple mode', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const valuesSelect = screen.getByTestId('select-configuration.values');
      expect(valuesSelect).toHaveAttribute('data-multiple', 'true');
    });
  });

  describe('Categories field', () => {
    it('passes correct options to categories select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.categories');
      const options = select.querySelectorAll('option');

      // Only date columns should appear as categories
      expect(options).toHaveLength(1);
      expect(options[0].textContent).toBe('Date');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const categoriesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.categories',
      );

      expect(categoriesCall).toBeDefined();
      expect(categoriesCall?.[0]).toMatchObject({
        name: 'configuration.categories',
        rules: {
          required: 'common.required_field',
        },
      });
    });

    it('formats category option labels', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      // Only date properties are passed to formatString for categories
      expect(mockedFormatString).toHaveBeenCalledWith('date');
    });

    it('renders categories field in single select mode', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const categoriesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.categories',
      );

      expect(categoriesCall?.[0].multiple).toBeUndefined();
    });
  });

  describe('Values field', () => {
    it('passes correct options to values select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(3);
      expect(options[0].textContent).toBe('Temperature');
      expect(options[1].textContent).toBe('Humidity');
      expect(options[2].textContent).toBe('Pressure');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall).toBeDefined();
      expect(valuesCall?.[0]).toMatchObject({
        name: 'configuration.values',
        rules: {
          required: 'common.required_field',
        },
      });
    });

    it('renders values field with multiple prop', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall?.[0].multiple).toBe(true);
    });

    it('passes maxChips prop to values field', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall?.[0]).toHaveProperty('maxChips', 1);
    });
  });

  describe('Translation keys', () => {
    it('uses correct translation prefix', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith(expect.stringContaining('domains.plots'));
    });

    it('translates placeholders correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.categories');
      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.values');
    });

    it('translates required field message', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('common.required_field');
    });
  });

  describe('Properties handling', () => {
    it('handles empty properties array', () => {
      render(
        <TestWrapper>
          {({ control }) => <TimeSeriesDiagramForm control={control} t={mockT} properties={[]} />}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      const valuesSelect = screen.getByTestId('select-configuration.values');

      expect(categoriesSelect.querySelectorAll('option')).toHaveLength(0);
      expect(valuesSelect.querySelectorAll('option')).toHaveLength(0);
    });

    it('handles single property', () => {
      const singleData: DataItem[] = [{ date: '2024-01-15' }, { date: '2024-02-20' }];

      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={['date']}
              data={singleData}
            />
          )}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      const options = categoriesSelect.querySelectorAll('option');

      expect(options).toHaveLength(1);
      expect(options[0].textContent).toBe('Date');
    });

    it('handles many properties', () => {
      const manyProps = ['date', ...Array.from({ length: 19 }, (_, i) => `metric${i}`)];
      const manyData: DataItem[] = [
        {
          date: '2024-01-15',
          ...Object.fromEntries(Array.from({ length: 19 }, (_, i) => [`metric${i}`, i])),
        },
        {
          date: '2024-02-20',
          ...Object.fromEntries(Array.from({ length: 19 }, (_, i) => [`metric${i}`, i + 10])),
        },
      ];

      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={manyProps}
              data={manyData}
            />
          )}
        </TestWrapper>,
      );

      // Only 'date' is a date column
      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      expect(categoriesSelect.querySelectorAll('option')).toHaveLength(1);

      // 19 numeric columns
      const valuesSelect = screen.getByTestId('select-configuration.values');
      expect(valuesSelect.querySelectorAll('option')).toHaveLength(19);
    });
  });

  describe('Field configuration', () => {
    it('applies fullWidth to both fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const categoriesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.categories',
      );
      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(categoriesCall?.[0].textFieldProps?.fullWidth).toBe(true);
      expect(valuesCall?.[0].textFieldProps?.fullWidth).toBe(true);
    });

    it('sets correct field names', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm
              control={control}
              t={mockT}
              properties={mockProperties}
              data={mockData}
            />
          )}
        </TestWrapper>,
      );

      const categoriesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.categories',
      );
      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(categoriesCall?.[0].name).toBe('configuration.categories');
      expect(valuesCall?.[0].name).toBe('configuration.values');
    });
  });
});
