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
import PieDiagramForm from '../../../../../src/pages/Plots/utils/pieChart/PieDiagramForm';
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

describe('PieDiagramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['category', 'sales', 'region', 'revenue'];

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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.categories');
    });

    it('renders values field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.categories');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Category');
      expect(options[1].textContent).toBe('Sales');
      expect(options[2].textContent).toBe('Region');
      expect(options[3].textContent).toBe('Revenue');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      mockProperties.forEach((prop) => {
        expect(mockedFormatString).toHaveBeenCalledWith(prop);
      });
    });
  });

  describe('Values field', () => {
    it('passes correct options to values select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Category');
      expect(options[1].textContent).toBe('Sales');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
  });

  describe('Translation keys', () => {
    it('uses correct translation prefix', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith(expect.stringContaining('domains.plots'));
    });

    it('translates placeholders correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
          {({ control }) => <PieDiagramForm control={control} t={mockT} properties={[]} />}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      const valuesSelect = screen.getByTestId('select-configuration.values');

      expect(categoriesSelect.querySelectorAll('option')).toHaveLength(0);
      expect(valuesSelect.querySelectorAll('option')).toHaveLength(0);
    });

    it('handles single property', () => {
      render(
        <TestWrapper>
          {({ control }) => <PieDiagramForm control={control} t={mockT} properties={['sales']} />}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      const options = categoriesSelect.querySelectorAll('option');

      expect(options).toHaveLength(1);
      expect(options[0].textContent).toBe('Sales');
    });

    it('handles many properties', () => {
      const manyProps = Array.from({ length: 20 }, (_, i) => `property${i}`);

      render(
        <TestWrapper>
          {({ control }) => <PieDiagramForm control={control} t={mockT} properties={manyProps} />}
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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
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
            <PieDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const fieldNames = mockedPVSelect.mock.calls.map((call) => call[0].name);
      expect(fieldNames).toContain('configuration.categories');
      expect(fieldNames).toContain('configuration.values');
    });
  });

  describe('Filtering', () => {
    it('excludes the selected category from values options', () => {
      function WrapperWithCategory() {
        const { control } = useForm<PlotsFormData>({
          defaultValues: { configuration: { categories: 'category' } },
        });
        return <PieDiagramForm control={control} t={mockT} properties={mockProperties} />;
      }

      render(<WrapperWithCategory />);

      const valuesOptions = Array.from(
        screen.getByTestId('select-configuration.values').querySelectorAll('option'),
      );

      expect(valuesOptions).toHaveLength(mockProperties.length - 1);
      expect(valuesOptions.map((o) => o.getAttribute('value'))).not.toContain('category');
    });

    it('excludes the selected value from categories options', () => {
      function WrapperWithValue() {
        const { control } = useForm<PlotsFormData>({
          defaultValues: { configuration: { values: 'sales' } },
        });
        return <PieDiagramForm control={control} t={mockT} properties={mockProperties} />;
      }

      render(<WrapperWithValue />);

      const categoriesOptions = Array.from(
        screen.getByTestId('select-configuration.categories').querySelectorAll('option'),
      );

      expect(categoriesOptions).toHaveLength(mockProperties.length - 1);
      expect(categoriesOptions.map((o) => o.getAttribute('value'))).not.toContain('sales');
    });

    it('both selects exclude each other when both have a selected value', () => {
      function WrapperWithBoth() {
        const { control } = useForm<PlotsFormData>({
          defaultValues: { configuration: { categories: 'region', values: 'revenue' } },
        });
        return <PieDiagramForm control={control} t={mockT} properties={mockProperties} />;
      }

      render(<WrapperWithBoth />);

      const categoriesOptions = Array.from(
        screen.getByTestId('select-configuration.categories').querySelectorAll('option'),
      );
      const valuesOptions = Array.from(
        screen.getByTestId('select-configuration.values').querySelectorAll('option'),
      );

      expect(categoriesOptions.map((o) => o.getAttribute('value'))).not.toContain('revenue');
      expect(valuesOptions.map((o) => o.getAttribute('value'))).not.toContain('region');
    });
  });
});
