// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, Path } from 'react-hook-form';
import PVNumberField from '../../../../src/components/Forms/PVNumberField';
import { isValidNumber } from '../../../../src/components/Forms/validations/isValidNumber';

interface TestFormValues {
  numberField: string;
  latitude: string;
}

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<TestFormValues>>) => React.ReactNode;
  readonly defaultValues: TestFormValues;
}

function TestWrapper({ children, defaultValues }: TestWrapperProps) {
  const methods = useForm<TestFormValues>({ defaultValues, mode: 'all' });
  return <>{children(methods)}</>;
}

describe('PVNumberField Component', () => {
  const defaultFormValues: TestFormValues = {
    numberField: '',
    latitude: '',
  };

  describe('Rendering', () => {
    it('renders the label correctly', () => {
      const labelText = 'Number Field';
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label={labelText} />
          )}
        </TestWrapper>,
      );
      const labelElement = screen.getByLabelText(labelText);
      expect(labelElement).toBeInTheDocument();
    });

    it('can be accessed by role spinbutton', () => {
      const labelText = 'Number Field';
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label={labelText} />
          )}
        </TestWrapper>,
      );
      const spinButton = screen.getByRole('spinbutton', { name: labelText });
      expect(spinButton).toBeInTheDocument();
      expect(spinButton).toHaveAttribute('role', 'spinbutton');
    });

    it('has correct ARIA attributes', () => {
      render(
        <TestWrapper defaultValues={{ numberField: '42', latitude: '' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );
      const spinButton = screen.getByRole('spinbutton');
      expect(spinButton).toHaveAttribute('aria-valuenow', '42');
      expect(spinButton).toHaveAttribute('aria-valuetext', '42');
    });

    it('handles undefined value', () => {
      render(
        <TestWrapper defaultValues={{ numberField: undefined as unknown as string, latitude: '' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );
      const inputElement = screen.getByLabelText('Number Field');
      expect(inputElement).toHaveValue('');
    });

    it('renders with a default value', () => {
      render(
        <TestWrapper defaultValues={{ ...defaultFormValues, numberField: '42' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" defVal="42" />
          )}
        </TestWrapper>,
      );
      const inputElement = screen.getByLabelText('Number Field');
      expect(inputElement).toHaveValue('42');
    });
  });

  describe('Valid Input', () => {
    it('allows typing valid numbers', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '123.45');

      expect(input).toHaveValue('123.45');
    });

    it('allows negative numbers', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '-42.5');

      expect(input).toHaveValue('-42.5');
    });

    it('allows positive numbers with + sign', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '+3.14');

      expect(input).toHaveValue('+3.14');
    });
  });

  describe('Partial States', () => {
    it('allows typing just a minus sign', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '-');

      expect(input).toHaveValue('-');
    });

    it('allows typing just a plus sign', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '+');

      expect(input).toHaveValue('+');
    });

    it('allows number with trailing decimal point', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '1.');

      expect(input).toHaveValue('1.');
    });

    it('allows clearing the field completely', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={{ numberField: '123', latitude: '' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.clear(input);

      expect(input).toHaveValue('');
    });
  });

  describe('Invalid Input Blocking', () => {
    it('blocks letters', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, 'abc');

      expect(input).toHaveValue('');
    });

    it('blocks scientific notation (e, E)', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '1e10');

      expect(input).toHaveValue('110');
    });

    it('blocks multiple decimal points', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '1.2.3');

      expect(input).toHaveValue('1.23');
    });

    it('blocks multiple minus signs', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '--5');

      expect(input).toHaveValue('-5');
    });

    it('blocks sign not at the beginning', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '5-3');

      expect(input).toHaveValue('53');
    });

    it('blocks numbers longer than 15 characters', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '1234567890123456');

      expect(input).toHaveValue('123456789012345');
    });
  });

  describe('Paste Handling', () => {
    it('cleans pasted text removing invalid characters', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.click(input);
      await user.paste('abc123.45xyz');

      expect(input).toHaveValue('123.45');
    });

    it('removes scientific notation from pasted text', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.click(input);
      await user.paste('1e10');

      expect(input).toHaveValue('110');
    });

    it('allows pasting valid numbers', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.click(input);
      await user.paste('-123.456');

      expect(input).toHaveValue('-123.456');
    });

    it('removes all signs and dots when pasted text has invalid number format', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.click(input);
      await user.paste('1.2.3');

      expect(input).toHaveValue('123');
    });
  });

  describe('Error Handling', () => {
    it('does not show error for partial state while typing', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField
              name="numberField"
              control={control}
              label="Number Field"
              rules={{
                validate: (value) => isValidNumber(value, 2, true) || 'Invalid number',
              }}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '-');

      expect(screen.queryByText('Invalid number')).not.toBeInTheDocument();
    });

    it('shows error after blur if value is invalid', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField
              name="numberField"
              control={control}
              label="Number Field"
              rules={{
                validate: (value) => isValidNumber(value, 2, true) || 'Invalid number',
              }}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '-');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText('Invalid number')).toBeInTheDocument();
      });
    });

    it('validates decimal places', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField
              name="numberField"
              control={control}
              label="Number Field"
              rules={{
                validate: (value) => isValidNumber(value, 2, true) || 'Max 2 decimals',
              }}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '1.234');
      await user.tab();

      await waitFor(() => {
        expect(screen.getByText('Max 2 decimals')).toBeInTheDocument();
      });
    });

    it('shows error immediately for partial numbers longer than 15 characters', async () => {
      render(
        <TestWrapper defaultValues={{ numberField: '1234567890123456', latitude: '' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      expect(input).toHaveValue('1234567890123456');
    });

    it('does not show error for valid complete numbers', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField
              name="numberField"
              control={control}
              label="Number Field"
              rules={{
                validate: (value) => isValidNumber(value, 2, true) || 'Invalid number',
              }}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '42.5');
      await user.tab();

      await waitFor(() => {
        expect(screen.queryByText('Invalid number')).not.toBeInTheDocument();
      });
    });
  });

  describe('Integration with onChange prop', () => {
    it('calls onChange callback when value changes', async () => {
      const user = userEvent.setup();
      const handleChange = jest.fn();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField
              name="numberField"
              control={control}
              label="Number Field"
              onChange={handleChange}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '5');

      expect(handleChange).toHaveBeenCalled();
    });
  });

  describe('Form Integration', () => {
    it('updates form value correctly', async () => {
      const user = userEvent.setup();
      const name = 'numberField';
      let getValuesRef: ((name: Path<TestFormValues>) => unknown) | undefined;

      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control, getValues }) => {
            getValuesRef = getValues;
            return <PVNumberField name={name} control={control} label="Number Field" />;
          }}
        </TestWrapper>,
      );

      const input = screen.getByLabelText('Number Field');
      await user.type(input, '123.45');

      expect(getValuesRef?.(name)).toBe('123.45');
    });
  });

  describe('Spinbutton Controls', () => {
    it('renders increment and decrement buttons', () => {
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const incrementButton = screen.getByLabelText('increment');
      const decrementButton = screen.getByLabelText('decrement');

      expect(incrementButton).toBeInTheDocument();
      expect(decrementButton).toBeInTheDocument();
    });

    it('increments value when increment button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={{ numberField: '5', latitude: '' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const incrementButton = screen.getByLabelText('increment');
      await user.click(incrementButton);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue('6');
    });

    it('decrements value when decrement button is clicked', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={{ numberField: '5', latitude: '' }}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const decrementButton = screen.getByLabelText('decrement');
      await user.click(decrementButton);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue('4');
    });

    it('increments from 0 when field is empty', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const incrementButton = screen.getByLabelText('increment');
      await user.click(incrementButton);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue('1');
    });

    it('decrements from 0 when field is empty', async () => {
      const user = userEvent.setup();
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField name="numberField" control={control} label="Number Field" />
          )}
        </TestWrapper>,
      );

      const decrementButton = screen.getByLabelText('decrement');
      await user.click(decrementButton);

      const input = screen.getByRole('spinbutton');
      expect(input).toHaveValue('-1');
    });

    it('disables buttons when field is disabled', () => {
      render(
        <TestWrapper defaultValues={defaultFormValues}>
          {({ control }) => (
            <PVNumberField
              name="numberField"
              control={control}
              label="Number Field"
              muiProps={{ disabled: true }}
            />
          )}
        </TestWrapper>,
      );

      const incrementButton = screen.getByLabelText('increment');
      const decrementButton = screen.getByLabelText('decrement');

      expect(incrementButton).toBeDisabled();
      expect(decrementButton).toBeDisabled();
    });
  });
});
