// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportsMutations from '../../../../src/pages/Report/ReportsMutations';
import ReportsFormManager from '../../../../src/pages/Report/ReportsForm/ReportsFormManager';
import { ReportsFormAdapter } from '../../../../src/pages/Report/ReportsForm/ReportsForm';
import { ReportsModel } from '../../../../src/models/reports.model';

jest.mock('../../../../src/pages/Report/ReportsForm/ReportsFormManager', () => ({
  __esModule: true,
  default: jest.fn(
    ({ FormComponent, initialData, onSubmit, isLoading, isOpen, onRequestClose, onChange }) => (
      <div data-testid="mock-reports-form-manager">
        {FormComponent && <FormComponent />}
        <div data-testid="initial-data">{JSON.stringify(initialData)}</div>
        <button
          data-testid="submit-button"
          type="button"
          onClick={() => onSubmit({ name: 'Test Report Submit' })}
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
          onClick={() => onChange?.({ name: 'Changed Report' })}
        >
          Change
        </button>
      </div>
    ),
  ),
}));

jest.mock('../../../../src/pages/Report/ReportsForm/ReportsForm', () => ({
  ReportsFormAdapter: jest.fn(() => <div data-testid="mock-reports-form-adapter" />),
}));

describe('ReportsMutations Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the ReportsFormManager component with correct props', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();
    const mockRecord: ReportsModel = {
      id: '1',
      name: 'Test Report',
      description: 'Test Description',
      instances: 5,
      map_id: 'map1',
      owner_id: 'owner1',
      scope: 'PUBLIC',
      layers: [],
      plots: [],
      frecuency: 'daily',
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-02'),
    };

    render(
      <ReportsMutations
        formTitle="Edit Report"
        recordToManage={mockRecord}
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isParentLoading
        onFormChange={mockOnFormChange}
        isFormOpen
      />,
    );

    expect(ReportsFormManager).toHaveBeenCalledTimes(1);
    const mutationsProps = (ReportsFormManager as jest.MockedFunction<typeof ReportsFormManager>)
      .mock.calls[0][0];

    expect(mutationsProps.FormComponent).toBe(ReportsFormAdapter);
    expect(mutationsProps.initialData).toEqual(mockRecord);
    expect(mutationsProps.isLoading).toBe(true);
    expect(mutationsProps.isOpen).toBe(true);
    expect(mutationsProps.onRequestClose).toBe(mockOnClosePanel);
    expect(mutationsProps.onChange).toBe(mockOnFormChange);
    expect(typeof mutationsProps.onSubmit).toBe('function');
  });

  it('applies default props to ReportsFormManager when optional props are not provided', () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <ReportsMutations
        formTitle="Create Report"
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
      />,
    );

    const mutationsProps = (ReportsFormManager as jest.MockedFunction<typeof ReportsFormManager>)
      .mock.calls[0][0];

    expect(mutationsProps.initialData).toBeUndefined();
    expect(mutationsProps.isLoading).toBe(false);
    expect(typeof mutationsProps.onChange).toBe('function');
  });

  it('calls onFormSubmit when the ReportsFormManager component triggers onSubmit', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <ReportsMutations
        formTitle="Submit Report"
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
      />,
    );

    const submitButton = screen.getByTestId('submit-button');
    await user.click(submitButton);

    expect(mockOnFormSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnFormSubmit).toHaveBeenCalledWith({ name: 'Test Report Submit' });
  });

  it('calls onClosePanel when the ReportsFormManager component triggers onRequestClose', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    render(
      <ReportsMutations
        formTitle="Close Report"
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
      />,
    );

    const closeButton = screen.getByTestId('close-button');
    await user.click(closeButton);

    expect(mockOnClosePanel).toHaveBeenCalledTimes(1);
  });

  it('calls onFormChange when the ReportsFormManager component triggers onChange', async () => {
    const user = userEvent.setup();
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();
    const mockOnFormChange = jest.fn();

    render(
      <ReportsMutations
        formTitle="Change Report"
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        onFormChange={mockOnFormChange}
        isFormOpen
      />,
    );

    const changeButton = screen.getByTestId('change-button');
    await user.click(changeButton);

    expect(mockOnFormChange).toHaveBeenCalledTimes(1);
    expect(mockOnFormChange).toHaveBeenCalledWith({ name: 'Changed Report' });
  });

  it('executes the default onFormChange function', async () => {
    const mockOnFormSubmit = jest.fn();
    const mockOnClosePanel = jest.fn();

    const user = userEvent.setup();
    render(
      <ReportsMutations
        formTitle="Default Form"
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
      />,
    );

    await user.click(screen.getByTestId('change-button'));
    expect(ReportsFormManager).toHaveBeenCalledWith(
      expect.objectContaining({
        onChange: expect.any(Function),
      }),
      undefined,
    );
  });
});
