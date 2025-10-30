// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldValues, Path, useForm, RegisterOptions as RHFRO } from 'react-hook-form';
import { RadioGroupProps, SxProps, Theme } from '@mui/material';
import PVRadioGroup, { RadioOption } from '../../../../src/components/Forms/PVRadioGroup';

const mockOptions: RadioOption[] = [
  { label: 'Option 1', value: 'value1' },
  { label: 'Option 2', value: 'value2' },
  { label: 'Option 3', value: 'value3' },
];

interface TestForm {
  testField: string;
}

type BaseR<TF extends FieldValues, TN extends Path<TF>> = RHFRO<TF, TN>;
type CtrlR<TF extends FieldValues, TN extends Path<TF>> = Omit<BaseR<TF, TN>, 'disabled'>;

interface ExplicitMuiProps {
  row?: RadioGroupProps['row'];
  size?: 'small' | 'medium';
  color?: 'primary' | 'secondary' | 'default';
  disabled?: boolean;
  sx?: SxProps<Theme>;
}

type TestWrapperProps = {
  readonly name: 'testField';
  readonly label: string;
  readonly options: RadioOption[];
  readonly rules?: CtrlR<TestForm, 'testField'>;
  readonly defVal?: string;
  readonly muiProps?: ExplicitMuiProps;
  readonly onChange?: (value: string) => void;
};

function TestWrapper(props: TestWrapperProps) {
  const { name, defVal, label, options, rules, muiProps, onChange } = props;
  const { control, handleSubmit } = useForm<TestForm>({
    defaultValues: {
      [name]: defVal,
    },
  });

  const onSubmit = () => {};

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <PVRadioGroup
        name={name}
        label={label}
        options={options}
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
  defVal: undefined,
  muiProps: {
    row: true,
  },
  onChange: undefined,
};

describe('PVRadioGroup', () => {
  it('renders correctly with label and options', () => {
    render(<TestWrapper name="testField" label="My Radio Group" options={mockOptions} />);

    expect(screen.getByRole('radiogroup', { name: 'My Radio Group' })).toBeInTheDocument();
    mockOptions.forEach((option) => {
      expect(screen.getByRole('radio', { name: option.label })).toBeInTheDocument();
    });
  });

  it('selects the default value on initial render', () => {
    render(
      <TestWrapper name="testField" label="My Radio Group" options={mockOptions} defVal="value2" />,
    );

    expect(screen.getByRole('radio', { name: 'Option 2' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Option 1' })).not.toBeChecked();
  });

  it('updates value and calls onChange when a user selects an option', async () => {
    const user = userEvent.setup();
    const handleChange = jest.fn();

    render(
      <TestWrapper
        name="testField"
        label="My Radio Group"
        options={mockOptions}
        onChange={handleChange}
      />,
    );

    const optionToSelect = screen.getByRole('radio', { name: 'Option 3' });
    await user.click(optionToSelect);

    expect(optionToSelect).toBeChecked();
    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('value3');
  });

  it('displays a validation error message', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper
        name="testField"
        label="My Radio Group"
        options={mockOptions}
        rules={{ required: 'This field is required' }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('This field is required')).toBeInTheDocument();
  });

  it('disables the entire group when muiProps.disabled is true', () => {
    render(
      <TestWrapper
        name="testField"
        label="My Radio Group"
        options={mockOptions}
        muiProps={{ disabled: true }}
      />,
    );

    mockOptions.forEach((option) => {
      expect(screen.getByRole('radio', { name: option.label })).toBeDisabled();
    });
  });

  it('disables a single option if specified', () => {
    const optionsWithDisabled: RadioOption[] = [
      { label: 'Enabled Option', value: 'enabled' },
      { label: 'Disabled Option', value: 'disabled', disabled: true },
    ];

    render(<TestWrapper name="testField" label="My Radio Group" options={optionsWithDisabled} />);

    expect(screen.getByRole('radio', { name: 'Enabled Option' })).toBeEnabled();
    expect(screen.getByRole('radio', { name: 'Disabled Option' })).toBeDisabled();
  });
});
