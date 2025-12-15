// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Mutations from '../../../../src/components/Forms/Mutations';
import DataSourceMutations from '../../../../src/pages/DataSources/DataSourceMutations';
import {
  DataSourceFormAdapter,
  DataSourceFormData,
} from '../../../../src/pages/DataSources/DataSourceForm';
import { DataSourceModel } from '../../../../src/models/datasources.model';
import { SourceType, SecurityType } from '../../../../src/config/config.const';

// Mock the generic Mutations component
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
            const formData: DataSourceFormData = {
              name: 'Submitted Data',
              sourceConfiguration: {
                type: SourceType.EU_LDT_DATA_PLATFORM,
                url: 'https://test.com',
              },
              securityConfiguration: {
                type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
                authServer: '',
                clientId: '',
                clientSecret: '',
              },
            } as DataSourceFormData;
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
          onClick={() => onChange?.({ id: '1', name: 'Changed DataSource' })}
        >
          Change
        </button>
      </div>
    ),
  ),
}));

const MockedMutations = jest.mocked(Mutations);

describe('DataSourceMutations', () => {
  const mockOnFormSubmit = jest.fn();
  const mockOnClosePanel = jest.fn();
  const mockOnFormChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should pass formTitle to Mutations component', () => {
    const mockFormTitle = 'Create New Data Source';
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle={mockFormTitle}
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        formTitle: mockFormTitle,
      }),
      undefined,
    );
  });

  it('should render the generic Mutations component', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );
    expect(screen.getByTestId('mock-mutations')).toBeInTheDocument();
    expect(MockedMutations).toHaveBeenCalledTimes(1);
  });

  it('should pass DataSourceFormAdapter as the FormComponent prop to Mutations', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        FormComponent: DataSourceFormAdapter,
      }),
      undefined,
    );
  });

  it('should pass recordToManage as initialData to Mutations', () => {
    const record: DataSourceModel = {
      id: '1',
      name: 'Test Record',
      sourceConfiguration: {
        type: SourceType.EU_LDT_DATA_PLATFORM,
        url: 'https://test.com',
      },
      securityConfiguration: {
        type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    } as DataSourceModel;
    render(
      <DataSourceMutations
        recordToManage={record}
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
        formTitle="Edit Data Source"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        initialData: record,
      }),
      undefined,
    );
  });

  it('should pass isParentLoading as isLoading to Mutations', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isParentLoading
        isFormOpen
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        isLoading: true,
      }),
      undefined,
    );
  });

  it('should pass onClosePanel as onRequestClose to Mutations', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        onRequestClose: mockOnClosePanel,
      }),
      undefined,
    );
  });

  it('should pass onFormChange as onChange to Mutations', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        onFormChange={mockOnFormChange}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        onChange: mockOnFormChange,
      }),
      undefined,
    );
  });

  it('should call onFormSubmit with only formData when Mutations triggers submission', async () => {
    const user = userEvent.setup();
    const formData: DataSourceFormData = {
      name: 'Submitted Data',
      sourceConfiguration: { type: SourceType.EU_LDT_DATA_PLATFORM, url: 'https://test.com' },
      securityConfiguration: {
        type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    };
    const originalData: DataSourceModel = {
      id: '123',
      name: 'Original Data',
      sourceConfiguration: {
        type: SourceType.EU_LDT_DATA_PLATFORM,
        url: 'https://original.com',
      },
      securityConfiguration: {
        type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    } as DataSourceModel;

    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        recordToManage={originalData}
        isFormOpen
        formTitle="Edit Data Source"
      />,
    );

    // Simulate Mutations calling its onSubmit
    await user.click(screen.getByTestId('submit-button'));

    expect(mockOnFormSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnFormSubmit).toHaveBeenCalledWith(formData);
  });

  // isOpen Logic
  it('should pass isOpen as true when recordToManage is provided', () => {
    const record: DataSourceModel = {
      id: '1',
      name: 'Test Record',
      sourceConfiguration: {
        type: SourceType.EU_LDT_DATA_PLATFORM,
        url: 'https://test.com',
      },
      securityConfiguration: {
        type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    } as DataSourceModel;
    render(
      <DataSourceMutations
        recordToManage={record}
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
        formTitle="Edit Data Source"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
      }),
      undefined,
    );
  });

  it('should pass isOpen as true when isParentLoading is true', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isParentLoading
        isFormOpen
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
      }),
      undefined,
    );
  });

  it('should pass isOpen as false when neither recordToManage nor isParentLoading is provided', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: false,
      }),
      undefined,
    );
  });

  it('should pass isOpen as true when isFormOpen is true (for create scenario)', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen
        formTitle="Create Data Source"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: true,
      }),
      undefined,
    );
  });

  it('should pass isOpen as false when isFormOpen is false (for create scenario)', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        isOpen: false,
      }),
      undefined,
    );
  });

  // Default Props
  it('should use default props if not provided', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );

    expect(MockedMutations).toHaveBeenCalledTimes(1);
    const [props] = MockedMutations.mock.calls[0];
    expect(props.initialData).toBeUndefined();
    expect(props.isLoading).toBe(false);
    expect(props.onChange).toEqual(expect.any(Function));
  });

  it('executes the default onFormChange function', async () => {
    const user = userEvent.setup();
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false}
        formTitle="Test Form"
      />,
    );

    // Simulate Mutations calling its onChange with the default onFormChange
    await user.click(screen.getByTestId('change-button'));
    // Assert that the onChange prop of the mocked Mutations component was called
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        onChange: expect.any(Function),
      }),
      undefined,
    );
  });
});
