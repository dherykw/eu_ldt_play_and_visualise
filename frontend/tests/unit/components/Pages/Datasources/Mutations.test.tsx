import { render, screen, fireEvent } from '@testing-library/react';
import Mutations from '../../../../../src/pages/DataSources/Mutations';
import { DataSourceModel } from '../../../../../src/models/datasources.model';
import { DataSourceFormData } from '../../../../../src/pages/DataSources/DataSourceForm';

const submitMock = jest.fn();
const closeMock = jest.fn();

function MockMutations({ recordToManage, isParentLoading }: Partial<MutationsProps>) {
  return (
    <Mutations
      recordToManage={recordToManage}
      onFormSubmit={submitMock}
      onClosePanel={closeMock}
      isParentLoading={isParentLoading}
    />
  );
}

describe('Mutations Component', () => {
  it('renders without crashing', () => {
    render(<MockMutations />);
  });

  it('renders with recordToManage prop', () => {
    const record: DataSourceModel = {
      id: '1',
      name: 'Test Data Source',
    };
    render(<MockMutations recordToManage={record} />);
    expect(screen.getByText('Data Source Information')).toBeInTheDocument();
  });

  it('calls onClosePanel when the request close is triggered', () => {
    render(<MockMutations />);
    // Simulate request close (replace with actual close interaction)
    const closeButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(closeButton);
    expect(closeMock).toHaveBeenCalled();
  });
});

interface MutationsProps {
  recordToManage?: DataSourceModel;
  onFormSubmit: (formData: DataSourceFormData) => Promise<void> | void;
  onClosePanel: () => void;
  isParentLoading?: boolean;
}
