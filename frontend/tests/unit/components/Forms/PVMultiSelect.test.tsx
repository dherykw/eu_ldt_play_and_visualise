import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { Control, FieldValues, useForm } from 'react-hook-form';
import PVMultiSelect from '../../../../src/components/Forms/PVMultiSelect';

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm();
  return <>{children(methods)}</>;
}

const mockOptions = [
  { value: 'option1', label: 'Option 1' },
  { value: 'option2', label: 'Option 2' },
  { value: 'option3', label: 'Option 3' },
  { value: 'option4', label: 'Option 4' },
];

describe('PVMultiSelect Component', () => {
  it('renders the label', () => {
    const labelText = 'Test Label';
    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="test"
            control={control as Control<FieldValues>}
            label={labelText}
            options={mockOptions}
          />
        )}
      </TestWrapper>,
    );
    const labelElement = screen.getByLabelText(labelText);
    expect(labelElement).toBeInTheDocument();
  });

  it('allows selecting multiple options and returns array of values', async () => {
    const user = userEvent.setup();
    const name = 'testMultiSelect';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVMultiSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Multi Select"
              options={mockOptions}
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Multi Select' });
    await user.click(input);

    const option1Element = screen.getByRole('option', { name: mockOptions[0].label });
    await user.click(option1Element);

    await user.click(input);
    const option2Element = screen.getByRole('option', { name: mockOptions[1].label });
    await user.click(option2Element);

    expect(getValuesRef?.(name)).toEqual(['option1', 'option2']);
  });

  it('displays selected option as chip', async () => {
    const user = userEvent.setup();
    const labelText = 'Test Chips Display';

    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="testChips"
            control={control as Control<FieldValues>}
            label={labelText}
            options={mockOptions}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: labelText });
    await user.click(input);

    const optionElement = screen.getByRole('option', { name: mockOptions[0].label });
    await user.click(optionElement);

    expect(screen.getByText(mockOptions[0].label)).toBeInTheDocument();
  });

  it('removes option when chip delete button is clicked', async () => {
    const user = userEvent.setup();
    const name = 'testRemoveChip';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVMultiSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Remove Chip"
              options={mockOptions}
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Remove Chip' });
    await user.click(input);

    const optionElement = screen.getByRole('option', { name: mockOptions[0].label });
    await user.click(optionElement);

    const deleteButton = screen.getByTestId('CancelIcon');
    await user.click(deleteButton);

    expect(getValuesRef?.(name)).toEqual([]);
  });

  it('displays only maxChips number of chips and shows remaining count', async () => {
    const user = userEvent.setup();
    const maxChips = 2;

    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="testMaxChips"
            control={control as Control<FieldValues>}
            label="Test Max Chips"
            options={mockOptions}
            maxChips={maxChips}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Max Chips' });

    await user.click(input);
    const option1Element = screen.getByRole('option', { name: mockOptions[0].label });
    await user.click(option1Element);

    await user.click(input);
    const option2Element = screen.getByRole('option', { name: mockOptions[1].label });
    await user.click(option2Element);

    await user.click(input);
    const option3Element = screen.getByRole('option', { name: mockOptions[2].label });
    await user.click(option3Element);

    expect(screen.getByText(mockOptions[0].label)).toBeInTheDocument();
    expect(screen.getByText(mockOptions[1].label)).toBeInTheDocument();

    expect(screen.getByText('+1')).toBeInTheDocument();

    const chips = screen.queryAllByText(mockOptions[2].label);
    expect(chips.length).toBe(0);
  });

  it('displays only one chip by default (maxChips=1)', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="testDefaultMaxChips"
            control={control as Control<FieldValues>}
            label="Test Default Max Chips"
            options={mockOptions}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Default Max Chips' });

    await user.click(input);
    const option1Element = screen.getByRole('option', { name: mockOptions[0].label });
    await user.click(option1Element);

    await user.click(input);
    const option2Element = screen.getByRole('option', { name: mockOptions[1].label });
    await user.click(option2Element);

    expect(screen.getByText(mockOptions[0].label)).toBeInTheDocument();

    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('displays "common.noOptions" when options array is empty', async () => {
    const user = userEvent.setup();
    const labelText = 'Test Label Empty Options';

    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="emptyOptions"
            control={control as Control<FieldValues>}
            label={labelText}
            options={[]}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: labelText });
    await user.click(input);

    expect(screen.getByText('common.noOptions')).toBeInTheDocument();
  });

  it('shows error message when field has validation error', () => {
    const errorMessage = 'This field is required';

    render(
      <TestWrapper>
        {({ control, setError }) => {
          React.useEffect(() => {
            setError('testError', { message: errorMessage });
          }, [setError]);

          return (
            <PVMultiSelect
              name="testError"
              control={control as Control<FieldValues>}
              label="Test Error"
              options={mockOptions}
            />
          );
        }}
      </TestWrapper>,
    );

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('is disabled when autocompleteProps.disabled is true', () => {
    const labelText = 'Test Disabled';

    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="testDisabled"
            control={control as Control<FieldValues>}
            label={labelText}
            options={mockOptions}
            autocompleteProps={{ disabled: true }}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: labelText });
    expect(input).toBeDisabled();
  });

  it('applies custom textFieldProps correctly', () => {
    const labelText = 'Test Custom Props';
    const placeholder = 'Select options';

    render(
      <TestWrapper>
        {({ control }) => (
          <PVMultiSelect
            name="testCustomProps"
            control={control as Control<FieldValues>}
            label={labelText}
            options={mockOptions}
            textFieldProps={{
              placeholder,
              fullWidth: true,
            }}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: labelText });
    expect(input).toHaveAttribute('placeholder', placeholder);
  });

  it('maintains correct value count when removing multiple chips', async () => {
    const user = userEvent.setup();
    const name = 'testMultipleRemove';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVMultiSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Multiple Remove"
              options={mockOptions}
              maxChips={3}
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Multiple Remove' });

    await user.click(input);
    await user.click(screen.getByRole('option', { name: mockOptions[0].label }));

    await user.click(input);
    await user.click(screen.getByRole('option', { name: mockOptions[1].label }));

    await user.click(input);
    await user.click(screen.getByRole('option', { name: mockOptions[2].label }));

    expect(getValuesRef?.(name)).toEqual(['option1', 'option2', 'option3']);

    const deleteButtons = screen.getAllByTestId('CancelIcon');
    await user.click(deleteButtons[0]);

    expect(getValuesRef?.(name)).toEqual(['option2', 'option3']);
  });
});
