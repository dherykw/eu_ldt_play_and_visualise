import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataSourceForm from '../../../../../src/pages/DataSources/DataSourceForm';
import { useValidateUnique } from '../../../../../src/hooks/useValidateUnique';

jest.mock('../../../../../src/hooks/useValidateUnique');

describe('DataSourceForm Component', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const user = userEvent.setup();

  const DATASOURCE_FIELDS_PREFIX = 'domains.datasources.fields';

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    (useValidateUnique as jest.Mock).mockImplementation(() => ({
      validator: jest.fn().mockResolvedValue(true),
      isValidating: false,
    }));
  });

  it('should render without crashing', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

    expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`)).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url`),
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

    const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`);
    await user.type(nameInput, 'New Data Source Name');

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: 'New Data Source Name',
      sourceConfiguration: { type: undefined, url: '' },
      securityConfiguration: {
        type: undefined,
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

  it('should successfully submit the form with valid data and cover validation logic', async () => {
    (useValidateUnique as jest.Mock).mockImplementation(() => ({
      validator: jest.fn().mockResolvedValue(true),
      isValidating: false,
    }));

    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

    const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`);
    const urlInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url`);
    const sourceTypeSelect = screen.getByLabelText(
      `${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.type`,
    );
    const securityTypeSelect = screen.getByLabelText(
      `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type`,
    );
    const authServerInput = screen.getByLabelText(
      `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer`,
    );
    const clientIdInput = screen.getByLabelText(
      `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId`,
    );
    const clientSecretInput = screen.getByLabelText(
      `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret`,
    );

    await user.type(nameInput, 'New Data Source');
    await user.type(urlInput, 'https://example.com/source');

    await user.click(sourceTypeSelect);
    await user.click(await screen.findByText('EU LDT DATA PLATFORM'));

    await user.click(securityTypeSelect);
    await user.click(await screen.findByText('EU LDT IDENTITY MANAGEMENT'));

    await user.type(authServerInput, 'https://auth.example.com');
    await user.type(clientIdInput, 'test-client-id');
    await user.type(clientSecretInput, 'test-client-secret');

    fireEvent.submit(screen.getByTestId('data-source-form'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: 'New Data Source',
        sourceConfiguration: {
          type: 'EU_LDT_DATA_PLATFORM',
          url: 'https://example.com/source',
        },
        securityConfiguration: {
          type: 'EU_LDT_IDENTITY_MANAGEMENT',
          authServer: 'https://auth.example.com',
          clientId: 'test-client-id',
          clientSecret: 'test-client-secret',
        },
      });
    });
  });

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
    const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`);
    await user.type(nameInput, 'Updated Existing Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();
  });
});
