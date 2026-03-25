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
import ScatterDiagramForm from '../../../../../src/pages/Plots/utils/scatterPlot/ScatterDiagramForm';
import formatString from '../../../../../src/utils/formatString';

// Mock the form components
jest.mock('../../../../../src/components/Forms/PVSelect');
jest.mock('../../../../../src/utils/formatString');

const mockedPVSelect = PVSelect as jest.MockedFunction<typeof PVSelect>;
const mockedFormatString = formatString as jest.MockedFunction<typeof formatString>;

// Setup mock implementations with proper label association
mockedPVSelect.mockImplementation(({ name, label, options }) => (
  <div data-testid={`pv-select-${name}`}>
    <label htmlFor={`select-${name}`}>{label}</label>
    <select id={`select-${name}`} data-testid={`select-${name}`}>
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

describe('ScatterDiagramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['energy', 'cost', 'temperature', 'humidity'];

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
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.xAxis')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.yAxis')).toBeInTheDocument();
    });

    it('renders xAxis field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.xAxis');
    });

    it('renders yAxis field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.yAxis');
    });
  });

  describe('X Axis field', () => {
    it('passes correct options to xAxis select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.xAxis');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Energy');
      expect(options[1].textContent).toBe('Cost');
      expect(options[2].textContent).toBe('Temperature');
      expect(options[3].textContent).toBe('Humidity');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const xAxisCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.xAxis',
      );

      expect(xAxisCall).toBeDefined();
      expect(xAxisCall?.[0]).toMatchObject({
        name: 'configuration.xAxis',
        rules: {
          required: 'common.required_field',
        },
      });
    });

    it('formats xAxis option labels', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      mockProperties.forEach((prop) => {
        expect(mockedFormatString).toHaveBeenCalledWith(prop);
      });
    });
  });

  describe('Y Axis field', () => {
    it('passes correct options to yAxis select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.yAxis');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Energy');
      expect(options[1].textContent).toBe('Cost');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const yAxisCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.yAxis',
      );

      expect(yAxisCall).toBeDefined();
      expect(yAxisCall?.[0]).toMatchObject({
        name: 'configuration.yAxis',
        rules: {
          required: 'common.required_field',
        },
      });
    });
  });

  describe('Translation keys', () => {
    it('uses correct translation prefix', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith(expect.stringContaining('domains.plots'));
    });

    it('translates placeholders correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.values');
    });

    it('translates required field message', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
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
          {({ control }) => <ScatterDiagramForm control={control} t={mockT} properties={[]} />}
        </TestWrapper>,
      );

      const xAxisSelect = screen.getByTestId('select-configuration.xAxis');
      const yAxisSelect = screen.getByTestId('select-configuration.yAxis');

      expect(xAxisSelect.querySelectorAll('option')).toHaveLength(0);
      expect(yAxisSelect.querySelectorAll('option')).toHaveLength(0);
    });

    it('handles single property', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={['energy']} />
          )}
        </TestWrapper>,
      );

      const xAxisSelect = screen.getByTestId('select-configuration.xAxis');
      const options = xAxisSelect.querySelectorAll('option');

      expect(options).toHaveLength(1);
      expect(options[0].textContent).toBe('Energy');
    });

    it('handles many properties', () => {
      const manyProps = Array.from({ length: 20 }, (_, i) => `property${i}`);

      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={manyProps} />
          )}
        </TestWrapper>,
      );

      const xAxisSelect = screen.getByTestId('select-configuration.xAxis');
      expect(xAxisSelect.querySelectorAll('option')).toHaveLength(20);
    });
  });

  describe('Field configuration', () => {
    it('applies fullWidth to both fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      mockedPVSelect.mock.calls.forEach((call) => {
        expect(call[0].textFieldProps?.fullWidth).toBe(true);
      });
    });

    it('sets correct field names', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const fieldNames = mockedPVSelect.mock.calls.map((call) => call[0].name);
      expect(fieldNames).toContain('configuration.xAxis');
      expect(fieldNames).toContain('configuration.yAxis');
    });
  });

  describe('Filtering', () => {
    it('excludes the selected xAxis value from yAxis options', () => {
      function WrapperWithXAxis() {
        const { control } = useForm<PlotsFormData>({
          defaultValues: { configuration: { xAxis: 'energy' } },
        });
        return <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />;
      }

      render(<WrapperWithXAxis />);

      const yAxisOptions = Array.from(
        screen.getByTestId('select-configuration.yAxis').querySelectorAll('option'),
      );

      expect(yAxisOptions).toHaveLength(mockProperties.length - 1);
      expect(yAxisOptions.map((o) => o.getAttribute('value'))).not.toContain('energy');
    });

    it('excludes the selected yAxis value from xAxis options', () => {
      function WrapperWithYAxis() {
        const { control } = useForm<PlotsFormData>({
          defaultValues: { configuration: { yAxis: 'cost' } },
        });
        return <ScatterDiagramForm control={control} t={mockT} properties={mockProperties} />;
      }

      render(<WrapperWithYAxis />);

      const xAxisOptions = Array.from(
        screen.getByTestId('select-configuration.xAxis').querySelectorAll('option'),
      );

      expect(xAxisOptions).toHaveLength(mockProperties.length - 1);
      expect(xAxisOptions.map((o) => o.getAttribute('value'))).not.toContain('cost');
    });
  });
});
