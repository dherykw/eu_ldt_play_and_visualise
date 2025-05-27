import { render, screen, fireEvent, act } from '@testing-library/react';
import DataSourceForm from '../../../../src/pages/DataSources/DataSourceForm';

describe('DataSourceForm Component', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
  });

  it('should render without crashing', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);
    expect(screen.getByLabelText('domains.datasources.fields.name')).toBeInTheDocument();
    expect(
      screen.getByLabelText('domains.datasources.fields.sourceConfiguration.url'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
  });

  it('should call onChange with updated form data when a field changes', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
      />,
    );

    const nameInput = screen.getByLabelText('domains.datasources.fields.name');
    const urlInput = screen.getByLabelText('domains.datasources.fields.sourceConfiguration.url');

    await act(async () => {
      fireEvent.change(nameInput, { target: { value: 'New Data Source Name' } });
    });

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: 'New Data Source Name',
      sourceConfiguration: { type: undefined, url: '' },
      securityConfiguration: {
        type: 'EU_LDT_IDENTITY_MANAGEMENT',
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    });

    await act(async () => {
      fireEvent.change(urlInput, { target: { value: 'New Description' } });
    });

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: 'New Data Source Name',
      sourceConfiguration: { type: undefined, url: 'New Description' },
      securityConfiguration: {
        type: 'EU_LDT_IDENTITY_MANAGEMENT',
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    });
  });

  it('should display "Saving..." when isLoading is true', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading />);
    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  // it.skip('should call onSubmit with form data when submitted', async () => {
  //   render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

  //   const nameInput = screen.getByLabelText('domains.datasources.fields.name');
  //   const urlInput = screen.getByLabelText('domains.datasources.fields.sourceConfiguration.url');
  //   const saveButton = screen.getByRole('button', { name: 'common.save' });
  //   const sourceTypeInput = screen.getByLabelText(
  //     'domains.datasources.fields.sourceConfiguration.type',
  //   );
  //   const securityTypeInput = screen.getByLabelText(
  //     'domains.datasources.fields.securityConfiguration.type',
  //   );
  //   const authServerInput = screen.getByLabelText(
  //     'domains.datasources.fields.securityConfiguration.authServer',
  //   );
  //   const clientIdInput = screen.getByLabelText(
  //     'domains.datasources.fields.securityConfiguration.clientId',
  //   );
  //   const clientSecretInput = screen.getByLabelText(
  //     'domains.datasources.fields.securityConfiguration.clientSecret',
  //   );

  //   await act(async () => {
  //     fireEvent.change(nameInput, { target: { value: 'Submitted Name' } });
  //     fireEvent.change(urlInput, { target: { value: 'Submitted Description' } });
  //     fireEvent.change(sourceTypeInput, { target: { value: 'EU_LDT_DATA_PLATFORM' } });
  //     fireEvent.change(securityTypeInput, { target: { value: 'EU_LDT_IDENTITY_MANAGEMENT' } });
  //     fireEvent.change(authServerInput, { target: { value: 'http://localhost:8080/auth' } });
  //     fireEvent.change(clientIdInput, { target: { value: 'test-client' } });
  //     fireEvent.change(clientSecretInput, { target: { value: 'test-secret' } });
  //     fireEvent.click(saveButton);
  //   });

  //   expect(mockOnSubmit).toHaveBeenCalledTimes(1);
  //   expect(mockOnSubmit).toHaveBeenCalledWith(
  //     {
  //       name: 'Submitted Name',
  //       sourceConfiguration: {
  //         type: 'EU_LDT_DATA_PLATFORM',
  //         url: 'Submitted Description',
  //       },
  //       securityConfiguration: {
  //         type: 'EU_LDT_IDENTITY_MANAGEMENT',
  //         authServer: '',
  //         clientId: '',
  //         clientSecret: '',
  //       },
  //     },
  //     expect.any(Object),
  //   );
  // });

  it('should call onCancel when cancel button is clicked', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('should disable save button if no changes in edit context', () => {
    const initialData = { name: 'Existing Name', url: 'Existing Description' };
    render(
      <DataSourceForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
      />,
    );
    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should enable save button if changes are made in edit context', async () => {
    const initialData = { name: 'Existing Name', url: 'Existing Description' };
    render(
      <DataSourceForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
      />,
    );
    const nameInput = screen.getByLabelText('domains.datasources.fields.name');
    await act(async () => {
      fireEvent.change(nameInput, { target: { value: 'Updated Existing Name' } });
    });
    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();
  });
});
