// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import useList from '../../../../src/hooks/useList';
import { useValidateUnique } from '../../../../src/hooks/useValidateUnique';
import { DataLayerType } from '../../../../src/models/dataLayers.model';
import DataLayersForm, {
  DataLayersFormAdapter,
} from '../../../../src/pages/DataLayers/DataLayersForm';
import { IApiService } from '../../../../src/services/api/IApiService';

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useValidateUnique');
jest.mock('../../../../src/hooks/useAppConfig', () => ({
  useAppConfig: () => ({
    config: {
      apiBaseUrl: 'https://localhost:3000/api',
    },
  }),
}));

Object.defineProperty(globalThis, 'crypto', {
  value: {
    getRandomValues: (arr: Uint8Array) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    },
  },
});

jest.mock('../../../../src/pages/Plots/Plots', () => {
  function MockPlots() {
    return <div data-testid="plots-component">Plots Component</div>;
  }
  return MockPlots;
});

jest.mock('../../../../src/context/DataLayerIdContext', () => ({
  DataLayerIdProvider: ({ children }: { readonly children: React.ReactNode }) => (
    <div data-testid="data-layer-id-provider">{children}</div>
  ),
}));

// Mock the IApiService
const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('DataLayersForm Component', () => {
  jest.setTimeout(10000);
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const user = userEvent.setup();

  const TRANSLATION_PREFIX = 'domains.dataLayers';

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(true), // Always valid
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });
  });

  it('should render without crashing', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    });

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.type *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.dataSource *`)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.dataLayerInformation`),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.dataSourceInformation`),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).not.toBeInTheDocument();
  });

  it('should display "Saving..." when isLoading is true', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  it('should render configuration information section when data layer type is SCHEDULED', async () => {
    const initialData = {
      name: 'Test Data Layer',
      dataSource: 'test-source',
      type: 'SCHEDULED' as DataLayerType,
      configuration: {},
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          initialData={initialData}
          formTitle="Edit DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scheduledInterval *`),
    ).toBeInTheDocument();
  });

  it('should render configuration information section when data layer type is SCHEDULED', async () => {
    const initialData = {
      name: 'Test Data Layer',
      dataSource: 'test-source',
      type: 'SCHEDULED' as DataLayerType,
      configuration: {},
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          initialData={initialData}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scheduledInterval *`),
    ).toBeInTheDocument();
  });

  it('should render configuration information section when data layer type is REALTIME', async () => {
    const initialData = {
      id: 'test-id',
      name: 'Test Data Layer',
      dataSource: 'test-source',
      type: 'REAL_TIME' as DataLayerType,
      configuration: {
        api_key: 'test-api-key',
      },
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          initialData={initialData}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).toBeInTheDocument();
    expect(screen.getByText(`${TRANSLATION_PREFIX}.systemUpdateTrigger`)).toBeInTheDocument();
    expect(
      screen.getByText(
        `https://localhost:3000/api/notifications/${initialData.id}/${initialData.configuration.api_key}`,
      ),
    ).toBeInTheDocument();
  });

  it('should display "saveToGenerateUrl" message when data layer type is REAL_TIME and no dataLayerId', async () => {
    const initialData = {
      name: 'Test Data Layer',
      dataSource: 'test-source',
      type: 'REAL_TIME' as DataLayerType,
      configuration: {
        api_key: 'test-api-key',
      },
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          initialData={initialData}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).toBeInTheDocument();
    expect(screen.getByText(`${TRANSLATION_PREFIX}.saveToGenerateUrl`)).toBeInTheDocument();
    expect(screen.queryByText(`${TRANSLATION_PREFIX}.systemUpdateTrigger`)).not.toBeInTheDocument();
  });

  it('should display unique name validation message when name is not unique', async () => {
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(false), // Simulate non-unique name
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Existing Data Layer Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription(`${TRANSLATION_PREFIX}.errors.nameExists`);
    });

    // Attempt to submit the form to ensure it's prevented
    fireEvent.submit(screen.getByTestId('data-layer-form'));

    await waitFor(() => {
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  it('should display API error message during name validation', async () => {
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockRejectedValue(new Error('API Error')), // Simulate API error
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: 'API Error',
    });

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Test Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription('API Error');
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
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Test Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription(testErrorMessage);
    });
  });

  it('should display error when scheduled interval is not a positive number', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.type *`)).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.type *`);
    await act(async () => {
      fireEvent.mouseDown(typeSelect);
    });
    const scheduledOption = await screen.findByText(
      `${TRANSLATION_PREFIX}.dataLayerTypes.SCHEDULED`,
    );
    await act(async () => {
      fireEvent.click(scheduledOption);
    });

    const scheduledIntervalInput = screen.getByLabelText(
      `${TRANSLATION_PREFIX}.fields.scheduledInterval *`,
    );

    // Test with 0
    await user.clear(scheduledIntervalInput);
    await user.type(scheduledIntervalInput, '0');
    fireEvent.blur(scheduledIntervalInput);

    await waitFor(() => {
      expect(scheduledIntervalInput).toHaveAccessibleDescription('common.positive_number_required');
    });

    // Test with a negative number
    await user.clear(scheduledIntervalInput);
    await user.type(scheduledIntervalInput, '-5');
    fireEvent.blur(scheduledIntervalInput);

    await waitFor(() => {
      expect(scheduledIntervalInput).toHaveAccessibleDescription('common.positive_number_required');
    });

    // Attempt to submit the form to ensure it's prevented
    fireEvent.submit(screen.getByTestId('data-layer-form'));

    await waitFor(() => {
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  it('should prevent form submission with validation errors', async () => {
    const initialData = {
      name: 'Existing Data Layer',
      dataSource: 'existing-source',
      type: 'BASE' as DataLayerType,
      configuration: {},
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Edit DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.clear(nameInput);
    await user.type(nameInput, 'New Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();

    await user.click(saveButton);

    await waitFor(() => {
      expect(mockOnSubmit).not.toHaveBeenCalled();
      expect(screen.queryAllByText('common.required_field').length).toBe(0);
    });
  });

  it('should call onCancel when cancel button is clicked', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Create DataLayer"
        />
      </ApiServiceContext.Provider>,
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
    const initialData = {
      name: 'Existing Data Layer',
      dataSource: 'existing-source',
      type: 'BASE' as DataLayerType,
      configuration: {},
    };
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Edit DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    });

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should enable save button if changes are made in edit context', async () => {
    const initialData = {
      name: 'Existing Data Layer',
      dataSource: 'existing-source',
      type: 'BASE' as DataLayerType,
      configuration: {},
    };
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          formTitle="Edit DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Updated Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();
  });

  it('should auto-generate API key when switching to REAL_TIME type without existing key', async () => {
    const initialData = {
      name: 'Test Layer',
      dataSource: 'test-source',
      type: 'BASE' as DataLayerType,
      configuration: {},
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersForm
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
          formTitle="Edit DataLayer"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.type *`)).toBeInTheDocument();
    });

    const typeSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.type *`);
    await user.click(typeSelect);

    const realTimeOption = await screen.findByRole('option', {
      name: `${TRANSLATION_PREFIX}.dataLayerTypes.REAL_TIME`,
    });
    await user.click(realTimeOption);

    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalled();
      const lastCall = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
      expect(lastCall.type).toBe('REAL_TIME');
      expect(lastCall.configuration?.api_key).toBeDefined();
      expect(lastCall.configuration?.api_key).toMatch(/^[0-9a-f]{64}$/);
    });
  });
});

describe('DataLayersFormAdapter', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(true), // Always valid
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });
  });

  it('should render DataLayersForm with correct props', async () => {
    const initialData = {
      name: 'Test Data Layer',
      dataSource: 'test-source',
      type: 'BASE' as DataLayerType,
      configuration: {},
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayersFormAdapter
          initialData={initialData}
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
          isLoading={false}
          onChange={mockOnChange}
          formTitle="Test Form Title"
        />
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('domains.dataLayers.fields.name *')).toBeInTheDocument();
    });

    // Verify that DataLayersForm is rendered by checking for an element it renders
    expect(screen.getByLabelText('domains.dataLayers.fields.name *')).toBeInTheDocument();
    expect(screen.getByLabelText('domains.dataLayers.fields.type *')).toBeInTheDocument();
    expect(screen.getByLabelText('domains.dataLayers.fields.dataSource *')).toBeInTheDocument();
  });
});
