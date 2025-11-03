// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldValues, Path, useForm, RegisterOptions as RHFRO } from 'react-hook-form';
import { CheckboxProps, SxProps, Theme } from '@mui/material';
import PVCheckBox from '../../../../src/components/Forms/PVCheckBox';

interface TestForm {
  myCheckbox: boolean;
}

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;
type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

interface ExplicitMuiProps {
  size?: CheckboxProps['size'];
  color?: CheckboxProps['color'];
  disabled?: CheckboxProps['disabled'];
  sx?: SxProps<Theme>;
}

type TestWrapperProps = {
  readonly name: 'myCheckbox';
  readonly label: string;
  readonly formLabel?: string;
  readonly rules?: CtrlR<TestForm, 'myCheckbox'>;
  readonly defVal?: boolean;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (isChecked: boolean) => void;
};

function TestWrapper(props: TestWrapperProps) {
  const { name, defVal, label, formLabel, rules, muiProps, onChange } = props;

  const { control, handleSubmit } = useForm<TestForm>({
    defaultValues: {
      [name]: defVal,
    },
  });

  const onSubmit = () => {};

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <PVCheckBox
        name={name}
        label={label}
        formLabel={formLabel}
        rules={rules}
        defVal={defVal}
        muiProps={muiProps}
        onChange={onChange}
        control={control}
      />
      <button type="submit">Submit</button>
    </form>
  );
}

TestWrapper.defaultProps = {
  rules: {},
  defVal: false,
  muiProps: {},
  onChange: undefined,
  formLabel: undefined,
};

describe('PVCheckBox', () => {
  it('renders correctly with its label', () => {
    render(<TestWrapper name="myCheckbox" label="Accept terms and conditions" />);
    const checkbox = screen.getByRole('checkbox', { name: 'Accept terms and conditions' });
    expect(checkbox).toBeInTheDocument();
  });

  it('renders an optional formLabel as a legend', () => {
    render(
      <TestWrapper
        name="myCheckbox"
        label="Enable notifications"
        formLabel="Notification Settings"
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Enable notifications' })).toBeInTheDocument();
    expect(screen.getByText('Notification Settings')).toBeInTheDocument();
  });

  it('is checked when defVal is true', () => {
    render(<TestWrapper name="myCheckbox" label="Is active" defVal />);
    expect(screen.getByRole('checkbox', { name: 'Is active' })).toBeChecked();
  });

  it('is not checked when defVal is false', () => {
    render(<TestWrapper name="myCheckbox" label="Is active" defVal={false} />);
    expect(screen.getByRole('checkbox', { name: 'Is active' })).not.toBeChecked();
  });

  it('toggles state and calls onChange when clicked', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();
    render(<TestWrapper name="myCheckbox" label="Toggle me" onChange={handleChange} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Toggle me' });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(true);

    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(handleChange).toHaveBeenCalledTimes(2);
    expect(handleChange).toHaveBeenCalledWith(false);
  });

  it('displays a validation error message', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper
        name="myCheckbox"
        label="I agree"
        rules={{ required: 'You must agree to the terms' }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('You must agree to the terms')).toBeInTheDocument();
  });

  it('is disabled when muiProps.disabled is true', async () => {
    render(<TestWrapper name="myCheckbox" label="Cannot change" muiProps={{ disabled: true }} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Cannot change' });

    expect(checkbox).toBeDisabled();
    expect(checkbox).not.toBeChecked();
  });
});
