// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import KeyValueArrayField from '../../../../src/components/Forms/KeyValueArrayField';

interface TestFormValues {
  testArray: { key: string; value: string }[];
}

function TestComponent({ initialValues }: { readonly initialValues?: TestFormValues }) {
  const methods = useForm<TestFormValues>({
    defaultValues: initialValues ?? { testArray: [] },
  });

  return (
    // eslint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...methods}>
      <form>
        <KeyValueArrayField
          control={methods.control}
          name="testArray"
          label="Test Key Value Array"
        />
        <button type="submit" data-testid="submit-button">
          Submit
        </button>
      </form>
    </FormProvider>
  );
}

TestComponent.defaultProps = {
  initialValues: { testArray: [] },
};

describe('KeyValueArrayField Component', () => {
  it('should render the component with the given label', () => {
    render(<TestComponent />);
    expect(screen.getByText('Test Key Value Array')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.addHeader' })).toBeInTheDocument();
  });

  it('should add a new key-value pair when "Add Pair" button is clicked', async () => {
    render(<TestComponent />);
    const addButton = screen.getByRole('button', { name: 'common.addHeader' });
    fireEvent.click(addButton);

    await waitFor(() => {
      const keyInputs = screen.getAllByLabelText('common.key *');
      const valueInputs = screen.getAllByLabelText('common.value *');
      expect(keyInputs).toHaveLength(1);
      expect(valueInputs).toHaveLength(1);
    });
  });

  it('should add multiple key-value pairs', async () => {
    render(<TestComponent />);
    const addButton = screen.getByRole('button', { name: 'common.addHeader' });

    fireEvent.click(addButton);
    fireEvent.click(addButton);

    await waitFor(() => {
      const keyInputs = screen.getAllByLabelText('common.key *');
      const valueInputs = screen.getAllByLabelText('common.value *');
      expect(keyInputs).toHaveLength(2);
      expect(valueInputs).toHaveLength(2);
    });
  });

  it('should remove a key-value pair when delete button is clicked', async () => {
    render(<TestComponent />);
    const addButton = screen.getByRole('button', { name: 'common.addHeader' });
    fireEvent.click(addButton); // Add first pair
    fireEvent.click(addButton); // Add second pair

    await waitFor(() => {
      expect(screen.getAllByLabelText('common.key *')).toHaveLength(2);
    });

    const deleteButtons = screen.getAllByLabelText('common.delete');
    fireEvent.click(deleteButtons[0]); // Remove the first pair

    await waitFor(() => {
      expect(screen.getAllByLabelText('common.key *')).toHaveLength(1);
    });
  });

  it('should display initial key-value pairs', () => {
    const initialValues = {
      testArray: [
        { key: 'initialKey1', value: 'initialValue1' },
        { key: 'initialKey2', value: 'initialValue2' },
      ],
    };
    render(<TestComponent initialValues={initialValues} />);

    expect(screen.getByDisplayValue('initialKey1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('initialValue1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('initialKey2')).toBeInTheDocument();
    expect(screen.getByDisplayValue('initialValue2')).toBeInTheDocument();
    expect(screen.getAllByLabelText('common.key *')).toHaveLength(2);
  });

  it('should update key and value fields', async () => {
    render(<TestComponent />);
    const addButton = screen.getByRole('button', { name: 'common.addHeader' });
    fireEvent.click(addButton);

    const keyInput = screen.getByLabelText('common.key *');
    const valueInput = screen.getByLabelText('common.value *');

    fireEvent.change(keyInput, { target: { value: 'newKey' } });
    fireEvent.change(valueInput, { target: { value: 'newValue' } });

    await waitFor(() => {
      expect(screen.getByDisplayValue('newKey')).toBeInTheDocument();
      expect(screen.getByDisplayValue('newValue')).toBeInTheDocument();
    });
  });

  it('should handle form submission with entered values', async () => {
    const onSubmitMock = jest.fn();
    function TestComponentWithSubmit() {
      const methods = useForm<TestFormValues>({
        defaultValues: { testArray: [] },
      });

      return (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(onSubmitMock)}>
            <KeyValueArrayField
              control={methods.control}
              name="testArray"
              label="Test Key Value Array"
            />
            <button type="submit" data-testid="submit-button">
              Submit
            </button>
          </form>
        </FormProvider>
      );
    }

    render(<TestComponentWithSubmit />);
    const addButton = screen.getByRole('button', { name: 'common.addHeader' });
    fireEvent.click(addButton);

    const keyInput = screen.getByLabelText('common.key *');
    const valueInput = screen.getByLabelText('common.value *');

    fireEvent.change(keyInput, { target: { value: 'submittedKey' } });
    fireEvent.change(valueInput, { target: { value: 'submittedValue' } });

    fireEvent.click(screen.getByTestId('submit-button'));

    await waitFor(() => {
      expect(onSubmitMock).toHaveBeenCalledWith(
        { testArray: [{ key: 'submittedKey', value: 'submittedValue' }] },
        expect.anything(),
      );
    });
  });

  it('should display error messages when key and value fields are empty on submission', async () => {
    const onSubmitMock = jest.fn();
    function TestComponentWithSubmit() {
      const methods = useForm<TestFormValues>({
        defaultValues: { testArray: [{ key: '', value: '' }] },
        mode: 'onSubmit',
      });

      return (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(onSubmitMock)}>
            <KeyValueArrayField
              control={methods.control}
              name="testArray"
              label="Test Key Value Array"
            />
            <button type="submit" data-testid="submit-button">
              Submit
            </button>
          </form>
        </FormProvider>
      );
    }

    render(<TestComponentWithSubmit />);
    fireEvent.click(screen.getByTestId('submit-button'));

    await waitFor(() => {
      expect(screen.getAllByText('common.required_field')).toHaveLength(2);
      expect(onSubmitMock).not.toHaveBeenCalled();
    });
  });

  it('should not display error messages when key and value fields are filled', async () => {
    const onSubmitMock = jest.fn();
    function TestComponentWithSubmit() {
      const methods = useForm<TestFormValues>({
        defaultValues: { testArray: [{ key: 'test', value: 'test' }] },
        mode: 'onSubmit',
      });

      return (
        // eslint-disable-next-line react/jsx-props-no-spreading
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(onSubmitMock)}>
            <KeyValueArrayField
              control={methods.control}
              name="testArray"
              label="Test Key Value Array"
            />
            <button type="submit" data-testid="submit-button">
              Submit
            </button>
          </form>
        </FormProvider>
      );
    }

    render(<TestComponentWithSubmit />);
    fireEvent.click(screen.getByTestId('submit-button'));

    await waitFor(() => {
      expect(screen.queryAllByText('common.required_field')).toHaveLength(0);
      expect(onSubmitMock).toHaveBeenCalled();
    });
  });

  it('should have correct data-testid attributes and handle re-indexing', async () => {
    render(<TestComponent />);
    const addButton = screen.getByRole('button', { name: 'common.addHeader' });

    // Add two pairs
    fireEvent.click(addButton);
    fireEvent.click(addButton);

    await waitFor(() => {
      // Check static data-testids
      expect(screen.getByTestId('testArray-field')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'common.addHeader' })).toBeInTheDocument();

      // Check data-testids for the first pair (index 0)
      expect(screen.getByTestId('testArray-key-0')).toBeInTheDocument();
      expect(screen.getByTestId('testArray-value-0')).toBeInTheDocument();
      expect(screen.getByTestId('testArray-delete-0')).toBeInTheDocument();

      // Check data-testids for the second pair (index 1)
      expect(screen.getByTestId('testArray-key-1')).toBeInTheDocument();
      expect(screen.getByTestId('testArray-value-1')).toBeInTheDocument();
      expect(screen.getByTestId('testArray-delete-1')).toBeInTheDocument();
    });

    // Remove the first pair
    const deleteButtons = screen.getAllByTestId(/testArray-delete-\d+/);
    fireEvent.click(deleteButtons[0]);

    await waitFor(() => {
      // After deleting the first item, the second item should now be at index 0
      expect(screen.queryByTestId('testArray-key-1')).not.toBeInTheDocument();
      expect(screen.queryByTestId('testArray-value-1')).not.toBeInTheDocument();
      expect(screen.queryByTestId('testArray-delete-1')).not.toBeInTheDocument();

      expect(screen.getByTestId('testArray-key-0')).toBeInTheDocument();
      expect(screen.getByTestId('testArray-value-0')).toBeInTheDocument();
      expect(screen.getByTestId('testArray-delete-0')).toBeInTheDocument();
    });
  });
});
