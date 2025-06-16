import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Mutations from '../../../../../src/components/Forms/Mutations';
import type { MutationsProps } from '../../../../../src/components/Forms/Mutations';
import DataSourceMutations from '../../../../../src/pages/DataSources/DataSourceMutations';
import {
  DataSourceFormAdapter,
  DataSourceFormData,
} from '../../../../../src/pages/DataSources/DataSourceForm';
import { DataSourceModel } from '../../../../../src/models/datasources.model';
import { SourceType, SecurityType } from '../../../../../src/config/config.const';

// Mock the generic Mutations component
function MockMutationsComponent({
  FormComponent,
  initialData,
  onSubmit,
}: MutationsProps<DataSourceFormData, DataSourceModel>) {
  return (
    <div data-testid="mock-mutations">
      <button
        type="button"
        data-testid="mutations-submit-button"
        onClick={() => {
          const formData: DataSourceFormData = {
            name: 'Submitted Data',
            sourceConfiguration: {
              type: SourceType.EU_LDT_DATA_PLATFORM,
              url: 'http://test.com',
            },
            securityConfiguration: {
              type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
              authServer: '',
              clientId: '',
              clientSecret: '',
            },
          } as DataSourceFormData;
          onSubmit(formData, initialData);
        }}
      >
        Submit
      </button>
      {FormComponent && (
        <FormComponent onSubmit={() => {}} onCancel={() => {}} isLoading={false} formTitle="" />
      )}
    </div>
  );
}

jest.mock('../../../../../src/components/Forms/Mutations', () => jest.fn(MockMutationsComponent));

const MockedMutations = jest.mocked(Mutations);

describe('DataSourceMutations', () => {
  const mockOnFormSubmit = jest.fn();
  const mockOnClosePanel = jest.fn();
  const mockOnFormChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Basic Rendering
  it('should render the generic Mutations component', () => {
    render(
      <DataSourceMutations
        onFormSubmit={mockOnFormSubmit}
        onClosePanel={mockOnClosePanel}
        isFormOpen={false} // Default to false for basic rendering unless specified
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
      />,
    );
    expect(MockedMutations).toHaveBeenCalledWith(
      expect.objectContaining({
        FormComponent: DataSourceFormAdapter,
      }),
      undefined,
    );
  });

  // Prop Passing and Adaptation
  it('should pass recordToManage as initialData to Mutations', () => {
    const record: DataSourceModel = {
      id: '1',
      name: 'Test Record',
      sourceConfiguration: {
        type: SourceType.EU_LDT_DATA_PLATFORM,
        url: 'http://test.com',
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
        isFormOpen // Should be true for edit scenario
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
        isFormOpen // Should be true when parent is loading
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
      sourceConfiguration: { type: SourceType.EU_LDT_DATA_PLATFORM, url: 'http://test.com' },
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
        url: 'http://original.com',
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
        isFormOpen // Should be true for edit scenario
      />,
    );

    // Simulate Mutations calling its onSubmit
    await user.click(screen.getByTestId('mutations-submit-button'));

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
        url: 'http://test.com',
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
        isFormOpen // Should be true for edit scenario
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
        isFormOpen // Should be true when parent is loading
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
        onFormChange={() => {}} // Explicitly pass an empty function for onFormChange
        isFormOpen={false} // Should be false when neither record nor loading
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
        isFormOpen // This test case is specifically for when isFormOpen is true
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
        isFormOpen={false} // This test case is specifically for when isFormOpen is false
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
        onFormChange={() => {}} // Explicitly pass an empty function for onFormChange
        isFormOpen={false} // Default to false for default props test
      />,
    );

    expect(MockedMutations).toHaveBeenCalledTimes(1);
    const [props] = MockedMutations.mock.calls[0];
    expect(props.initialData).toBeUndefined();
    expect(props.isLoading).toBe(false);
    expect(props.onChange).toEqual(expect.any(Function));
  });
});
