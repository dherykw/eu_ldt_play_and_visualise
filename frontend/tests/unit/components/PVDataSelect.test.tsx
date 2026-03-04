// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Control, FieldValues, useForm } from 'react-hook-form';
import PVDataSelect from '../../../src/components/PVDataSelect/PVDataSelect';
import { IFilterOperator } from '../../../src/config/interfaces';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import * as useListModule from '../../../src/hooks/useList';
import { CustomError, IApiService } from '../../../src/services/api/IApiService';

const mockData = [
  { id: 1, name: 'Option 1', category: 'A' },
  { id: 2, name: 'Option 2', category: 'B' },
];

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm();
  return (
    <ApiServiceContext.Provider value={mockApiService}>
      {children(methods)}
    </ApiServiceContext.Provider>
  );
}

describe('PVDataSelect Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const mockGetAll = jest.fn().mockResolvedValue(mockData);
    jest.spyOn(useListModule, 'default').mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: jest.fn(),
      getAll: mockGetAll,
    });
  });

  it('renders the label', () => {
    const labelText = 'Test Label';
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label={labelText}
            DOMAIN="TEST_DOMAIN"
          />
        )}
      </TestWrapper>,
    );
    const labelElement = screen.getByLabelText(labelText);
    expect(labelElement).toBeInTheDocument();
  });

  it('returns the selected option to the form', async () => {
    const user = userEvent.setup();
    const name = 'testField';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVDataSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Label"
              DOMAIN="TEST_DOMAIN"
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    const optionToSelect = mockData[0];
    await waitFor(() => {
      const optionElement = screen.getByRole('option', { name: optionToSelect.name });
      user.click(optionElement);
    });

    await waitFor(() => {
      expect(getValuesRef?.(name)).toEqual([mockData[0].id]);
    });
  });

  it('displays initial data correctly when valueKey is "id"', async () => {
    const initialSelectedIds = [mockData[0].id];
    const name = 'testField';

    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name={name}
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            defaultValue={initialSelectedIds}
          />
        )}
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByText(mockData[0].name)).toBeInTheDocument();
    });
  });

  it('returns the selected option ID to the form when valueKey is "id"', async () => {
    const user = userEvent.setup();
    const name = 'testField';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVDataSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Label"
              DOMAIN="TEST_DOMAIN"
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    const optionToSelect = mockData[1];
    await waitFor(() => {
      const optionElement = screen.getByRole('option', { name: optionToSelect.name });
      user.click(optionElement);
    });

    await waitFor(() => {
      expect(getValuesRef?.(name)).toEqual([mockData[1].id]);
    });
  });

  it('handles custom valueKey correctly', async () => {
    const user = userEvent.setup();
    const name = 'testField';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVDataSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Label"
              DOMAIN="TEST_DOMAIN"
              valueKey="category"
              getOptionLabelKey="name"
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    const optionToSelect = mockData[0];
    await waitFor(() => {
      const optionElement = screen.getByRole('option', { name: optionToSelect.name });
      user.click(optionElement);
    });

    await waitFor(() => {
      expect(getValuesRef?.(name)).toEqual([mockData[0].category]);
    });
  });

  it('disables the component and shows error when useList returns an error', async () => {
    jest.spyOn(useListModule, 'default').mockReturnValue({
      data: [],
      loading: false,
      error: new CustomError('Failed to fetch data', 'FETCH_ERROR'),
      setTrigger: jest.fn(),
      getAll: jest.fn().mockResolvedValue([]),
    });

    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            disabled={false}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await waitFor(() => {
      expect(input).toBeDisabled();
      expect(screen.getByText('Failed to fetch data')).toBeInTheDocument();
    });
  });

  it('shows loading indicator when data is loading', () => {
    jest.spyOn(useListModule, 'default').mockReturnValue({
      data: [],
      loading: true,
      error: null,
      setTrigger: jest.fn(),
      getAll: jest.fn().mockResolvedValue([]),
    });

    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
          />
        )}
      </TestWrapper>,
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('displays placeholder text when provided', () => {
    const placeholderText = 'Select an option...';
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            placeholder={placeholderText}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByPlaceholderText(placeholderText)).toBeInTheDocument();
  });

  it('uses getOptionLabelKey to display option labels', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            getOptionLabelKey="category"
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);
    await waitFor(() => {
      expect(screen.getByRole('option', { name: mockData[0].category })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: mockData[1].category })).toBeInTheDocument();
    });
  });

  it('displays "common.allSelected" when all options are selected', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            defaultValue={[mockData[0].id, mockData[1].id]}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    await waitFor(() => {
      expect(screen.getByText('common.allSelected')).toBeInTheDocument();
    });
  });

  it('displays "common.noOptions" when no options are available', async () => {
    jest.spyOn(useListModule, 'default').mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: jest.fn(),
      getAll: jest.fn().mockResolvedValue([]),
    });

    const user = userEvent.setup();
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    await waitFor(() => {
      expect(screen.getByText('common.noOptions')).toBeInTheDocument();
    });
  });

  it('displays custom noDataMessage when no options are available and message is provided', async () => {
    jest.spyOn(useListModule, 'default').mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: jest.fn(),
      getAll: jest.fn().mockResolvedValue([]),
    });

    const customNoDataMessage = 'No additional data layers available';
    const user = userEvent.setup();
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            noDataMessage={customNoDataMessage}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    await waitFor(() => {
      expect(screen.getByText(customNoDataMessage)).toBeInTheDocument();
    });
  });

  it('displays initial data correctly when multiple is true and defaultValue contains objects', async () => {
    const initialSelectedObjects = [mockData[0]];
    const name = 'testField';

    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name={name}
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            defaultValue={initialSelectedObjects.map((obj) => obj.id)}
            multiple
          />
        )}
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByText(mockData[0].name)).toBeInTheDocument();
    });
  });

  it('handles single selection correctly with defaultValue and updates form value', async () => {
    const user = userEvent.setup();
    const name = 'testField';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVDataSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Label"
              DOMAIN="TEST_DOMAIN"
              defaultValue={mockData[0].id}
              multiple={false}
            />
          );
        }}
      </TestWrapper>,
    );

    // Check initial value
    await waitFor(() => {
      expect(screen.getByDisplayValue(mockData[0].name)).toBeInTheDocument();
      expect(getValuesRef?.(name)).toEqual(mockData[0].id);
    });

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    await user.click(input);

    const optionToSelect = mockData[1];
    await waitFor(() => {
      const optionElement = screen.getByRole('option', { name: optionToSelect.name });
      user.click(optionElement);
    });

    await waitFor(() => {
      expect(screen.getByDisplayValue(mockData[1].name)).toBeInTheDocument();
      expect(getValuesRef?.(name)).toEqual(mockData[1].id);
    });
  });

  it('handles isOptionEqualToValue with null value gracefully', async () => {
    const name = 'testField';
    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name={name}
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            multiple={false}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label' });
    expect(input).toBeInTheDocument();
  });

  it('passes filters prop to useList hook', async () => {
    const mockGetAll = jest.fn().mockResolvedValue(mockData);
    jest.spyOn(useListModule, 'default').mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: jest.fn(),
      getAll: mockGetAll,
    });

    const testFilters = [{ field: 'type', op: IFilterOperator.NE, value: 'BASE' }];

    render(
      <TestWrapper>
        {({ control }) => (
          <PVDataSelect
            name="testField"
            control={control as Control<FieldValues>}
            label="Test Label"
            DOMAIN="TEST_DOMAIN"
            filters={testFilters}
          />
        )}
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(useListModule.default).toHaveBeenCalledWith(mockApiService, 'TEST_DOMAIN', {
        filters: testFilters,
        select: true,
        page: 1,
        pageSize: 10,
      });
    });
  });
});
