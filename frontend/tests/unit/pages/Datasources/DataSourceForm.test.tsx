import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useValidateUnique } from '../../../../src/hooks/useValidateUnique';
import DataSourceForm from '../../../../src/pages/DataSources/DataSourceForm';

jest.mock('../../../../src/hooks/useValidateUnique');

describe('DataSourceForm Component', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const user = userEvent.setup();

  const DATASOURCE_FIELDS_PREFIX = 'domains.dataSources.fields';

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
    expect(screen.getByTestId('sourceConfiguration.headers-field')).toBeInTheDocument();
    expect(screen.getByTestId('securityConfiguration.headers-field')).toBeInTheDocument();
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
      sourceConfiguration: { type: undefined, url: '', headers: [] },
      securityConfiguration: {
        type: undefined,
        authServer: '',
        clientId: '',
        clientSecret: '',
        headers: [],
      },
    });
  });

  it('should call onChange with updated form data when headers are added', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
      />,
    );

    const addHeaderButton = screen.getByTestId('sourceConfiguration.headers-add-button');
    await user.click(addHeaderButton);

    const keyInput = screen.getByTestId('sourceConfiguration.headers-key-0');
    const valueInput = screen.getByTestId('sourceConfiguration.headers-value-0');

    await user.type(keyInput, 'Test-Key');
    await user.type(valueInput, 'Test-Value');

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: '',
      sourceConfiguration: {
        type: undefined,
        url: '',
        headers: [{ key: 'Test-Key', value: 'Test-Value' }],
      },
      securityConfiguration: {
        type: undefined,
        authServer: '',
        clientId: '',
        clientSecret: '',
        headers: [],
      },
    });
  });

  it('should display "Saving..." when isLoading is true', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading />);

    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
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
  it('should call onChange with updated form data when security headers are added', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
      />,
    );

    const addHeaderButton = screen.getByTestId('securityConfiguration.headers-add-button');
    await user.click(addHeaderButton);

    const keyInput = screen.getByTestId('securityConfiguration.headers-key-0');
    const valueInput = screen.getByTestId('securityConfiguration.headers-value-0');

    await user.type(keyInput, 'Auth-Key');
    await user.type(valueInput, 'Auth-Value');

    expect(mockOnChange).toHaveBeenCalled();
    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: '',
      sourceConfiguration: {
        type: undefined,
        url: '',
        headers: [],
      },
      securityConfiguration: {
        type: undefined,
        authServer: '',
        clientId: '',
        clientSecret: '',
        headers: [{ key: 'Auth-Key', value: 'Auth-Value' }],
      },
    });
  });
});
