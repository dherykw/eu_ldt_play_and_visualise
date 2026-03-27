// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import PropertyFieldPair from '../../../../../src/pages/Plots/utils/PropertyFieldPair';

interface MockOption {
  label: string;
  value: string;
}

interface MockSelectProps {
  name: string;
  label: string;
  options: MockOption[];
  rules?: { required?: string };
  multiple?: boolean;
  maxChips?: number;
}

jest.mock('../../../../../src/components/Forms/PVSelect', () => ({
  __esModule: true,
  default: jest.fn(({ name, label, options, rules, multiple, maxChips }: MockSelectProps) => (
    <div data-testid={`pv-select-${name}`}>
      <label htmlFor={`select-${name}`}>{label}</label>
      <select
        data-testid={`select-${name}`}
        id={`select-${name}`}
        multiple={multiple}
        data-multiple={multiple ? 'true' : 'false'}
        data-maxchips={maxChips}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {rules?.required && <span data-testid={`required-${name}`}>Required</span>}
    </div>
  )),
}));

// Mock formatString
jest.mock('../../../../../src/utils/formatString', () => ({
  __esModule: true,
  default: jest.fn((str: string) => str.replaceAll('_', ' ').toUpperCase()),
}));

interface TestFormData {
  categories: string;
  values: string[];
}

function TestWrapper({
  categoryOptions,
  valueOptions,
}: {
  readonly categoryOptions: string[];
  readonly valueOptions?: string[];
}) {
  const { control } = useForm<TestFormData>({
    defaultValues: {
      categories: '',
      values: [],
    },
  });

  const mockT = (key: string) => key;

  return (
    <PropertyFieldPair
      control={control}
      t={mockT}
      categoryOptions={categoryOptions}
      valueOptions={valueOptions ?? categoryOptions}
      translationPrefix="domains.plots"
      categoriesFieldName="categories"
      valuesFieldName="values"
    />
  );
}

describe('PropertyFieldPair Component', () => {
  it('should render without crashing', () => {
    const properties = ['property1', 'property2', 'property3'];

    render(<TestWrapper categoryOptions={properties} />);

    expect(screen.getByTestId('pv-select-categories')).toBeInTheDocument();
    expect(screen.getByTestId('pv-select-values')).toBeInTheDocument();
  });

  it('should render categories field (PVSelect) with correct props', () => {
    const properties = ['building_id', 'cost', 'initial_co2'];

    render(<TestWrapper categoryOptions={properties} />);

    const selectElement = screen.getByTestId('pv-select-categories');
    expect(selectElement).toBeInTheDocument();
    expect(screen.getByText('domains.plots.fields.categories *')).toBeInTheDocument();
    expect(screen.getByTestId('required-categories')).toBeInTheDocument();
  });

  it('should render values field (PVSelect multiple) with correct props', () => {
    const properties = ['building_id', 'cost', 'initial_co2'];

    render(<TestWrapper categoryOptions={properties} />);

    const multiSelectElement = screen.getByTestId('pv-select-values');
    expect(multiSelectElement).toBeInTheDocument();
    expect(screen.getByText('domains.plots.fields.values *')).toBeInTheDocument();
    expect(screen.getByTestId('required-values')).toBeInTheDocument();
  });

  it('should render categories field in single select mode', () => {
    const properties = ['property1'];

    render(<TestWrapper categoryOptions={properties} />);

    const categoriesSelect = screen.getByTestId('select-categories');
    expect(categoriesSelect).toHaveAttribute('data-multiple', 'false');
  });

  it('should render values field in multiple select mode', () => {
    const properties = ['property1'];

    render(<TestWrapper categoryOptions={properties} />);

    const valuesSelect = screen.getByTestId('select-values');
    expect(valuesSelect).toHaveAttribute('data-multiple', 'true');
  });

  it('should render values field with maxChips=1', () => {
    const properties = ['property1'];

    render(<TestWrapper categoryOptions={properties} />);

    const valuesSelect = screen.getByTestId('select-values');
    expect(valuesSelect).toHaveAttribute('data-maxchips', '1');
  });

  it('should format properties correctly as options', () => {
    const properties = ['building_id', 'cost', 'initial_co2'];

    render(<TestWrapper categoryOptions={properties} />);

    const selectElement = screen.getByTestId('select-categories');
    const options = Array.from(selectElement.querySelectorAll('option'));

    expect(options).toHaveLength(3);
    expect(options[0]).toHaveTextContent('BUILDING ID');
    expect(options[1]).toHaveTextContent('COST');
    expect(options[2]).toHaveTextContent('INITIAL CO2');
  });

  it('should render with empty properties array', () => {
    const properties: string[] = [];

    render(<TestWrapper categoryOptions={properties} />);

    const selectElement = screen.getByTestId('select-categories');
    const options = Array.from(selectElement.querySelectorAll('option'));

    expect(options).toHaveLength(0);
  });

  it('should render both fields side by side', () => {
    const properties = ['property1', 'property2'];

    const { container } = render(<TestWrapper categoryOptions={properties} />);

    const boxContainer = container.querySelector('.MuiBox-root');
    expect(boxContainer).toBeInTheDocument();
  });

  it('should pass correct field names to components', () => {
    const properties = ['property1'];

    render(<TestWrapper categoryOptions={properties} />);

    expect(screen.getByTestId('pv-select-categories')).toBeInTheDocument();
    expect(screen.getByTestId('pv-select-values')).toBeInTheDocument();
  });

  it('should handle properties with special characters', () => {
    const properties = ['property_with_underscore', 'property-with-dash', 'property.with.dot'];

    render(<TestWrapper categoryOptions={properties} />);

    const selectElement = screen.getByTestId('select-categories');
    const options = Array.from(selectElement.querySelectorAll('option'));

    expect(options).toHaveLength(3);
    expect(options[0]).toHaveValue('property_with_underscore');
    expect(options[1]).toHaveValue('property-with-dash');
    expect(options[2]).toHaveValue('property.with.dot');
  });

  it('should render with large number of properties', () => {
    const properties = Array.from({ length: 50 }, (_, i) => `property_${i}`);

    render(<TestWrapper categoryOptions={properties} />);

    const selectElement = screen.getByTestId('select-categories');
    const options = Array.from(selectElement.querySelectorAll('option'));

    expect(options).toHaveLength(50);
  });

  it('should apply translation prefix correctly', () => {
    const properties = ['property1'];

    render(<TestWrapper categoryOptions={properties} />);

    expect(screen.getByText('domains.plots.fields.categories *')).toBeInTheDocument();
    expect(screen.getByText('domains.plots.fields.values *')).toBeInTheDocument();
  });

  it('should pass same options to both fields', () => {
    const properties = ['property1', 'property2'];

    render(<TestWrapper categoryOptions={properties} />);

    const categoriesOptions = Array.from(
      screen.getByTestId('select-categories').querySelectorAll('option'),
    );
    const valuesOptions = Array.from(
      screen.getByTestId('select-values').querySelectorAll('option'),
    );

    expect(categoriesOptions).toHaveLength(valuesOptions.length);
    expect(categoriesOptions[0].textContent).toBe(valuesOptions[0].textContent);
  });

  it('should exclude the selected category from values options', () => {
    function WrapperWithCategory({ categoryOptions }: { readonly categoryOptions: string[] }) {
      const { control } = useForm<TestFormData>({
        defaultValues: { categories: 'property1', values: [] },
      });
      return (
        <PropertyFieldPair
          control={control}
          t={(key: string) => key}
          categoryOptions={categoryOptions}
          valueOptions={categoryOptions}
          translationPrefix="domains.plots"
          categoriesFieldName="categories"
          valuesFieldName="values"
        />
      );
    }

    const properties = ['property1', 'property2', 'property3'];
    render(<WrapperWithCategory categoryOptions={properties} />);

    const valuesOptions = Array.from(
      screen.getByTestId('select-values').querySelectorAll('option'),
    );

    expect(valuesOptions).toHaveLength(2);
    expect(valuesOptions.map((o) => o.getAttribute('value'))).not.toContain('property1');
  });
});
