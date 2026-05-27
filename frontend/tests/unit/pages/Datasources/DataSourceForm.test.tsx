// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useValidateUnique } from '../../../../src/hooks/useValidateUnique';
import DataSourceForm, {
  DataSourceFormAdapter,
} from '../../../../src/pages/DataSources/DataSourceForm';

jest.mock('../../../../src/hooks/useValidateUnique');

function MockUnsavedChangesGuard() {
  return null;
}
MockUnsavedChangesGuard.displayName = 'MockUnsavedChangesGuard';
jest.mock('../../../../src/components/Forms/UnsavedChangesGuard', () => ({
  __esModule: true,
  default: MockUnsavedChangesGuard,
}));

describe('DataSourceForm Component', () => {
  jest.setTimeout(30000);
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const user = userEvent.setup();

  const DATASOURCE_FIELDS_PREFIX = 'domains.dataSources.fields';
  const COMMON_ERRORS_PREFIX = 'common';

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    (useValidateUnique as jest.Mock).mockImplementation(() => ({
      validator: jest.fn().mockResolvedValue(true),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    }));
  });

  afterEach(async () => {
    // Wait for any pending state updates to complete
    await waitFor(() => {}, { timeout: 100 });
  });

  it('should render without crashing', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Form Title"
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
    });

    expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url *`),
    ).toBeInTheDocument();
    expect(screen.getByTestId('sourceConfiguration.headers-field')).toBeInTheDocument();
    expect(screen.getByTestId('securityConfiguration.headers-field')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
  });

  it('should render formTitle in FormHeader', async () => {
    const mockFormTitle = 'Create New Data Source';
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle={mockFormTitle}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText(mockFormTitle)).toBeInTheDocument();
    });

    expect(screen.getByText(mockFormTitle)).toBeInTheDocument();
  });

  it('should call onChange with updated form data when a field changes', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
        formTitle="Test Form Title"
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`);
    await user.type(nameInput, 'New Data Source Name');

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: 'New Data Source Name',
      sourceConfiguration: { type: undefined, url: '', headers: [] },
      securityConfiguration: {
        type: undefined,
        authServer: undefined,
        clientId: undefined,
        clientSecret: undefined,
        headers: [],
      },
      attribution: '',
    });
  });

  it('should call onChange with updated form data when headers are added', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
        formTitle="Test Form Title"
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('sourceConfiguration.headers-add-button')).toBeInTheDocument();
    });

    const addHeaderButton = screen.getByTestId('sourceConfiguration.headers-add-button');
    await user.click(addHeaderButton);

    const keyInput = screen.getByTestId('sourceConfiguration.headers-key-0');
    const valueInput = screen.getByTestId('sourceConfiguration.headers-value-0');

    await user.type(keyInput, 'Test-Key');
    await user.type(valueInput, 'Test-Value');

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: '',
      sourceConfiguration: {
        type: undefined,
        url: '',
        headers: [{ key: 'Test-Key', value: 'Test-Value' }],
      },
      securityConfiguration: {
        type: undefined,
        authServer: undefined,
        clientId: undefined,
        clientSecret: undefined,
        headers: [],
      },
      attribution: '',
    });
  });

  it('should display "Saving..." when isLoading is true', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading
        formTitle="Test Form Title"
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  it('should call onCancel when cancel button is clicked', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Form Title"
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButton);

    let discardDialog;
    await waitFor(() => {
      discardDialog = screen.getByRole('dialog', { name: 'cancel.cancelTitle' });
      expect(discardDialog).toBeInTheDocument();
    });

    const discardButton = within(discardDialog as unknown as HTMLElement).getByRole('button', {
      name: 'common.discard',
    });
    await act(async () => {
      fireEvent.click(discardButton);
    });

    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  it('should disable save button if no changes in edit context', async () => {
    const initialData = { name: 'Existing Name', url: 'Existing Description' };
    render(
      <DataSourceForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Edit Data Source"
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    });

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should enable save button if changes are made in edit context', async () => {
    const initialData = {
      name: 'Existing Name',
      sourceConfiguration: { type: 'EXTERNAL' as never, url: 'http://existing.url' },
      securityConfiguration: { type: 'OTHER' as never },
    };
    render(
      <DataSourceForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Edit Data Source"
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`);
    await user.type(nameInput, 'Updated Existing Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
  });
  it('should call onChange with updated form data when security headers are added', async () => {
    render(
      <DataSourceForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
        formTitle="Test Form Title"
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('securityConfiguration.headers-add-button')).toBeInTheDocument();
    });

    const addHeaderButton = screen.getByTestId('securityConfiguration.headers-add-button');
    await user.click(addHeaderButton);

    const keyInput = screen.getByTestId('securityConfiguration.headers-key-0');
    const valueInput = screen.getByTestId('securityConfiguration.headers-value-0');

    await user.type(keyInput, 'Auth-Key');
    await user.type(valueInput, 'Auth-Value');

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
    });

    expect(mockOnChange).toHaveBeenLastCalledWith({
      name: '',
      sourceConfiguration: {
        type: undefined,
        url: '',
        headers: [],
      },
      securityConfiguration: {
        type: undefined,
        authServer: undefined,
        clientId: undefined,
        clientSecret: undefined,
        headers: [{ key: 'Auth-Key', value: 'Auth-Value' }],
      },
      attribution: '',
    });
  });

  describe('Security Configuration Type Behavior', () => {
    it('should correctly manage OAuth2-specific fields', async () => {
      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(
          screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`),
        ).toBeInTheDocument();
      });

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`,
      );

      // Initially, OAuth2 fields should not be in the document
      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret`),
      ).not.toBeInTheDocument();

      // Select EXTERNAL_OAUTH2
      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.EXTERNAL_OAUTH2'));

      // OAuth2 fields should now be visible
      const authServerInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer *`,
      );
      const clientIdInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId *`,
      );
      const clientSecretInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret *`,
      );

      expect(authServerInput).toBeInTheDocument();
      expect(clientIdInput).toBeInTheDocument();
      expect(clientSecretInput).toBeInTheDocument();

      // Type some values into OAuth2 fields
      await user.type(authServerInput, 'https://auth.server');
      await user.type(clientIdInput, 'test-client-id');
      await user.type(clientSecretInput, 'test-client-secret');

      await waitFor(() => {
        expect(mockOnChange).toHaveBeenCalled();
      });

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.OTHER'));

      // OAuth2 fields should be hidden again
      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret`),
      ).not.toBeInTheDocument();

      // Verify that onChange was called and values are cleared
      expect(mockOnChange).toHaveBeenCalled();
      const lastCallArgs = mockOnChange.mock.calls.at(-1)[0];
      expect(lastCallArgs.securityConfiguration.authServer).toBeUndefined();
      expect(lastCallArgs.securityConfiguration.clientId).toBeUndefined();
      expect(lastCallArgs.securityConfiguration.clientSecret).toBeUndefined();
    });

    it('should hide security headers field when securityConfiguration.type is OTHER', async () => {
      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(screen.getByTestId('securityConfiguration.headers-field')).toBeInTheDocument();
      });

      expect(screen.getByTestId('securityConfiguration.headers-field')).toBeInTheDocument();

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`,
      );

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.OTHER'));

      await waitFor(() => {
        expect(screen.queryByTestId('securityConfiguration.headers-field')).not.toBeInTheDocument();
      });

      expect(mockOnChange).toHaveBeenCalled();

      const lastCallArgs = mockOnChange.mock.calls.at(-1)[0];
      expect(lastCallArgs.securityConfiguration.headers).toEqual([]);

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.EXTERNAL_OAUTH2'));

      await waitFor(() => {
        expect(screen.getByTestId('securityConfiguration.headers-field')).toBeInTheDocument();
      });
    });

    it('should enforce required field validation for securityConfiguration.type', async () => {
      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(
          screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`),
        ).toBeInTheDocument();
      });

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`,
      );
      const saveButton = screen.getByRole('button', { name: 'common.save' });

      await user.type(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`), 'Test Name');
      await user.click(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.type *`),
      );
      await user.click(screen.getByText('domains.dataSources.sourceType.EXTERNAL'));
      await user.type(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url *`),
        'http://test.url',
      );

      await waitFor(() => {
        expect(saveButton).toBeDisabled();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.OTHER'));

      await waitFor(() => {
        expect(saveButton).not.toBeDisabled();
        expect(
          screen.queryByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${securityTypeSelect.id}-helper-text`,
          }),
        ).not.toBeInTheDocument();
      });
    });

    it('should enforce required field validation only when securityConfiguration.type is EXTERNAL_OAUTH2', async () => {
      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(
          screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`),
        ).toBeInTheDocument();
      });

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`,
      );
      const saveButton = screen.getByRole('button', { name: 'common.save' });

      fireEvent.change(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`), {
        target: { value: 'Test Name' },
      });
      await user.click(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.type *`),
      );
      await user.click(screen.getByText('domains.dataSources.sourceType.EXTERNAL'));
      fireEvent.change(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url *`),
        { target: { value: 'http://test.url' } },
      );

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.EXTERNAL_OAUTH2'));

      const authServerInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer *`,
      );
      const clientIdInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId *`,
      );
      const clientSecretInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret *`,
      );

      await waitFor(() => {
        expect(saveButton).toBeDisabled();
      });

      fireEvent.change(authServerInput, { target: { value: 'x' } });
      fireEvent.change(authServerInput, { target: { value: '' } });
      fireEvent.blur(authServerInput);

      fireEvent.change(clientIdInput, { target: { value: 'x' } });
      fireEvent.change(clientIdInput, { target: { value: '' } });
      fireEvent.blur(clientIdInput);

      fireEvent.change(clientSecretInput, { target: { value: 'x' } });
      fireEvent.change(clientSecretInput, { target: { value: '' } });
      fireEvent.blur(clientSecretInput);

      await waitFor(() => {
        expect(
          screen.getByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${authServerInput.id}-helper-text`,
          }),
        ).toBeInTheDocument();
        expect(
          screen.getByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${clientIdInput.id}-helper-text`,
          }),
        ).toBeInTheDocument();
        expect(
          screen.getByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${clientSecretInput.id}-helper-text`,
          }),
        ).toBeInTheDocument();
      });
      expect(mockOnSubmit).not.toHaveBeenCalled();

      fireEvent.change(authServerInput, { target: { value: 'https://valid.auth.server' } });
      fireEvent.change(clientIdInput, { target: { value: 'valid-client-id' } });
      fireEvent.change(clientSecretInput, { target: { value: 'valid-client-secret' } });

      await waitFor(() => {
        expect(saveButton).not.toBeDisabled();
        expect(
          screen.queryByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${authServerInput.id}-helper-text`,
          }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${clientIdInput.id}-helper-text`,
          }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
            selector: `#${clientSecretInput.id}-helper-text`,
          }),
        ).not.toBeInTheDocument();
      });
    });

    it('should use currentErrorMessage callback when validation throws non-Error exception', async () => {
      const testErrorMessage = 'Custom error from callback';
      (useValidateUnique as jest.Mock).mockReturnValue({
        validator: jest.fn().mockRejectedValue('Non-Error exception'),
        isValidating: false,
        ErrorUniqueSnackbar: () => null,
        currentErrorMessage: testErrorMessage,
      });

      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
      });

      const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`);
      await user.type(nameInput, 'Test Name');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(nameInput).toHaveAccessibleDescription(testErrorMessage);
      });
    });
  });

  describe('DataSourceFormAdapter', () => {
    it('should render DataSourceFormAdapter correctly', async () => {
      render(
        <DataSourceFormAdapter
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Adapter Test"
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('Adapter Test')).toBeInTheDocument();
      });

      expect(screen.getByText('Adapter Test')).toBeInTheDocument();
      expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
    });
  });

  describe('Form Submission', () => {
    it('should submit form successfully with SecurityType.OTHER', async () => {
      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
      });

      fireEvent.change(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`), {
        target: { value: 'Test Name' },
      });

      const sourceTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.type *`,
      );
      await user.click(sourceTypeSelect);
      await user.click(screen.getByText('domains.dataSources.sourceType.EXTERNAL'));

      fireEvent.change(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url *`),
        { target: { value: 'https://test.url' } },
      );

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`,
      );
      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.OTHER'));

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await user.click(saveButton);

      const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
      const confirmButton = within(saveDialog).getByRole('button', { name: 'common.save' });
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Test Name',
            sourceConfiguration: expect.objectContaining({
              type: 'EXTERNAL',
              url: 'https://test.url',
            }),
            securityConfiguration: {
              type: 'OTHER',
            },
          }),
        );
        // Verify that headers are not included in securityConfiguration when type is OTHER
        expect(mockOnSubmit.mock.calls[0][0].securityConfiguration.headers).toBeUndefined();
      });
    });

    it('should submit form successfully with SecurityType.EXTERNAL_OAUTH2 including OAuth fields', async () => {
      render(
        <DataSourceForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Test Form Title"
        />,
      );

      await waitFor(() => {
        expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
      });

      fireEvent.change(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`), {
        target: { value: 'OAuth Test' },
      });

      const sourceTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.type *`,
      );
      await user.click(sourceTypeSelect);
      await user.click(screen.getByText('domains.dataSources.sourceType.EU_LDT_DATA_PLATFORM'));

      fireEvent.change(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url *`),
        { target: { value: 'https://oauth.test.url' } },
      );

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type *`,
      );
      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.EXTERNAL_OAUTH2'));

      fireEvent.change(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer *`),
        { target: { value: 'https://auth.server' } },
      );
      fireEvent.change(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId *`),
        { target: { value: 'test-client-id' } },
      );
      fireEvent.change(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret *`),
        { target: { value: 'test-client-secret' } },
      );

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await user.click(saveButton);

      const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
      const confirmButton = within(saveDialog).getByRole('button', { name: 'common.save' });
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'OAuth Test',
            sourceConfiguration: expect.objectContaining({
              type: 'EU_LDT_DATA_PLATFORM',
              url: 'https://oauth.test.url',
            }),
            securityConfiguration: expect.objectContaining({
              type: 'EXTERNAL_OAUTH2',
              authServer: 'https://auth.server',
              clientId: 'test-client-id',
              clientSecret: 'test-client-secret',
            }),
          }),
        );
      });
    });

    it('should not require clientSecret when editing datasource with existing OAuth2 configuration', async () => {
      const initialData = {
        name: 'Existing OAuth DataSource',
        sourceConfiguration: {
          type: 'EXTERNAL' as never,
          url: 'https://existing.url',
        },
        securityConfiguration: {
          type: 'EXTERNAL_OAUTH2' as never,
          authServer: 'https://existing.auth.server',
          clientId: 'existing-client-id',
        },
      };

      render(
        <DataSourceForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Edit OAuth DataSource"
        />,
      );

      await waitFor(() => {
        expect(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`)).toBeInTheDocument();
      });

      const clientSecretInput = screen.getByPlaceholderText('***');
      expect(clientSecretInput).toBeInTheDocument();
      expect(clientSecretInput).toHaveAttribute('type', 'password');

      expect(
        screen.queryByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret *`),
      ).not.toBeInTheDocument();
      expect(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret`),
      ).toBeInTheDocument();

      await user.type(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name *`), ' Updated');

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await waitFor(() => {
        expect(saveButton).not.toBeDisabled();
      });

      await user.click(saveButton);

      const saveDialog = await screen.findByRole('dialog', { name: 'save.saveTitle' });
      const confirmButton = within(saveDialog).getByRole('button', { name: 'common.save' });
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
        const submittedData = mockOnSubmit.mock.calls[0][0];
        expect(submittedData.securityConfiguration.clientSecret).toBeUndefined();
      });
    });
  });
});
