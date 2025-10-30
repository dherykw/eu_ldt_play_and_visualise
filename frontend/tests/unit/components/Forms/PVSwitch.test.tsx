// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, Control, FieldValues } from 'react-hook-form';
import PVSwitch from '../../../../src/components/Forms/PVSwitch';

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm>) => React.ReactNode;
  readonly defaultValues: FieldValues;
}

function TestWrapper({ children, defaultValues }: TestWrapperProps) {
  const methods = useForm({ defaultValues });
  return <>{children(methods)}</>;
}

describe('PVSwitch Component', () => {
  it('renders the label and switch', () => {
    const labelText = 'Test Switch Label';
    render(
      <TestWrapper defaultValues={{ testSwitch: false }}>
        {({ control }) => (
          <PVSwitch name="testSwitch" control={control as Control<FieldValues>} label={labelText} />
        )}
      </TestWrapper>,
    );
    const labelElement = screen.getByLabelText(labelText);
    expect(labelElement).toBeInTheDocument();
    const switchElement = screen.getByRole('checkbox', { name: labelText });
    expect(switchElement).toBeInTheDocument();
  });

  it('toggles the switch and updates the form value', async () => {
    const user = userEvent.setup();
    const name = 'toggleSwitch';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper defaultValues={{ [name]: false }}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVSwitch name={name} control={control as Control<FieldValues>} label="Toggle Switch" />
          );
        }}
      </TestWrapper>,
    );

    const switchElement = screen.getByRole('checkbox', { name: 'Toggle Switch' });
    expect(switchElement).not.toBeChecked();

    await user.click(switchElement);
    expect(switchElement).toBeChecked();
    expect(getValuesRef?.(name)).toBe('true');

    await user.click(switchElement);
    expect(switchElement).not.toBeChecked();
    expect(getValuesRef?.(name)).toBe('false');
  });

  it('calls onChange prop when the switch is toggled', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();
    const labelText = 'Change Switch';

    render(
      <TestWrapper defaultValues={{ changeSwitch: false }}>
        {({ control }) => (
          <PVSwitch
            name="changeSwitch"
            control={control as Control<FieldValues>}
            label={labelText}
            onChange={handleChange}
          />
        )}
      </TestWrapper>,
    );

    const switchElement = screen.getByRole('checkbox', { name: labelText });
    await user.click(switchElement);
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it('sets the initial value using defVal prop', () => {
    const labelText = 'Default Value Switch';
    const name = 'defaultValueSwitch';
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper defaultValues={{ [name]: true }}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVSwitch name={name} control={control as Control<FieldValues>} label={labelText} />
          );
        }}
      </TestWrapper>,
    );

    const switchElement = screen.getByRole('checkbox', { name: labelText });
    expect(switchElement).toBeChecked();
    expect(getValuesRef?.(name)).toBe(true);
  });

  it('disables the switch when disabled prop is true', () => {
    const labelText = 'Disabled Switch';
    render(
      <TestWrapper defaultValues={{ disabledSwitch: false }}>
        {({ control }) => (
          <PVSwitch
            name="disabledSwitch"
            control={control as Control<FieldValues>}
            label={labelText}
            muiProps={{ disabled: true }}
          />
        )}
      </TestWrapper>,
    );

    const switchElement = screen.getByRole('checkbox', { name: labelText });
    expect(switchElement).toBeDisabled();
  });
});
