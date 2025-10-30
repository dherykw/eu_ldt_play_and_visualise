// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FormManager, {
  FormComponentRenderProps,
  FormManagerProps,
} from '../../../../src/components/Forms/FormManager';
import Mutations from '../../../../src/components/Forms/Mutations';

// Explicitly mock FormManager as a Jest mocked function
const MockedFormManager = jest.mocked(FormManager);

// A simple mock form component to pass to Mutations
function MockFormComponent({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
  formTitle,
  onChange,
}: FormComponentRenderProps<{ name: string }>): React.ReactElement {
  return (
    <div data-testid="mock-form-component">
      <span>{formTitle}</span>
      <input
        data-testid="name-input"
        value={initialData?.name ?? ''}
        onChange={(e) => onChange?.({ name: e.target.value })}
      />
      <button
        type="button"
        data-testid="submit-button"
        onClick={() => onSubmit({ name: 'test' })}
        disabled={isLoading}
      >
        Submit
      </button>
      <button type="button" data-testid="cancel-button" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

function MockFormManagerComponent<TData, TInitData>({
  FormComponent,
  initialData,
  onSubmit,
  onRequestClose,
  isLoading,
  onChange,
}: FormManagerProps<TData, TInitData>) {
  const mockFormComponentOnSubmit = (formDataFromComponent: TData) => {
    onSubmit(formDataFromComponent, initialData);
  };

  return (
    <div data-testid="mock-form-manager">
      <FormComponent
        initialData={initialData as Partial<TData>}
        onSubmit={mockFormComponentOnSubmit}
        onCancel={onRequestClose}
        isLoading={isLoading}
        formTitle=""
        onChange={onChange}
      />
    </div>
  );
}

jest.mock('../../../../src/components/Forms/FormManager', () => jest.fn(MockFormManagerComponent));

describe('Mutations', () => {
  const mockOnSubmit = jest.fn();
  const mockOnRequestClose = jest.fn();
  const mockOnChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render FormManager when isOpen is true', () => {
    render(
      <Mutations
        FormComponent={MockFormComponent}
        onSubmit={mockOnSubmit}
        onRequestClose={mockOnRequestClose}
        isLoading={false}
        isOpen
      />,
    );
    expect(screen.getByTestId('mock-form-manager')).toBeInTheDocument();
    expect(MockedFormManager).toHaveBeenCalledWith(
      expect.objectContaining({
        FormComponent: MockFormComponent,
        isOpen: true,
        initialData: undefined,
        isLoading: false,
        onRequestClose: mockOnRequestClose,
        onChange: undefined,
        onSubmit: expect.anything(),
      }),
      undefined,
    );
  });

  it('should render null when isOpen is false', () => {
    const { container } = render(
      <Mutations
        FormComponent={MockFormComponent}
        onSubmit={mockOnSubmit}
        onRequestClose={mockOnRequestClose}
        isLoading={false}
        isOpen={false}
      />,
    );
    expect(container).toBeEmptyDOMElement();
    expect(FormManager).not.toHaveBeenCalled();
  });

  it('should pass initialData, isLoading, onRequestClose, and onChange to FormManager', () => {
    const initialData = { name: 'initial' };
    render(
      <Mutations
        FormComponent={MockFormComponent}
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onRequestClose={mockOnRequestClose}
        isLoading
        isOpen
        onChange={mockOnChange}
      />,
    );

    expect(MockedFormManager).toHaveBeenCalledWith(
      expect.objectContaining({
        initialData,
        isLoading: true,
        isOpen: true,
        onRequestClose: mockOnRequestClose,
        onChange: mockOnChange,
        onSubmit: expect.anything(),
        FormComponent: MockFormComponent,
      }),
      undefined,
    );
  });

  it('should call onSubmit with correct formData and originalData when FormManager triggers submission', async () => {
    const user = userEvent.setup();
    const initialData = { id: '123', name: 'original' };

    render(
      <Mutations
        FormComponent={MockFormComponent}
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onRequestClose={mockOnRequestClose}
        isLoading={false}
        isOpen
      />,
    );

    // Simulate FormManager's onSubmit being called by the MockFormComponent
    await user.click(screen.getByTestId('submit-button'));

    expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnSubmit).toHaveBeenCalledWith({ name: 'test' }, initialData);
  });

  it('should use default props if not provided', () => {
    render(
      <Mutations
        FormComponent={MockFormComponent}
        onSubmit={mockOnSubmit}
        onRequestClose={mockOnRequestClose}
        isLoading={false}
        isOpen
        initialData={null} // Explicitly pass null for initialData
        onChange={() => {}} // Explicitly pass an empty function for onChange
      />,
    );

    expect(MockedFormManager).toHaveBeenCalledTimes(1);
    const [props] = MockedFormManager.mock.calls[0];
    expect(props.initialData).toBeNull();
    expect(props.onChange).toEqual(expect.any(Function));
  });
});
