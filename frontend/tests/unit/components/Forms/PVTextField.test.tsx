// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, Path } from 'react-hook-form';
import PVTextField from '../../../../src/components/Forms/PVTextField';

interface TestFormValues {
  testField: string;
  colorField: string | undefined;
  passwordField: string;
  numberField: number;
}

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<TestFormValues>>) => React.ReactNode;
  readonly defaultValues: TestFormValues;
}

function TestWrapper({ children, defaultValues }: TestWrapperProps) {
  const methods = useForm<TestFormValues>({ defaultValues });
  return <>{children(methods)}</>;
}

describe('PVTextField Component', () => {
  const defaultFormValues: TestFormValues = {
    testField: '',
    colorField: '',
    passwordField: '',
    numberField: 0,
  };

  it('renders the label correctly', () => {
    const labelText = 'Test Label';
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => <PVTextField name="testField" control={control} label={labelText} />}
      </TestWrapper>,
    );
    const labelElement = screen.getByLabelText(labelText);
    expect(labelElement).toBeInTheDocument();
  });

  it('renders with a default value', () => {
    const defaultValue = 'Initial Value';
    render(
      <TestWrapper
        defaultValues={{
          ...defaultFormValues,
          testField: defaultValue,
        }}
      >
        {({ control }) => (
          <PVTextField
            name="testField"
            control={control}
            label="Test Label"
            defVal={defaultValue}
          />
        )}
      </TestWrapper>,
    );
    const inputElement = screen.getByLabelText('Test Label');
    expect(inputElement).toHaveValue(defaultValue);
  });

  it('updates the form value on user input', async () => {
    const user = userEvent.setup();
    const name = 'testField';
    let getValuesRef: ((name: Path<TestFormValues>) => unknown) | undefined;

    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return <PVTextField name={name} control={control} label="Input Field" />;
        }}
      </TestWrapper>,
    );

    const input = screen.getByLabelText('Input Field');
    await user.type(input, 'New Value');

    expect(input).toHaveValue('New Value');
    expect(getValuesRef?.(name)).toBe('New Value');
  });

  it('calls the optional onChange prop on user input', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => (
          <PVTextField
            name="testField"
            control={control}
            label="Input Field"
            onChange={handleChange}
          />
        )}
      </TestWrapper>,
    );

    const input = screen.getByLabelText('Input Field');
    await user.type(input, 'a');

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(expect.any(Object));
  });

  it('displays an error message when validation fails', async () => {
    const user = userEvent.setup();
    const errorMessage = 'This field is required';
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control, handleSubmit }) => (
          <form onSubmit={handleSubmit(() => {})}>
            <PVTextField
              name="testField"
              control={control}
              label="Required Field"
              rules={{ required: errorMessage }}
            />
            <button type="submit">Submit</button>
          </form>
        )}
      </TestWrapper>,
    );

    const submitButton = screen.getByRole('button', { name: 'Submit' });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('clears the error message when validation passes after correction', async () => {
    const user = userEvent.setup();
    const errorMessage = 'This field is required';
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control, handleSubmit }) => (
          <form onSubmit={handleSubmit(() => {})}>
            <PVTextField
              name="testField"
              control={control}
              label="Required Field"
              rules={{ required: errorMessage }}
            />
            <button type="submit">Submit</button>
          </form>
        )}
      </TestWrapper>,
    );

    const input = screen.getByLabelText('Required Field');
    const submitButton = screen.getByRole('button', { name: 'Submit' });

    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    await user.type(input, 'Valid Input');

    await waitFor(() => {
      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    });
  });

  it('handles type="color" correctly, passing undefined for empty string values', async () => {
    const name = 'colorField';
    let getValuesRef: ((name: Path<TestFormValues>) => unknown) | undefined;

    render(
      <TestWrapper defaultValues={{ ...defaultFormValues, colorField: '#000000' }}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return <PVTextField name={name} control={control} label="Color Picker" type="color" />;
        }}
      </TestWrapper>,
    );

    const input = screen.getByLabelText('Color Picker');
    expect(input).toHaveValue('#000000');

    fireEvent.change(input, { target: { value: '#FF0000' } });
    expect(input).toHaveValue('#ff0000');
    expect(getValuesRef?.(name)).toBe('#ff0000');

    fireEvent.change(input, { target: { value: '' } });
    expect(input).toHaveValue('#000000');
    expect(getValuesRef?.(name)).toBe('#000000');
  });

  it('renders as disabled when muiProps.disabled is true', () => {
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => (
          <PVTextField
            name="testField"
            control={control}
            label="Disabled Field"
            muiProps={{ disabled: true }}
          />
        )}
      </TestWrapper>,
    );
    const inputElement = screen.getByLabelText('Disabled Field');
    expect(inputElement).toBeDisabled();
  });

  it('renders as multiline when muiProps.multiline is true', () => {
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => (
          <PVTextField
            name="testField"
            control={control}
            label="Multiline Field"
            muiProps={{ multiline: true, rows: 4 }}
          />
        )}
      </TestWrapper>,
    );
    const textareaElement = screen.getByLabelText('Multiline Field');
    expect(textareaElement.tagName).toBe('TEXTAREA');
    expect(textareaElement).toHaveAttribute('rows', '4');
  });

  it('renders with different input types', () => {
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => (
          <>
            <PVTextField name="passwordField" control={control} label="Password" type="password" />
            <PVTextField name="numberField" control={control} label="Number" type="number" />
          </>
        )}
      </TestWrapper>,
    );

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const numberInput = screen.getByLabelText('Number');
    expect(numberInput).toHaveAttribute('type', 'number');
  });

  describe('validateSpecialCharacters prop', () => {
    it('validates special characters correctly', async () => {
      const user = userEvent.setup();
      const mockValidator = jest.fn().mockResolvedValue('Custom error');
      const onSubmit = jest.fn();

      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control, handleSubmit }) => (
            <form onSubmit={handleSubmit(onSubmit)}>
              <PVTextField
                name="testField"
                control={control}
                label="Test Field"
                validateSpecialCharacters
                rules={{ validate: mockValidator }}
              />
              <button type="submit">Submit</button>
            </form>
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Test Field');
      const submitButton = screen.getByRole('button', { name: 'Submit' });

      await user.type(input, 'Invalid@#$');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('common.invalid_characters')).toBeInTheDocument();
        expect(mockValidator).not.toHaveBeenCalled();
      });

      await user.clear(input);
      await user.type(input, 'ValidName');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockValidator).toHaveBeenCalled();
        expect(screen.getByText('Custom error')).toBeInTheDocument();
      });
    });

    it('executes object-based validators after special character validation', async () => {
      const user = userEvent.setup();
      const mockValidator1 = jest.fn().mockResolvedValue(true);
      const mockValidator2 = jest.fn().mockResolvedValue('Validator 2 error');
      const onSubmit = jest.fn();

      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control, handleSubmit }) => (
            <form onSubmit={handleSubmit(onSubmit)}>
              <PVTextField
                name="testField"
                control={control}
                label="Test Field"
                validateSpecialCharacters
                rules={{
                  validate: {
                    validator1: mockValidator1,
                    validator2: mockValidator2,
                  },
                }}
              />
              <button type="submit">Submit</button>
            </form>
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Test Field');
      await user.type(input, 'ValidName');

      const submitButton = screen.getByRole('button', { name: 'Submit' });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockValidator1).toHaveBeenCalled();
        expect(mockValidator2).toHaveBeenCalled();
        expect(screen.getByText('Validator 2 error')).toBeInTheDocument();
      });
    });

    it('handles null, undefined, and empty values correctly', async () => {
      const user = userEvent.setup();
      const onSubmit = jest.fn();

      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control, handleSubmit }) => (
            <form onSubmit={handleSubmit(onSubmit)}>
              <PVTextField
                name="testField"
                control={control}
                label="Test Field"
                validateSpecialCharacters
              />
              <button type="submit">Submit</button>
            </form>
          )}
        </TestWrapper>,
      );

      const submitButton = screen.getByRole('button', { name: 'Submit' });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.queryByText('common.invalid_characters')).not.toBeInTheDocument();
      });
    });

    it('handles color type with empty and non-empty values', () => {
      const mockOnChange = jest.fn();

      render(
        <TestWrapper defaultValues={{ ...defaultFormValues, colorField: '#FF0000' }}>
          {({ control }) => (
            <PVTextField
              name="colorField"
              control={control}
              label="Color Field"
              type="color"
              onChange={mockOnChange}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText<HTMLInputElement>('Color Field');
      expect(input.value).toBe('#ff0000');

      fireEvent.change(input, { target: { value: '' } });
      expect(mockOnChange).toHaveBeenCalled();
      expect(input.value).toBe('#000000');

      fireEvent.change(input, { target: { value: '#00ff00' } });
      expect(input.value).toBe('#00ff00');
    });
  });
});
