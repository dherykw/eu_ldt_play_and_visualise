// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, Path } from 'react-hook-form';
import { Sketch } from '@uiw/react-color';
import PVColor from '../../../../src/components/Forms/PVColor';

jest.mock('@uiw/react-color', () => ({
  Sketch: jest.fn(({ color, onChange }) => (
    <input
      data-testid="sketch-color-picker"
      type="color"
      value={color}
      onChange={(e) => onChange({ hex: e.target.value, hexa: e.target.value })}
    />
  )),
}));

interface TestFormValues {
  testColor: string | undefined;
}

interface TestWrapperProps {
  readonly children: (methods: ReturnType<typeof useForm<TestFormValues>>) => React.ReactNode;
  readonly defaultValues?: TestFormValues;
}

function TestWrapper({ children, defaultValues }: TestWrapperProps) {
  const methods = useForm<TestFormValues>({ defaultValues });
  return <>{children(methods)}</>;
}

TestWrapper.defaultProps = {
  defaultValues: {},
};

describe('PVColor Component', () => {
  const defaultFormValues: TestFormValues = {
    testColor: '#000000ff',
  };

  beforeEach(() => {
    (Sketch as unknown as jest.Mock).mockClear();
  });

  it('renders the label correctly', () => {
    const labelText = 'Color Picker Label';
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => <PVColor name="testColor" control={control} label={labelText} />}
      </TestWrapper>,
    );
    expect(screen.getByLabelText(labelText)).toBeInTheDocument();
  });

  it('renders with a default color value', () => {
    const defaultValue = '#FF0000ff';
    render(
      <TestWrapper defaultValues={{ testColor: defaultValue }}>
        {({ control }) => (
          <PVColor name="testColor" control={control} label="Test Color" defVal={defaultValue} />
        )}
      </TestWrapper>,
    );
    expect(screen.getByLabelText('Test Color')).toHaveValue(defaultValue);
  });

  it('displays the color swatch in the text field', () => {
    const defaultValue = '#123456ff';
    render(
      <TestWrapper defaultValues={{ testColor: defaultValue }}>
        {({ control }) => (
          <PVColor name="testColor" control={control} label="Test Color" defVal={defaultValue} />
        )}
      </TestWrapper>,
    );
    const colorSwatch = screen.getByLabelText('Test Color').previousElementSibling;
    expect(colorSwatch).toHaveStyle(`background-color: ${defaultValue}`);
  });

  it('renders as disabled when muiProps.disabled is true', () => {
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => (
          <PVColor
            name="testColor"
            control={control}
            label="Disabled Color"
            muiProps={{ disabled: true }}
          />
        )}
      </TestWrapper>,
    );
    expect(screen.getByLabelText('Disabled Color')).toBeDisabled();
  });

  it('opens the color picker popover when the text field is clicked', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => <PVColor name="testColor" control={control} label="Test Color" />}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await user.click(textField);

    await waitFor(() => {
      expect(screen.getByTestId('sketch-color-picker')).toBeInTheDocument();
    });
  });

  it('updates the draft color when a new color is selected in the Sketch picker', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => <PVColor name="testColor" control={control} label="Test Color" />}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await user.click(textField);

    const colorPickerInput = screen.getByTestId('sketch-color-picker');
    fireEvent.change(colorPickerInput, { target: { value: '#00FF00' } });

    await waitFor(() => {
      expect(colorPickerInput).toHaveValue('#00ff00');
    });
  });

  it('applies the selected draft color to the form field and closes the popover when the "OK" button is clicked', async () => {
    const user = userEvent.setup();
    let getValuesRef: ((name: Path<TestFormValues>) => unknown) | undefined;
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return <PVColor name="testColor" control={control} label="Test Color" />;
        }}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await user.click(textField);

    const colorPickerInput = screen.getByTestId('sketch-color-picker');
    fireEvent.change(colorPickerInput, { target: { value: '#0000FF' } });

    const okButton = screen.getByRole('button', { name: 'common.ok' });
    await user.click(okButton);

    await waitFor(() => {
      expect(screen.queryByTestId('sketch-color-picker')).not.toBeInTheDocument();
      expect(getValuesRef?.('testColor')).toBe('#0000ff');
      expect(textField).toHaveValue('#0000ff');
    });
  });

  it('reverts to the original field value and closes the popover when the "Cancel" button is clicked', async () => {
    const user = userEvent.setup();
    const initialColor = '#112233ff';
    let getValuesRef: ((name: Path<TestFormValues>) => unknown) | undefined;
    render(
      <TestWrapper defaultValues={{ testColor: initialColor }}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return <PVColor name="testColor" control={control} label="Test Color" />;
        }}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await user.click(textField);

    const colorPickerInput = screen.getByTestId('sketch-color-picker');
    fireEvent.change(colorPickerInput, { target: { value: '#AABBCC' } });

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId('sketch-color-picker')).not.toBeInTheDocument();
      expect(getValuesRef?.('testColor')).toBe(initialColor);
      expect(textField).toHaveValue(initialColor);
    });
  });

  it('reverts to the default fallback color and closes the popover when "Cancel" is clicked and initial value is undefined', async () => {
    const user = userEvent.setup();
    let getValuesRef: ((name: Path<TestFormValues>) => unknown) | undefined;
    render(
      <TestWrapper defaultValues={{ testColor: undefined }}>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return <PVColor name="testColor" control={control} label="Test Color" />;
        }}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await user.click(textField);

    const colorPickerInput = screen.getByTestId('sketch-color-picker');
    fireEvent.change(colorPickerInput, { target: { value: '#AABBCC' } });

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId('sketch-color-picker')).not.toBeInTheDocument();
      expect(getValuesRef?.('testColor')).toBe(undefined); // The form value should remain undefined
      expect(textField).toHaveValue(''); // The text field should be empty
    });
  });

  it('displays an error message when validation fails', async () => {
    const user = userEvent.setup();
    const errorMessage = 'Color is required';
    render(
      <TestWrapper defaultValues={{ testColor: undefined }}>
        {({ control, handleSubmit }) => (
          <form onSubmit={handleSubmit(() => {})}>
            <PVColor
              name="testColor"
              control={control}
              label="Required Color"
              rules={{ required: errorMessage }}
            />
            <button type="submit">Submit</button>
          </form>
        )}
      </TestWrapper>,
    );

    const submitButton = screen.getByRole('button', { name: 'Submit' });
    await user.click(submitButton);

    expect(await screen.findByText(errorMessage)).toBeInTheDocument();
  });

  it('does not close the popover when a backdrop click occurs', async () => {
    const userLocal = userEvent.setup();
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => <PVColor name="testColor" control={control} label="Test Color" />}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await userLocal.click(textField);

    await waitFor(() => {
      expect(screen.getByTestId('sketch-color-picker')).toBeInTheDocument();
    });

    // Simulate a backdrop click
    fireEvent.mouseDown(document.body);

    // The popover should still be open
    expect(screen.getByTestId('sketch-color-picker')).toBeInTheDocument();
  });

  it('closes the popover and reverts draft when onClose is triggered with a reason other than backdropClick', async () => {
    const user = userEvent.setup();
    const initialColor = '#112233ff';
    render(
      <TestWrapper defaultValues={{ testColor: initialColor }}>
        {({ control }) => <PVColor name="testColor" control={control} label="Test Color" />}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Test Color');
    await user.click(textField);

    await waitFor(() => {
      expect(screen.getByTestId('sketch-color-picker')).toBeInTheDocument();
    });

    // Simulate a close event with a reason other than 'backdropClick'
    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId('sketch-color-picker')).not.toBeInTheDocument();
      expect(textField).toHaveValue(initialColor);
    });
  });

  it('clears the error message when validation passes after correction', async () => {
    const user = userEvent.setup();
    const errorMessage = 'Color is required';
    render(
      <TestWrapper defaultValues={{ testColor: '' }}>
        {({ control, handleSubmit }) => (
          <form onSubmit={handleSubmit(() => {})}>
            <PVColor
              name="testColor"
              control={control}
              label="Required Color"
              rules={{ required: errorMessage }}
            />
            <button type="submit">Submit</button>
          </form>
        )}
      </TestWrapper>,
    );

    const textField = screen.getByLabelText('Required Color');
    const submitButton = screen.getByRole('button', { name: 'Submit' });

    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    await user.click(textField);
    const colorPickerInput = screen.getByTestId('sketch-color-picker');
    fireEvent.change(colorPickerInput, { target: { value: '#123456' } });
    const okButton = screen.getByRole('button', { name: 'common.ok' });
    await user.click(okButton);

    await waitFor(() => {
      expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    });
  });

  it('renders the component with different sizes', () => {
    render(
      <TestWrapper defaultValues={defaultFormValues}>
        {({ control }) => (
          <>
            <PVColor
              name="testColor"
              control={control}
              label="Small Color"
              muiProps={{ size: 'small' }}
            />
            <PVColor
              name="testColor"
              control={control}
              label="Medium Color"
              muiProps={{ size: 'medium' }}
            />
          </>
        )}
      </TestWrapper>,
    );

    const smallColorInput = screen.getByLabelText('Small Color');
    const mediumColorInput = screen.getByLabelText('Medium Color');

    // A simpler check might be to ensure the component renders without error for different sizes.
    expect(smallColorInput).toBeInTheDocument();
    expect(mediumColorInput).toBeInTheDocument();
  });
});
