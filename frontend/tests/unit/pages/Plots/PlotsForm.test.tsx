// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { DataLayerIdProvider } from '../../../../src/context/DataLayerIdContext';
import { useValidateUnique } from '../../../../src/hooks/useValidateUnique';
import { PlotType as PlotTypeEnum } from '../../../../src/models/plots.model';
import PlotsForm, { PlotsFormAdapter } from '../../../../src/pages/Plots/PlotsForm';
import { IApiService } from '../../../../src/services/api/IApiService';
import fetchLayersData from '../../../../src/utils/fetchLayersData';

jest.mock('../../../../src/pages/Plots/PlotPreview', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="plot-preview">Mocked Plot Preview</div>),
}));

// Mock renderPlotForm
jest.mock('../../../../src/pages/Plots/utils/renderPlotForm', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="render-plot-form">Mocked Plot Form</div>),
}));

// Mock fetchLayersData
jest.mock('../../../../src/utils/fetchLayersData');

jest.mock('../../../../src/hooks/useValidateUnique');

function MockUnsavedChangesGuard() {
  return null;
}
MockUnsavedChangesGuard.displayName = 'MockUnsavedChangesGuard';
jest.mock('../../../../src/components/Forms/UnsavedChangesGuard', () => ({
  __esModule: true,
  default: MockUnsavedChangesGuard,
}));

// Mock useMediaQuery
const mockUseMediaQuery = jest.fn();
jest.mock('@mui/material', () => ({
  ...jest.requireActual('@mui/material'),
  useMediaQuery: (query: string) => mockUseMediaQuery(query),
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

describe('PlotsForm Component', () => {
  jest.setTimeout(10000);
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const user = userEvent.setup();
  const mockDataLayerId = 'test-layer-123';

  const TRANSLATION_PREFIX = 'domains.plots';

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    mockUseMediaQuery.mockClear();
    mockUseMediaQuery.mockReturnValue(false);
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(true),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [],
      properties: [],
      errors: [],
    });
  });

  function renderWithProviders(component: React.ReactElement) {
    return render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayerIdProvider initialDataLayerId={mockDataLayerId}>{component}</DataLayerIdProvider>
      </ApiServiceContext.Provider>,
    );
  }

  it('should render without crashing', async () => {
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.plotType *`)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();

    expect(screen.getByText(`${TRANSLATION_PREFIX}.sections.plotInformation`)).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).toBeInTheDocument();
    expect(screen.getByText(`${TRANSLATION_PREFIX}.sections.details`)).toBeInTheDocument();
  });

  it('should display "Saving..." when isLoading is true', async () => {
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeDisabled();
  });

  it('should display unique name validation message when name is not unique', async () => {
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(false),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Existing Plot Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription(`${TRANSLATION_PREFIX}.errors.nameExists`);
    });

    fireEvent.submit(screen.getByTestId('plot-form'));

    await waitFor(() => {
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  it('should display API error message during name validation', async () => {
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockRejectedValue(new Error('API Error')),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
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

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Test Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription(testErrorMessage);
    });
  });

  it('should prevent form submission with validation errors', async () => {
    const initialData = {
      name: 'Existing Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: { xAxisTitle: 'X Axis', yAxisTitle: 'Y Axis' },
    };

    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(false),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.clear(nameInput);
    await user.type(nameInput, 'New Name');
    fireEvent.blur(nameInput);

    await waitFor(() => {
      expect(nameInput).toHaveAccessibleDescription(`${TRANSLATION_PREFIX}.errors.nameExists`);
    });

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('should call onCancel when cancel button is clicked', async () => {
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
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
      name: 'Existing Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {},
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).toBeDisabled();
  });

  it('should enable save button if changes are made in edit context', async () => {
    const initialData = {
      name: 'Existing Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: { xAxisTitle: 'X Axis', yAxisTitle: 'Y Axis' },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.type(nameInput, 'Updated Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    expect(saveButton).not.toBeDisabled();
  });

  it('should fetch layers data on mount', async () => {
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalledWith(mockApiService, mockDataLayerId);
    });
  });

  it('should render PlotPreview when plotData is available and configuration is complete', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [{ id: 1, value: 100 }],
      properties: ['id', 'value'],
      errors: [],
    });

    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {
        categories: 'id',
        values: '["value"]',
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId('plot-preview')).toBeInTheDocument();
    });
  });

  it('should not render PlotPreview when configuration is incomplete', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [{ id: 1, value: 100 }],
      properties: ['id', 'value'],
      errors: [],
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.queryByTestId('plot-preview')).not.toBeInTheDocument();
  });

  it('should show config placeholder when data is available but configuration is incomplete', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [{ id: 1, value: 100 }],
      properties: ['id', 'value'],
      errors: [],
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId('plot-config-placeholder')).toBeInTheDocument();
    });
  });

  it('should not show config placeholder when configuration is complete', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [{ id: 1, value: 100 }],
      properties: ['id', 'value'],
      errors: [],
    });

    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {
        categories: 'id',
        values: '["value"]',
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.queryByTestId('plot-config-placeholder')).not.toBeInTheDocument();
    });
  });

  it('should not show config placeholder when there is no plot data', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [],
      properties: [],
      errors: [],
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.queryByTestId('plot-config-placeholder')).not.toBeInTheDocument();
  });

  it('should show xAxis and yAxis fields when plotType is not PIE_CHART', async () => {
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    // Default plotType is BAR_DIAGRAM
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.xAxisTitle *`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.yAxisTitle *`)).toBeInTheDocument();
  });

  it('should hide xAxis and yAxis fields when plotType is PIE_CHART', async () => {
    const initialData = {
      name: 'Test Plot',
      plotType: 'PIE_CHART' as PlotTypeEnum,
      configuration: {},
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(
        screen.queryByLabelText(`${TRANSLATION_PREFIX}.fields.xAxisTitle *`),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByLabelText(`${TRANSLATION_PREFIX}.fields.yAxisTitle *`),
      ).not.toBeInTheDocument();
    });
  });

  it('should render all plot form sections', async () => {
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByText(`${TRANSLATION_PREFIX}.sections.plotInformation`)).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.configurationInformation`),
    ).toBeInTheDocument();
    expect(screen.getByText(`${TRANSLATION_PREFIX}.sections.details`)).toBeInTheDocument();
  });

  it('should render formTitle in FormHeader', async () => {
    const mockFormTitle = 'Create New Plot';
    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle={mockFormTitle}
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    // FormHeader should render the title
    expect(screen.getByText(mockFormTitle)).toBeInTheDocument();
  });

  it('should render different formTitles correctly', async () => {
    const mockFormTitle = 'Edit Existing Plot';
    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {},
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle={mockFormTitle}
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByText(mockFormTitle)).toBeInTheDocument();
  });

  it('should transform and submit form data correctly', async () => {
    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Plot Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    await user.click(saveButton);

    let confirmDialog;
    await waitFor(() => {
      confirmDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmDialog).toBeInTheDocument();
    });

    const confirmButton = within(confirmDialog as unknown as HTMLElement).getByRole('button', {
      name: 'common.save',
    });
    await act(async () => {
      fireEvent.click(confirmButton);
    });

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: 'Updated Plot Name',
        plotType: 'BAR_DIAGRAM',
        configuration: {
          hasBatch: 'false',
          xAxisTitle: 'X Axis',
          yAxisTitle: 'Y Axis',
        },
      });
    });
  });

  it('should set hasBatch to true when fetchLayersData returns a batch-enabled layer', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [{ id: 1, value: 100 }],
      properties: ['id', 'value'],
      errors: [],
      batch: true,
    });

    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
      },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Plot Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    await user.click(saveButton);

    let confirmDialog;
    await waitFor(() => {
      confirmDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmDialog).toBeInTheDocument();
    });

    const confirmButton = within(confirmDialog as unknown as HTMLElement).getByRole('button', {
      name: 'common.save',
    });
    await act(async () => {
      fireEvent.click(confirmButton);
    });

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      expect(mockOnSubmit).toHaveBeenCalledWith({
        name: 'Updated Plot Name',
        plotType: 'BAR_DIAGRAM',
        configuration: {
          hasBatch: 'true',
          xAxisTitle: 'X Axis',
          yAxisTitle: 'Y Axis',
        },
      });
    });
  });

  it('should calculate column width with null and undefined values', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [
        { id: 1, value: 100, name: 'Test' },
        { id: 2, value: null, name: 'Test2' },
        { id: 3, value: undefined, name: 'Test3' },
      ],
      properties: ['id', 'value', 'name'],
      errors: [],
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId('plot-details-accordion')).toBeInTheDocument();
    });
  });

  it('should use default column width when plotData is null', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: null,
      properties: ['id', 'value', 'name'],
      errors: [],
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
  });

  it('should align columns correctly including property field', async () => {
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [
        { id: 1, property: 'test-property', value: 100 },
        { id: 2, property: 'another-property', value: 200 },
      ],
      properties: ['id', 'property', 'value'],
      errors: [],
    });

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByTestId('plot-details-accordion')).toBeInTheDocument();
    });
  });

  it('should render with tablet layout when useMediaQuery returns true', async () => {
    mockUseMediaQuery.mockReturnValue(true);

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
  });

  it('should render with desktop layout when useMediaQuery returns false', async () => {
    mockUseMediaQuery.mockReturnValue(false);

    renderWithProviders(
      <PlotsForm
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`)).toBeInTheDocument();
  });

  it('should filter out irrelevant configuration fields on submit', async () => {
    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {
        xAxisTitle: 'X Axis',
        yAxisTitle: 'Y Axis',
        categories: 'cat1',
        values: '["val1"]',
        barStyle: 'VERTICAL',
        histogramStyle: '',
        frequencyType: '',
        interval: '',
        minValue: '',
        maxValue: '',
        xAxis: '',
        yAxis: '',
      },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    const nameInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name *`);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Name');

    const saveButton = screen.getByRole('button', { name: 'common.save' });
    await user.click(saveButton);

    let confirmDialog;
    await waitFor(() => {
      confirmDialog = screen.getByRole('dialog', { name: 'save.saveTitle' });
      expect(confirmDialog).toBeInTheDocument();
    });

    const confirmButton = within(confirmDialog as unknown as HTMLElement).getByRole('button', {
      name: 'common.save',
    });
    await act(async () => {
      fireEvent.click(confirmButton);
    });

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      const submittedData = mockOnSubmit.mock.calls[0][0];
      expect(submittedData.plotType).toBe('BAR_DIAGRAM');
      // Should include BAR_DIAGRAM-relevant fields
      expect(submittedData.configuration).toHaveProperty('xAxisTitle', 'X Axis');
      expect(submittedData.configuration).toHaveProperty('yAxisTitle', 'Y Axis');
      expect(submittedData.configuration).toHaveProperty('categories', 'cat1');
      expect(submittedData.configuration).toHaveProperty('values', '["val1"]');
      expect(submittedData.configuration).toHaveProperty('barStyle', 'VERTICAL');
      // Should NOT include fields from other plot types
      expect(submittedData.configuration).not.toHaveProperty('histogramStyle');
      expect(submittedData.configuration).not.toHaveProperty('frequencyType');
      expect(submittedData.configuration).not.toHaveProperty('interval');
      expect(submittedData.configuration).not.toHaveProperty('minValue');
      expect(submittedData.configuration).not.toHaveProperty('maxValue');
      expect(submittedData.configuration).not.toHaveProperty('xAxis');
      expect(submittedData.configuration).not.toHaveProperty('yAxis');
    });
  });

  it('should reset configuration fields when plotType changes', async () => {
    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {
        xAxisTitle: 'Original X',
        yAxisTitle: 'Original Y',
        categories: 'cat1',
        values: '["val1"]',
        barStyle: 'VERTICAL',
      },
    };

    renderWithProviders(
      <PlotsForm
        initialData={initialData}
        onSubmit={mockOnSubmit}
        onCancel={mockOnCancel}
        isLoading={false}
        onChange={mockOnChange}
        formTitle="Test Plot Form"
      />,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    // Open the plotType autocomplete and select a different type
    const plotTypeInput = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.plotType *`);
    await user.click(plotTypeInput);

    const histogramOption = await screen.findByRole('option', {
      name: `${TRANSLATION_PREFIX}.plotTypes.HISTOGRAM`,
    });
    await user.click(histogramOption);

    await waitFor(() => {
      const lastCall = mockOnChange.mock.calls[mockOnChange.mock.calls.length - 1][0];
      expect(lastCall.plotType).toBe('HISTOGRAM');
      expect(lastCall.configuration.xAxisTitle).toBe('');
      expect(lastCall.configuration.yAxisTitle).toBe('');
      expect(lastCall.configuration.categories).toBe('');
      expect(lastCall.configuration.values).toBe('');
      expect(lastCall.configuration.barStyle).toBe('');
    });
  });
});

describe('PlotsFormAdapter', () => {
  const mockOnSubmit = jest.fn();
  const mockOnCancel = jest.fn();
  const mockOnChange = jest.fn();
  const mockDataLayerId = 'test-layer-123';

  beforeEach(() => {
    mockOnSubmit.mockClear();
    mockOnCancel.mockClear();
    mockOnChange.mockClear();
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn().mockResolvedValue(true),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });
    (fetchLayersData as jest.Mock).mockResolvedValue({
      data: [],
      properties: [],
      errors: [],
    });
  });

  it('should render PlotsForm with correct props', async () => {
    const initialData = {
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM' as PlotTypeEnum,
      configuration: {},
    };

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayerIdProvider initialDataLayerId={mockDataLayerId}>
          <PlotsFormAdapter
            initialData={initialData}
            onSubmit={mockOnSubmit}
            onCancel={mockOnCancel}
            isLoading={false}
            onChange={mockOnChange}
            formTitle="Test Form Title"
          />
        </DataLayerIdProvider>
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByLabelText('domains.plots.fields.name *')).toBeInTheDocument();
    expect(screen.getByLabelText('domains.plots.fields.plotType *')).toBeInTheDocument();
  });

  it('should handle fetchLayersData error gracefully', async () => {
    (fetchLayersData as jest.Mock).mockRejectedValueOnce(new Error('Failed to fetch data'));

    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayerIdProvider initialDataLayerId={mockDataLayerId}>
          <PlotsForm
            onSubmit={mockOnSubmit}
            onCancel={mockOnCancel}
            isLoading={false}
            formTitle="Test Plot Form"
          />
        </DataLayerIdProvider>
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText('domains.plots.fields.name *')).toBeInTheDocument();
    });

    expect(screen.getByLabelText('domains.plots.fields.name *')).toBeInTheDocument();
  });

  it('should call trigger validation through handleValidateBeforeSave', async () => {
    render(
      <ApiServiceContext.Provider value={mockApiService}>
        <DataLayerIdProvider initialDataLayerId={mockDataLayerId}>
          <PlotsForm
            onSubmit={mockOnSubmit}
            onCancel={mockOnCancel}
            isLoading={false}
            formTitle="Test Plot Form"
          />
        </DataLayerIdProvider>
      </ApiServiceContext.Provider>,
    );

    await waitFor(() => {
      expect(fetchLayersData).toHaveBeenCalled();
    });

    expect(screen.getByRole('button', { name: 'common.save' })).toBeInTheDocument();
  });
});
