// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { Control, FieldValues, useForm } from 'react-hook-form';
import PVSelect from '../../../../src/components/Forms/PVSelect';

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
];

describe('PVSelect Component', () => {
  describe('Single Select Mode', () => {
    it('renders the label', () => {
      const labelText = 'Test Label';
      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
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

    it('returns the selected value to the form', async () => {
      const user = userEvent.setup();
      const name = 'testValueReturn';
      let getValuesRef: ((name: string) => unknown) | undefined;

      render(
        <TestWrapper>
          {({ control, getValues }) => {
            getValuesRef = getValues;
            return (
              <PVSelect
                name={name}
                control={control as Control<FieldValues>}
                label="Test Label Value Return"
                options={mockOptions}
              />
            );
          }}
        </TestWrapper>,
      );

      const input = screen.getByRole('combobox', { name: 'Test Label Value Return' });
      await user.click(input);

      const optionToSelect = mockOptions[0];
      const optionElement = screen.getByRole('option', { name: optionToSelect.label });
      await user.click(optionElement);

      expect(getValuesRef?.(name)).toEqual('option1');
    });

    it('displays "common.noOptions" when options array is empty', async () => {
      const user = userEvent.setup();
      const labelText = 'Test Label Empty Options';
      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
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
  });

  describe('Multiple Select Mode', () => {
    it('renders in multiple mode with multiple prop', () => {
      const labelText = 'Multi Select Label';
      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
              name="multiTest"
              control={control as Control<FieldValues>}
              label={labelText}
              options={mockOptions}
              multiple
            />
          )}
        </TestWrapper>,
      );
      const labelElement = screen.getByLabelText(labelText);
      expect(labelElement).toBeInTheDocument();
    });

    it('returns array of selected values in multiple mode', async () => {
      const user = userEvent.setup();
      const name = 'testMultipleReturn';
      let getValuesRef: ((name: string) => unknown) | undefined;

      render(
        <TestWrapper>
          {({ control, getValues }) => {
            getValuesRef = getValues;
            return (
              <PVSelect
                name={name}
                control={control as Control<FieldValues>}
                label="Test Multiple Select"
                options={mockOptions}
                multiple
              />
            );
          }}
        </TestWrapper>,
      );

      const input = screen.getByRole('combobox', { name: 'Test Multiple Select' });

      // Select first option
      await user.click(input);
      const option1 = screen.getByRole('option', { name: mockOptions[0].label });
      await user.click(option1);

      // Select second option
      await user.click(input);
      const option2 = screen.getByRole('option', { name: mockOptions[1].label });
      await user.click(option2);

      expect(getValuesRef?.(name)).toEqual(['option1', 'option2']);
    });

    it('displays chips for selected options in multiple mode', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
              name="multiChips"
              control={control as Control<FieldValues>}
              label="Test Chips"
              options={mockOptions}
              multiple
              maxChips={2}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByRole('combobox', { name: 'Test Chips' });

      // Select first option
      await user.click(input);
      const option1 = screen.getByRole('option', { name: mockOptions[0].label });
      await user.click(option1);

      // Verify chip is displayed
      expect(screen.getByText(mockOptions[0].label)).toBeInTheDocument();
    });

    it('displays +N chip when exceeding maxChips', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
              name="multiMaxChips"
              control={control as Control<FieldValues>}
              label="Test Max Chips"
              options={mockOptions}
              multiple
              maxChips={1}
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByRole('combobox', { name: 'Test Max Chips' });

      // Select first option
      await user.click(input);
      const option1 = screen.getByRole('option', { name: mockOptions[0].label });
      await user.click(option1);

      // Select second option
      await user.click(input);
      const option2 = screen.getByRole('option', { name: mockOptions[1].label });
      await user.click(option2);

      // Should show first chip and +1
      expect(screen.getByText(mockOptions[0].label)).toBeInTheDocument();
      expect(screen.getByText('+1')).toBeInTheDocument();
    });

    it('displays "common.noOptions" in multiple mode when options array is empty', async () => {
      const user = userEvent.setup();
      const labelText = 'Multi Empty Options';
      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
              name="multiEmpty"
              control={control as Control<FieldValues>}
              label={labelText}
              options={[]}
              multiple
            />
          )}
        </TestWrapper>,
      );

      const input = screen.getByRole('combobox', { name: labelText });
      await user.click(input);

      expect(screen.getByText('common.noOptions')).toBeInTheDocument();
    });
  });

  describe('Common Features', () => {
    it('disables the select when disabled prop is true', () => {
      const labelText = 'Disabled Select';
      render(
        <TestWrapper>
          {({ control }) => (
            <PVSelect
              name="disabled"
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
  });
});
