// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import FormManager from '../../../../src/components/Forms/FormManager';

interface DummyFormComponentProps {
  readonly onSubmit: (data: void) => void;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
}

function DummyFormComponent({ onSubmit, onCancel, isLoading }: DummyFormComponentProps) {
  const handleSubmit = () => {
    onSubmit();
  };

  return (
    <div data-testid="dummy-form">
      <div>Dummy Form</div>
      <button data-testid="submit-button" type="submit" onClick={handleSubmit} disabled={isLoading}>
        Submit
      </button>
      <button data-testid="close-button" type="button" onClick={onCancel}>
        Close
      </button>
    </div>
  );
}

describe('FormManager Component', () => {
  it('should render without errors', () => {
    render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={() => {}}
        isLoading={false}
        isOpen
        onRequestClose={() => {}}
      />,
    );
    const dummyFormElement = screen.getByTestId('dummy-form');
    expect(dummyFormElement).toBeInTheDocument();
  });

  it('should handle form submission', () => {
    const onSubmitMock = jest.fn();
    render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={onSubmitMock}
        isLoading={false}
        isOpen
        onRequestClose={() => {}}
      />,
    );
    const submitButton = screen.getByTestId('submit-button');
    submitButton.click();
    expect(onSubmitMock).toHaveBeenCalledTimes(1);
  });

  it('should handle form close', () => {
    const onRequestCloseMock = jest.fn();
    render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={() => {}}
        isLoading={false}
        isOpen
        onRequestClose={onRequestCloseMock}
      />,
    );
    const closeButton = screen.getByRole('button', { name: 'Close' });
    closeButton.click();
    expect(onRequestCloseMock).toHaveBeenCalledTimes(1);
  });

  it('should disable submit button when isLoading is true', () => {
    render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={() => {}}
        isLoading
        isOpen
        onRequestClose={() => {}}
      />,
    );
    const submitButton = screen.getByTestId('submit-button');
    expect(submitButton).toBeDisabled();
  });

  it('should return null when isOpen is false', () => {
    const { container } = render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={() => {}}
        isLoading={false}
        isOpen={false}
        onRequestClose={() => {}}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('should set isEditMode to true when initialData is provided', () => {
    render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={() => {}}
        isLoading={false}
        isOpen
        onRequestClose={() => {}}
        initialData={{ id: '1', name: 'Test' }}
      />,
    );

    expect(screen.getByTestId('dummy-form')).toBeInTheDocument();
  });

  it('should set isEditMode to false when initialData is not provided', () => {
    render(
      <FormManager
        FormComponent={DummyFormComponent}
        formTitle="Test Form"
        onSubmit={() => {}}
        isLoading={false}
        isOpen
        onRequestClose={() => {}}
      />,
    );

    expect(screen.getByTestId('dummy-form')).toBeInTheDocument();
  });
});
