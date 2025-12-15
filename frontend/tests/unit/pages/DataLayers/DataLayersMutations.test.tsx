// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MunMutations from '../../../../src/pages/DataLayers/DataLayersMutations';
import Mutations from '../../../../src/components/Forms/Mutations';
import { DataLayerModel } from '../../../../src/models/dataLayers.model';
import { DataLayersFormAdapter } from '../../../../src/pages/DataLayers/DataLayersForm';

// Mock the Mutations component
jest.mock('../../../../src/components/Forms/Mutations', () => ({
  __esModule: true,
  default: jest.fn(
    ({ FormComponent, initialData, onSubmit, isLoading, isOpen, onRequestClose, onChange }) => (
      <div data-testid="mock-mutations">
        {FormComponent && <FormComponent />}
        <div data-testid="initial-data">{JSON.stringify(initialData)}</div>
        <button
          data-testid="submit-button"
          type="button"
          onClick={() => {
            const formData = {
              name: 'Test DataLayer',
              owner: 'owner-id',
              dataSource: 'ds-id',
              type: 'BASE',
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
              name: 'Changed DataLayer',
              owner: 'owner-id',
              dataSource: 'ds-id',
              type: 'BASE',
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

// Mock the DataLayersFormAdapter
jest.mock('../../../../src/pages/DataLayers/DataLayersForm', () => ({
  DataLayersFormAdapter: jest.fn(() => <div data-testid="mock-datalayers-form-adapter" />),
}));

describe('DataLayersMutations Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the Mutations component with correct props', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();
    const mockRecord: DataLayerModel = {
      id: '1',
      name: 'Test DataLayer',
      owner: 'test-owner-id',
      dataSource: { id: 'test-datasource-id', name: 'Test DataSource' },
      type: 'BASE',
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
        formTitle="Edit DataLayer"
      />,
    );

    expect(Mutations).toHaveBeenCalledTimes(1);
    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.FormComponent).toBe(DataLayersFormAdapter);
    expect(mutationsProps.initialData).toEqual(mockRecord);
    expect(mutationsProps.isLoading).toBe(true);
    expect(mutationsProps.isOpen).toBe(true);
    expect(mutationsProps.onRequestClose).toBe(mockOnClosePanel);
    expect(mutationsProps.onChange).toBe(mockOnFormChange);
    expect(mutationsProps.formTitle).toBe('Edit DataLayer');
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
        formTitle="Create DataLayer"
      />,
    );

    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.initialData).toBeUndefined();
    expect(mutationsProps.isLoading).toBe(false);
    expect(mutationsProps.formTitle).toBe('Create DataLayer');
    expect(typeof mutationsProps.onChange).toBe('function'); // Expect the default function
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
        formTitle="Create DataLayer"
      />,
    );

    const submitButton = screen.getByTestId('submit-button');
    await user.click(submitButton);

    expect(mockOnFormSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnFormSubmit).toHaveBeenCalledWith({
      name: 'Test DataLayer',
      owner: 'owner-id',
      dataSource: 'ds-id',
      type: 'BASE',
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
        formTitle="Create DataLayer"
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
        formTitle="Create DataLayer"
      />,
    );

    const changeButton = screen.getByTestId('change-button');
    await user.click(changeButton);

    expect(mockOnFormChange).toHaveBeenCalledTimes(1);
    expect(mockOnFormChange).toHaveBeenCalledWith({
      name: 'Changed DataLayer',
      owner: 'owner-id',
      dataSource: 'ds-id',
      type: 'BASE',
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
        formTitle="Create DataLayer"
      />,
    );

    // Simulate Mutations calling its onChange with the default onFormChange
    await user.click(screen.getByTestId('change-button'));
    // Assert that the onChange prop of the mocked Mutations component was called
    expect(Mutations).toHaveBeenCalledWith(
      expect.objectContaining({
        onChange: expect.any(Function),
      }),
      undefined,
    );
  });
});
