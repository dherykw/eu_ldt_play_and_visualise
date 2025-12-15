// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MunMutations from '../../../../src/pages/Municipalities/MunicipalitiesMutations';
import Mutations from '../../../../src/components/Forms/Mutations';
import { MunicipalitiesFormAdapter } from '../../../../src/pages/Municipalities/MunicipalitiesForm';
import {
  MunicipalitiesModel,
  GeographicalBoundary,
} from '../../../../src/models/municipalities.model';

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
          onClick={() => onSubmit({ id: '1', name: 'Test Municipality' })}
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
          onClick={() => onChange?.({ id: '1', name: 'Changed Municipality' })}
        >
          Change
        </button>
      </div>
    ),
  ),
}));

// Mock the MunicipalitiesFormAdapter
jest.mock('../../../../src/pages/Municipalities/MunicipalitiesForm', () => ({
  MunicipalitiesFormAdapter: jest.fn(() => <div data-testid="mock-municipalities-form-adapter" />),
}));

describe('MunMutations Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the Mutations component with correct props', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();
    const mockGeographicalBoundary: GeographicalBoundary = {
      minLatitude: 0,
      minLongitude: 0,
      maxLatitude: 10,
      maxLongitude: 10,
    };
    const mockRecord: MunicipalitiesModel = {
      id: '1',
      name: 'Test Mun',
      region: 'Test Region',
      geographicalBoundary: mockGeographicalBoundary,
      dataSources: [],
      createdAt: '2023-01-01T00:00:00Z',
      updatedAt: '2023-01-01T00:00:00Z',
    };

    render(
      <MunMutations
        recordToManage={mockRecord}
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isParentLoading
        onFormChange={mockOnFormChange}
        isFormOpen
        formTitle="Test Form"
      />,
    );

    expect(Mutations).toHaveBeenCalledTimes(1);
    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.FormComponent).toBe(MunicipalitiesFormAdapter);
    expect(mutationsProps.initialData).toEqual(mockRecord);
    expect(mutationsProps.isLoading).toBe(true);
    expect(mutationsProps.isOpen).toBe(true);
    expect(mutationsProps.onRequestClose).toBe(mockOnClosePanel);
    expect(mutationsProps.onChange).toBe(mockOnFormChange);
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
        formTitle="Test Form"
      />,
    );

    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];

    expect(mutationsProps.initialData).toBeUndefined();
    expect(mutationsProps.isLoading).toBe(false);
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
        formTitle="Test Form"
      />,
    );

    const submitButton = screen.getByTestId('submit-button');
    await user.click(submitButton);

    expect(mockOnFormSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnFormSubmit).toHaveBeenCalledWith({ id: '1', name: 'Test Municipality' });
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
        formTitle="Test Form"
      />,
    );

    const closeButton = screen.getByTestId('close-button');
    await user.click(closeButton);

    expect(mockOnClosePanel).toHaveBeenCalledTimes(1);
  });

  it('calls onFormChange when the Mutations component triggers onChange', async () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();

    render(
      <MunMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        onFormChange={mockOnFormChange}
        isFormOpen
        formTitle="Test Form"
      />,
    );

    const mutationsProps = (Mutations as jest.MockedFunction<typeof Mutations>).mock.calls[0][0];
    mutationsProps.onChange?.({ id: '1', name: 'Changed Municipality' });

    expect(mockOnFormChange).toHaveBeenCalledTimes(1);
    expect(mockOnFormChange).toHaveBeenCalledWith({ id: '1', name: 'Changed Municipality' });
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
        formTitle="Test Form"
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
