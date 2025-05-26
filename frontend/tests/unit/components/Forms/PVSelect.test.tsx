import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm, Control, FieldValues } from 'react-hook-form';
import PVSelect from '../../../../src/components/Forms/PVSelect';

interface TestWrapperProps {
  children: (methods: ReturnType<typeof useForm>) => React.ReactNode;
}

function TestWrapper({ children }: TestWrapperProps) {
  const methods = useForm();
  return <>{children(methods)}</>;
}

const mockOptions = [
  { value: 'option1', label: 'Option 1' },
  { value: 'option2', label: 'Option 2' },
];

describe('PVSelect Component', () => {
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

  it('returns the entire selected option object to the form', async () => {
    const user = userEvent.setup();
    const name = 'testObjectReturn'; // Use a different name to avoid conflict
    let getValuesRef: ((name: string) => unknown) | undefined;

    render(
      <TestWrapper>
        {({ control, getValues }) => {
          getValuesRef = getValues;
          return (
            <PVSelect
              name={name}
              control={control as Control<FieldValues>}
              label="Test Label Object Return"
              options={mockOptions}
            />
          );
        }}
      </TestWrapper>,
    );

    const input = screen.getByRole('combobox', { name: 'Test Label Object Return' });
    await user.click(input);

    const optionToSelect = mockOptions[0]; // Select Option 1
    const optionElement = screen.getByRole('option', { name: optionToSelect.label });
    await user.click(optionElement);

    // Assert that the entire object is returned
    expect(getValuesRef && getValuesRef(name)).toEqual({ label: 'Option 1', value: 'option1' });
  });
});
