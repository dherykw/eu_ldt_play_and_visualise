import { act, fireEvent, render, screen } from '@testing-library/react';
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

    await act(async () => {
      fireEvent.change(urlInput, { target: { value: 'New Description' } });
    });

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('should display "Saving..." when isLoading is true', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading />);
    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  it('should call onSubmit with form data when submitted', async () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

    const nameInput = screen.getByLabelText('domains.datasources.fields.name');
    const urlInput = screen.getByLabelText('domains.datasources.fields.sourceConfiguration.url');
    const authServerInput = screen.getByLabelText(
      'domains.datasources.fields.securityConfiguration.authServer',
    );
    const clientIdInput = screen.getByLabelText(
      'domains.datasources.fields.securityConfiguration.clientId',
    );
    const clientSecretInput = screen.getByLabelText(
      'domains.datasources.fields.securityConfiguration.clientSecret',
    );

    await act(async () => {
      fireEvent.change(nameInput, { target: { value: 'Submitted Name' } });
      fireEvent.change(urlInput, { target: { value: 'https://example.com' } });
      fireEvent.change(authServerInput, { target: { value: 'https://auth.example.com' } });
      fireEvent.change(clientIdInput, { target: { value: 'my-client-id' } });
      fireEvent.change(clientSecretInput, { target: { value: 'my-secret' } });
    });

    const sourceTypeSelect = screen.getByLabelText(
      'domains.datasources.fields.sourceConfiguration.type',
    );
    fireEvent.mouseDown(sourceTypeSelect);
    const sourceTypeOption = await screen.findByText('EU LDT DATA PLATFORM');
    fireEvent.click(sourceTypeOption);

    // Select security type
    const securityTypeSelect = screen.getByLabelText(
      'domains.datasources.fields.securityConfiguration.type',
    );
    fireEvent.mouseDown(securityTypeSelect);
    const securityTypeOption = await screen.findByText('EU LDT IDENTITY MANAGEMENT');
    fireEvent.click(securityTypeOption);

    // Submit the form
    const saveButton = screen.getByRole('button', { name: 'common.save' });
    await act(async () => {
      fireEvent.click(saveButton);
    });

    expect(mockOnSubmit).toHaveBeenCalledTimes(1);
    expect(mockOnSubmit).toHaveBeenCalledWith({
      name: 'Submitted Name',
      sourceConfiguration: {
        type: 'EU_LDT_DATA_PLATFORM',
        url: 'https://example.com',
      },
      securityConfiguration: {
        type: 'EU_LDT_IDENTITY_MANAGEMENT',
        authServer: 'https://auth.example.com',
        clientId: 'my-client-id',
        clientSecret: 'my-secret',
      },
    });
  });

  it('should call onCancel when cancel button is clicked', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);
    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('should disable save button if no changes in edit context', () => {
    const initialData = {
      name: 'Existing Name',
      sourceConfiguration: { type: 'EU_LDT_DATA_PLATFORM', url: 'url' },
      securityConfiguration: {
        type: 'EU_LDT_IDENTITY_MANAGEMENT',
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    };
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
    const initialData = {
      name: 'Existing Name',
      sourceConfiguration: { type: 'EU_LDT_DATA_PLATFORM', url: 'url' },
      securityConfiguration: {
        type: 'EU_LDT_IDENTITY_MANAGEMENT',
        authServer: '',
        clientId: '',
        clientSecret: '',
      },
    };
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
      fireEvent.change(nameInput, { target: { value: 'Updated Name' } });
    });
    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();
  });
});
