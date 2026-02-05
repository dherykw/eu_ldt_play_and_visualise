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
import PVTextField from '../../../../../src/components/Forms/PVTextField';
import { PlotsFormData } from '../../../../../src/models/plots.model';
import HistogramForm from '../../../../../src/pages/Plots/utils/histogram/HistogramForm';
import formatString from '../../../../../src/utils/formatString';

// Mock the form components
jest.mock('../../../../../src/components/Forms/PVSelect');
jest.mock('../../../../../src/components/Forms/PVTextField');
jest.mock('../../../../../src/utils/formatString');

const mockedPVSelect = PVSelect as jest.MockedFunction<typeof PVSelect>;
const mockedPVTextField = PVTextField as jest.MockedFunction<typeof PVTextField>;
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

mockedPVTextField.mockImplementation(({ name, label }) => (
  <div data-testid={`pv-textfield-${name}`}>
    <label htmlFor={`textfield-${name}`}>{label}</label>
    <input id={`textfield-${name}`} data-testid={`textfield-${name}`} />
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

describe('HistogramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['energy', 'cost', 'temperature', 'humidity'];

  beforeEach(() => {
    mockedPVSelect.mockClear();
    mockedPVTextField.mockClear();
    mockedFormatString.mockClear();
    mockT.mockClear();
  });

  describe('Rendering', () => {
    it('renders all form fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.frequencyType')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.histogramStyle')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.values')).toBeInTheDocument();
      expect(screen.getByTestId('pv-textfield-configuration.interval')).toBeInTheDocument();
      expect(screen.getByTestId('pv-textfield-configuration.minValue')).toBeInTheDocument();
      expect(screen.getByTestId('pv-textfield-configuration.maxValue')).toBeInTheDocument();
    });

    it('translates all field labels correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.histogramType');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.histogramStyle');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.values');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.interval');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.minValue');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.maxValue');
    });
  });

  describe('Frequency Type field', () => {
    it('renders ABSOLUTE and RELATIVE options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.frequencyType');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(2);
      expect(options[0].value).toBe('ABSOLUTE');
      expect(options[1].value).toBe('RELATIVE');
    });

    it('has default value ABSOLUTE', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const frequencyTypeCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.frequencyType',
      );

      expect(frequencyTypeCall?.[0]).toMatchObject({
        defaultValue: 'ABSOLUTE',
      });
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const frequencyTypeCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.frequencyType',
      );

      expect(frequencyTypeCall?.[0]).toMatchObject({
        rules: {
          required: 'common.required_field',
        },
      });
    });
  });

  describe('Histogram Style field', () => {
    it('renders VERTICAL and HORIZONTAL options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.histogramStyle');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(2);
      expect(options[0].value).toBe('VERTICAL');
      expect(options[1].value).toBe('HORIZONTAL');
    });

    it('has default value VERTICAL', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const histogramStyleCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.histogramStyle',
      );

      expect(histogramStyleCall?.[0]).toMatchObject({
        defaultValue: 'VERTICAL',
      });
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const histogramStyleCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.histogramStyle',
      );

      expect(histogramStyleCall?.[0]).toMatchObject({
        rules: {
          required: 'common.required_field',
        },
      });
    });
  });

  describe('Values field', () => {
    it('passes correct options from properties', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Energy');
      expect(options[1].textContent).toBe('Cost');
      expect(options[2].textContent).toBe('Temperature');
      expect(options[3].textContent).toBe('Humidity');
    });

    it('formats property names using formatString', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      mockProperties.forEach((prop) => {
        expect(mockedFormatString).toHaveBeenCalledWith(prop);
      });
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall?.[0]).toMatchObject({
        rules: {
          required: 'common.required_field',
        },
      });
    });

    it('handles empty properties array', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={[]} data={null} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      expect(select.querySelectorAll('option')).toHaveLength(0);
    });
  });

  describe('Interval field', () => {
    it('renders interval text field with number type', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const intervalCall = mockedPVTextField.mock.calls.find(
        (call) => call[0].name === 'configuration.interval',
      );

      expect(intervalCall?.[0]).toMatchObject({
        name: 'configuration.interval',
        type: 'number',
      });
    });
  });

  describe('Min/Max Value fields', () => {
    it('renders minValue text field with number type', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const minValueCall = mockedPVTextField.mock.calls.find(
        (call) => call[0].name === 'configuration.minValue',
      );

      expect(minValueCall?.[0]).toMatchObject({
        name: 'configuration.minValue',
        type: 'number',
      });
    });

    it('renders maxValue text field with number type', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      const maxValueCall = mockedPVTextField.mock.calls.find(
        (call) => call[0].name === 'configuration.maxValue',
      );

      expect(maxValueCall?.[0]).toMatchObject({
        name: 'configuration.maxValue',
        type: 'number',
      });
    });
  });

  describe('Translation keys', () => {
    it('uses correct translation prefix', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith(expect.stringContaining('domains.plots'));
    });

    it('translates frequency type options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.selectValues.absoluteFrequency');
      expect(mockT).toHaveBeenCalledWith('domains.plots.selectValues.relativeFrequency');
    });

    it('translates histogram style options', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.vertical');
      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.horizontal');
    });

    it('translates placeholders correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <HistogramForm control={control} t={mockT} properties={mockProperties} data={null} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.style');
      expect(mockT).toHaveBeenCalledWith('domains.plots.placeholders.values');
    });
  });
});
