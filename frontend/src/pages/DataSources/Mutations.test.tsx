import { render, screen, fireEvent } from '@testing-library/react';
import Mutations from './Mutations';
import { DataSourceModel } from '../../models/datasources.model';
import { DataSourceFormData } from './DataSourceForm';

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
    expect(screen.getByText('Edit Data Source')).toBeInTheDocument();
  });

  // it.skip('calls onFormSubmit when the form is submitted', async () => {
  //   render(<MockMutations />);
  //   // Simulate form submission (replace with actual form interaction)
  //   const nameInput = screen.getByRole('textbox', { name: /Name/i });
  //   fireEvent.change(nameInput, { target: { value: 'Test Data Source' } });
  //   const submitButton = screen.getByRole('button', { name: 'common.save' });
  //   fireEvent.click(submitButton);
  //   await screen.findByText('common.saving');
  //   expect(submitMock).toHaveBeenCalled();
  // });

  it('calls onClosePanel when the request close is triggered', () => {
    render(<MockMutations />);
    // Simulate request close (replace with actual close interaction)
    const closeButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(closeButton);
    expect(closeMock).toHaveBeenCalled();
  });

  it('displays the correct title based on whether recordToManage is present', () => {
    render(<MockMutations />);
    expect(screen.getByText('Create Data Source')).toBeInTheDocument();

    const record: DataSourceModel = {
      id: '1',
      name: 'Test Data Source',
    };
    render(<MockMutations recordToManage={record} />);
    expect(screen.getByText('Edit Data Source')).toBeInTheDocument();
  });
});

interface MutationsProps {
  recordToManage?: DataSourceModel;
  onFormSubmit: (formData: DataSourceFormData) => Promise<void> | void;
  onClosePanel: () => void;
  isParentLoading?: boolean;
}
