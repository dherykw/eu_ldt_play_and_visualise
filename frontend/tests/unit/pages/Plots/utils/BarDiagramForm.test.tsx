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
import BarDiagramForm from '../../../../../src/pages/Plots/utils/barDiagram/BarDiagramForm';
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

describe('BarDiagramForm', () => {
  const mockT = jest.fn((key: string) => key);
  const mockProperties = ['energy', 'cost', 'category', 'region'];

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
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      expect(screen.getByTestId('pv-select-configuration.categories')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.values')).toBeInTheDocument();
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

    it('renders values field in multiple mode', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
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

    it('renders categories field in single select mode', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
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
    it('renders values field with multiple prop', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall).toBeDefined();
      expect(valuesCall?.[0].multiple).toBe(true);
    });

    it('passes maxChips prop to values field', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall).toBeDefined();
      // Type assertion para acceder a maxChips
      expect((valuesCall?.[0] as { maxChips?: number }).maxChips).toBe(1);
    });

    it('passes correct options to values select', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.values');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(4);
      expect(options[0].textContent).toBe('Energy');
    });

    it('passes required validation rule to values field', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const valuesCall = mockedPVSelect.mock.calls.find(
        (call) => call[0].name === 'configuration.values',
      );

      expect(valuesCall?.[0]).toMatchObject({
        name: 'configuration.values',
        rules: {
          required: 'common.required_field',
        },
      });
    });
  });

  describe('Bar Style field', () => {
    it('renders bar style options correctly', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      const select = screen.getByTestId('select-configuration.barStyle');
      const options = select.querySelectorAll('option');

      expect(options).toHaveLength(2);
      expect(options[0].value).toBe('VERTICAL');
      expect(options[1].value).toBe('HORIZONTAL');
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

  describe('Component structure', () => {
    it('renders PropertyFieldPair with correct props', () => {
      render(
        <TestWrapper>
          {({ control }) => (
            <BarDiagramForm control={control} t={mockT} properties={mockProperties} />
          )}
        </TestWrapper>,
      );

      // Verify both categories and values fields exist (they're in PropertyFieldPair)
      expect(screen.getByTestId('pv-select-configuration.categories')).toBeInTheDocument();
      expect(screen.getByTestId('pv-select-configuration.values')).toBeInTheDocument();
    });
  });
});
