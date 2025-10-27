import { render, screen } from '@testing-library/react';
import React from 'react';
import { useForm } from 'react-hook-form';
import PVMultiSelect from '../../../../../src/components/Forms/PVMultiSelect';
import PVSelect from '../../../../../src/components/Forms/PVSelect';
import { PlotsFormData } from '../../../../../src/models/plots.model';
import BarDiagramForm from '../../../../../src/pages/Plots/utils/barDiagram/BarDiagramForm';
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

describe('BarDiagramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['energy', 'cost', 'category', 'region'];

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
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.categories')).toBeInTheDocument();
      expect(screen.getByTestId('pv-multiselect-configuration.values')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.barStyle')).toBeInTheDocument();
    });

    it('renders categories field with correct label', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(mockT).toHaveBeenCalledWith('domains.plots.fields.categories');
    });
  });

  describe('Categories field', () => {
    it('passes correct options to categories select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.categories');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Energy');
    });

    it('passes required validation rule', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      // Filtrar la llamada específica para configuration.categories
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
  });

  describe('Properties handling', () => {
    it('formats property names correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      mockProperties.forEach((prop) => {
        expect(mockedFormatString).toHaveBeenCalledWith(prop);
      });
    });

    it('handles empty properties array', () => {
      render(
        <TestWrapper>
          {({ control }) => <BarDiagramForm control={control} t={mockT} properties={[]} />}
        </TestWrapper>,
      );

      const categoriesSelect = screen.getByTestId('select-configuration.categories');
      expect(categoriesSelect.querySelectorAll('option')).toHaveLength(0);
    });
  });
});
