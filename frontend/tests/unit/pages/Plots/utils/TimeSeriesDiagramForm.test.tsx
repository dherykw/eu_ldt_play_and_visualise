import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import PVMultiSelect from '../../../../../src/components/Forms/PVMultiSelect';
import PVSelect from '../../../../../src/components/Forms/PVSelect';
import { PlotsFormData } from '../../../../../src/models/plots.model';
import TimeSeriesDiagramForm from '../../../../../src/pages/Plots/utils/timeSeries/TimesSeriesDiagramForm';
import formatString from '../../../../../src/utils/formatString';

// Mock the form components
jest.mock('../../../../../src/components/Forms/PVSelect');
jest.mock('../../../../../src/components/Forms/PVMultiSelect');
jest.mock('../../../../../src/utils/formatString');

const mockedPVSelect = PVSelect as jest.MockedFunction<typeof PVSelect>;
const mockedPVMultiSelect = PVMultiSelect as jest.MockedFunction<typeof PVMultiSelect>;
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

mockedPVMultiSelect.mockImplementation(({ name, label, options }) => (
  <div data-testid={`pv-multiselect-${name}`}>
    <label htmlFor={`multiselect-${name}`}>{label}</label>
    <select id={`multiselect-${name}`} data-testid={`multiselect-${name}`} multiple>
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

  beforeEach(() => {
    mockedPVSelect.mockClear();
    mockedPVMultiSelect.mockClear();
    mockedFormatString.mockClear();
    mockT.mockClear();
  });

  describe('Rendering', () => {
    it('renders all form fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.categories')).toBeInTheDocument();
      expect(screen.getByTestId('pv-multiselect-configuration.values')).toBeInTheDocument();
    });

    it('renders categories field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.categories');
    });

    it('renders values field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.values');
    });
  });

  describe('Categories field', () => {
    it('passes correct options to categories select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.categories');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Date');
      expect(options[1].textContent).toBe('Temperature');
      expect(options[2].textContent).toBe('Humidity');
      expect(options[3].textContent).toBe('Pressure');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      mockProperties.forEach((prop) => {
        expect(mockedFormatString).toHaveBeenCalledWith(prop);
      });
    });
  });

  describe('Values field', () => {
    it('passes correct options to values multiselect', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('multiselect-configuration.values');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Date');
      expect(options[1].textContent).toBe('Temperature');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVMultiSelect.mock.calls.find(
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
  });

  describe('Translation keys', () => {
    it('uses correct translation prefix', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith(expect.stringContaining('domains.plots'));
    });

    it('translates placeholders correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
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
      const valuesSelect = screen.getByTestId('multiselect-configuration.values');

      expect(categoriesSelect.querySelectorAll('option')).toHaveLength(0);
      expect(valuesSelect.querySelectorAll('option')).toHaveLength(0);
    });

    it('handles single property', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={['date']} />
          )}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      const options = categoriesSelect.querySelectorAll('option');

      expect(options).toHaveLength(1);
      expect(options[0].textContent).toBe('Date');
    });

    it('handles many properties', () => {
      const manyProps = Array.from({ length: 20 }, (_, i) => `metric${i}`);

      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={manyProps} />
          )}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      expect(categoriesSelect.querySelectorAll('option')).toHaveLength(20);
    });
  });

  describe('Field configuration', () => {
    it('applies fullWidth to both fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockedPVSelect.mock.calls[0][0].textFieldProps?.fullWidth).toBe(true);
      expect(mockedPVMultiSelect.mock.calls[0][0].textFieldProps?.fullWidth).toBe(true);
    });

    it('applies input-style className to both fields', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockedPVSelect.mock.calls[0][0].textFieldProps?.InputProps?.className).toBe(
        'input-style',
      );
      expect(mockedPVMultiSelect.mock.calls[0][0].textFieldProps?.InputProps?.className).toBe(
        'input-style',
      );
    });

    it('sets correct field names', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <TimeSeriesDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockedPVSelect.mock.calls[0][0].name).toBe('configuration.categories');
      expect(mockedPVMultiSelect.mock.calls[0][0].name).toBe('configuration.values');
    });
  });
});
