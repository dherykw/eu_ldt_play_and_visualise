import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Control, FieldValues, useForm } from 'react-hook-form';
import PVDataSelect from '../../../src/components/PVDataSelect/PVDataSelect';
import * as useListModule from '../../../src/hooks/useList';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import { IApiService } from '../../../src/services/api/IApiService';

const mockData = [
  { id: 1, name: 'Option 1', category: 'A' },
  { id: 2, name: 'Option 2', category: 'B' },
];

jest.mock('../../../src/services/api/FetchApiService');
jest.spyOn(useListModule, 'default').mockReturnValue({
  data: mockData,
  loading: false,
  error: null,
  setTrigger: jest.fn(),
  getAll(): Promise<void> {
    throw new Error('Function not implemented.');
  },
});

// Mock ApiService
const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
};

// Test wrapper to provide form context and ApiServiceContext
interface TestWrapperProps {
  children: (methods: ReturnType<typeof useForm>) => React.ReactNode;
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
      expect(getValuesRef && getValuesRef(name)).toEqual([mockData[0]]);
    });
  });
});
