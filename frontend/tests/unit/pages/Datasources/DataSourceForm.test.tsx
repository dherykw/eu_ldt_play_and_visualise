// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useValidateUnique } from '../../../../src/hooks/useValidateUnique';
import DataSourceForm from '../../../../src/pages/DataSources/DataSourceForm';

jest.mock('../../../../src/hooks/useValidateUnique');

describe('DataSourceForm Component', () => {
  jest.setTimeout(10000);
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
        authServer: undefined,
        clientId: undefined,
        clientSecret: undefined,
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
        authServer: undefined,
        clientId: undefined,
        clientSecret: undefined,
        headers: [],
      },
    });
  });

  it('should display "Saving..." when isLoading is true', () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading />);

    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  it('should call onCancel when cancel button is clicked', async () => {
    render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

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
        authServer: undefined,
        clientId: undefined,
        clientSecret: undefined,
        headers: [{ key: 'Auth-Key', value: 'Auth-Value' }],
      },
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
        />,
      );

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type`,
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
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer`,
      );
      const clientIdInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId`,
      );
      const clientSecretInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret`,
      );

      expect(authServerInput).toBeInTheDocument();
      expect(clientIdInput).toBeInTheDocument();
      expect(clientSecretInput).toBeInTheDocument();

      // Type some values into OAuth2 fields
      await user.type(authServerInput, 'http://auth.server');
      await user.type(clientIdInput, 'test-client-id');
      await user.type(clientSecretInput, 'test-client-secret');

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
      const lastCallArgs = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
      expect(lastCallArgs.securityConfiguration.authServer).toBeUndefined();
      expect(lastCallArgs.securityConfiguration.clientId).toBeUndefined();
      expect(lastCallArgs.securityConfiguration.clientSecret).toBeUndefined();
    });

    it('should enforce required field validation for securityConfiguration.type', async () => {
      render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type`,
      );
      const saveButton = screen.getByRole('button', { name: 'common.save' });

      // Ensure other required fields are filled to isolate security type validation
      await user.type(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`), 'Test Name');
      await user.type(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url`),
        'http://test.url',
      );

      await user.click(saveButton);

      expect(
        await screen.findByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
          selector: `#${securityTypeSelect.id}-helper-text`,
        }),
      ).toBeInTheDocument();
      expect(mockOnSubmit).not.toHaveBeenCalled();

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.OTHER'));
      await user.click(saveButton);

      expect(
        screen.queryByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
          selector: `#${securityTypeSelect.id}-helper-text`,
        }),
      ).not.toBeInTheDocument();
    });

    it('should enforce required field validation only when securityConfiguration.type is EXTERNAL_OAUTH2', async () => {
      render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

      const securityTypeSelect = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type`,
      );
      const saveButton = screen.getByRole('button', { name: 'common.save' });

      // Ensure other required fields are filled to isolate OAuth2 validation
      await user.type(screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`), 'Test Name');
      await user.type(
        screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url`),
        'http://test.url',
      );

      await user.click(securityTypeSelect);
      await user.click(screen.getByText('domains.dataSources.securityType.EXTERNAL_OAUTH2'));

      await user.click(saveButton);

      const authServerInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.authServer`,
      );
      const clientIdInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientId`,
      );
      const clientSecretInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.clientSecret`,
      );

      expect(
        await screen.findByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
          selector: `#${authServerInput.id}-helper-text`,
        }),
      ).toBeInTheDocument();
      expect(
        await screen.findByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
          selector: `#${clientIdInput.id}-helper-text`,
        }),
      ).toBeInTheDocument();
      expect(
        await screen.findByText(`${COMMON_ERRORS_PREFIX}.required_field`, {
          selector: `#${clientSecretInput.id}-helper-text`,
        }),
      ).toBeInTheDocument();
      expect(mockOnSubmit).not.toHaveBeenCalled();

      await user.type(authServerInput, 'http://valid.auth.server');
      await user.type(clientIdInput, 'valid-client-id');
      await user.type(clientSecretInput, 'valid-client-secret');

      await user.click(saveButton);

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

  describe('Special Characters Validation', () => {
    it('should display invalid characters error when name contains special characters', async () => {
      render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

      const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`);
      await user.type(nameInput, 'DataSource@Test');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(nameInput).toHaveAccessibleDescription(`${COMMON_ERRORS_PREFIX}.invalid_characters`);
      });
    });

    it('should accept names with accents and special unicode characters', async () => {
      render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

      const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`);
      await user.type(nameInput, 'Fuente_España-2024');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(nameInput).not.toHaveAccessibleDescription(
          `${COMMON_ERRORS_PREFIX}.invalid_characters`,
        );
      });
    });

    it('should prevent form submission when name has special characters', async () => {
      render(<DataSourceForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} isLoading={false} />);

      const nameInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.name`);
      await user.type(nameInput, 'Test#Source');

      const sourceTypeInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.type`,
      );
      await user.click(sourceTypeInput);
      const sourceTypeOption = await screen.findByText('domains.dataSources.sourceType.EXTERNAL');
      await user.click(sourceTypeOption);

      const urlInput = screen.getByLabelText(`${DATASOURCE_FIELDS_PREFIX}.sourceConfiguration.url`);
      await user.type(urlInput, 'http://example.com');

      const securityTypeInput = screen.getByLabelText(
        `${DATASOURCE_FIELDS_PREFIX}.securityConfiguration.type`,
      );
      await user.click(securityTypeInput);
      const securityTypeOption = await screen.findByText('domains.dataSources.securityType.OTHER');
      await user.click(securityTypeOption);

      const saveButton = screen.getByRole('button', { name: 'common.save' });
      await user.click(saveButton);

      await waitFor(() => {
        expect(mockOnSubmit).not.toHaveBeenCalled();
        expect(nameInput).toHaveAccessibleDescription(`${COMMON_ERRORS_PREFIX}.invalid_characters`);
      });
    });
  });
});
