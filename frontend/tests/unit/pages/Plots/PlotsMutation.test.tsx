// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Mutations from '../../../../src/components/Forms/Mutations';
import { PlotsModel } from '../../../../src/models/plots.model';
import { PlotsFormAdapter } from '../../../../src/pages/Plots/PlotsForm';
import MunMutations from '../../../../src/pages/Plots/PlotsMutations';

// Mock the Mutations component
jest.mock('../../../../src/components/Forms/Mutations', () => ({
  __esModule: true,
  default: jest.fn(
    ({
      FormComponent,
      initialData,
      onSubmit,
      isLoading,
      isOpen,
      onRequestClose,
      onChange,
      formTitle,
    }) => (
      <div data-testid="mock-mutations">
        {FormComponent && <FormComponent />}
        <div data-testid="initial-data">{JSON.stringify(initialData)}</div>
        <div data-testid="form-title">{formTitle}</div>
        <button
          data-testid="submit-button"
          type="button"
          onClick={() => {
            const formData = {
              name: 'Test Plot',
              associationType: 'ELEMENT',
              plotType: 'BAR_DIAGRAM',
              configuration: {},
            };
            onSubmit(formData);
          }}
        >
          Submit
        </button>
        <div data-testid="is-loading">{isLoading.toString()}</div>
        <div data-testid="is-open">{isOpen.toString()}</div>
        <button data-testid="close-button" type="button" onClick={onRequestClose}>
          Close
        </button>
        <button
          data-testid="change-button"
          type="button"
          onClick={() => {
            const formData = {
              name: 'Changed Plot',
              associationType: 'LAYER',
              plotType: 'PIE_CHART',
              configuration: {},
            };
            onChange(formData);
          }}
        >
          Change
        </button>
      </div>
    ),
  ),
}));

// Mock the PlotsFormAdapter
jest.mock('../../../../src/pages/Plots/PlotsForm', () => ({
  PlotsFormAdapter: jest.fn(() => <div data-testid="mock-plots-form-adapter" />),
}));

describe('PlotsMutations Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the Mutations component with correct props', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();
    const mockRecord: PlotsModel = {
      id: '1',
      name: 'Test Plot',
      associationType: 'ELEMENT',
      plotType: 'BAR_DIAGRAM',
      configuration: {},
    };

    render(
      <MunMutations
        recordToManage={mockRecord}
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isParentLoading
        onFormChange={mockOnFormChange}
        isFormOpen
        formTitle="Edit Test Plot"
      />,
    );

    expect(Mutations).toHaveBeenCalledTimes(1);
    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.FormComponent).toBe(PlotsFormAdapter);
    expect(mutationsProps.initialData).toEqual(mockRecord);
    expect(mutationsProps.isLoading).toBe(true);
    expect(mutationsProps.isOpen).toBe(true);
    expect(mutationsProps.onRequestClose).toBe(mockOnClosePanel);
    expect(mutationsProps.onChange).toBe(mockOnFormChange);
    expect(mutationsProps.formTitle).toBe('Edit Test Plot');
    expect(typeof mutationsProps.onSubmit).toBe('function');
  });

  it('applies default props when optional props are not provided', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Create New Plot"
      />,
    );

    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.initialData).toBeUndefined();
    expect(mutationsProps.isLoading).toBe(false);
    expect(typeof mutationsProps.onChange).toBe('function');
  });

  it('calls onFormSubmit when the Mutations component triggers onSubmit', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
        formTitle="Edit Plot"
      />,
    );

    const submitButton = screen.getByTestId('submit-button');
    await user.click(submitButton);

    expect(mockOnFormSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnFormSubmit).toHaveBeenCalledWith({
      name: 'Test Plot',
      associationType: 'ELEMENT',
      plotType: 'BAR_DIAGRAM',
      configuration: {},
    });
  });

  it('calls onClosePanel when the Mutations component triggers onRequestClose', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
        formTitle="Edit Plot"
      />,
    );

    const closeButton = screen.getByTestId('close-button');
    await user.click(closeButton);

    expect(mockOnClosePanel).toHaveBeenCalledTimes(1);
  });

  it('calls onFormChange when the Mutations component triggers onChange', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();

    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        onFormChange={mockOnFormChange}
        isFormOpen
        formTitle="Edit Plot"
      />,
    );

    const changeButton = screen.getByTestId('change-button');
    await user.click(changeButton);

    expect(mockOnFormChange).toHaveBeenCalledTimes(1);
    expect(mockOnFormChange).toHaveBeenCalledWith({
      name: 'Changed Plot',
      associationType: 'LAYER',
      plotType: 'PIE_CHART',
      configuration: {},
    });
  });

  it('executes the default onFormChange function', async () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    const user = userEvent.setup();
    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Create Plot"
      />,
    );

    await user.click(screen.getByTestId('change-button'));
    expect(Mutations).toHaveBeenCalledWith(
      expect.objectContaining({
        onChange: expect.any(Function),
      }),
      undefined,
    );
  });

  it('passes formTitle prop to Mutations component', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockFormTitle = 'Create New Plot';

    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
        formTitle={mockFormTitle}
      />,
    );

    expect(Mutations).toHaveBeenCalledWith(
      expect.objectContaining({
        formTitle: mockFormTitle,
      }),
      undefined,
    );
  });
});
