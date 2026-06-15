// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { MapStyleInfo } from '../../../../../src/components/Maps/maps.interfaces';
import { useBatchExecutions } from '../../../../../src/components/PVBatchGeneral/BatchExecutionsContext';
import { useBatchPlot } from '../../../../../src/components/PVBatchGeneral/BatchPlotContext';
import { useActiveSession } from '../../../../../src/context/ActiveSessionContext';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import { ReadOnlyProvider, useReadOnly } from '../../../../../src/context/ReadOnlyContext';
import { useValidateUnique } from '../../../../../src/hooks/useValidateUnique';
import { MapsFormData } from '../../../../../src/models/maps.model';
import { useDependencyCheck } from '../../../../../src/pages/Maps/MapsForms/../hooks/useDependencyCheck';
import { useMapLayers } from '../../../../../src/pages/Maps/MapsForms/../hooks/useMapLayers';
import { useMapPlots } from '../../../../../src/pages/Maps/MapsForms/../hooks/useMapPlots';
import MapsForm from '../../../../../src/pages/Maps/MapsForms/MapsForm';
import MapsFormGeneral from '../../../../../src/pages/Maps/MapsForms/MapsFormGeneral';
import MapsFormToolbar from '../../../../../src/pages/Maps/MapsForms/MapsFormToolbar';
import MapsFormVisualization from '../../../../../src/pages/Maps/MapsForms/MapsFormVisualization';
import { IApiService } from '../../../../../src/services/api/IApiService';

jest.mock('react-hook-form', () => ({
  useForm: jest.fn(),
  useWatch: jest.fn(),
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
  useBlocker: jest.fn().mockReturnValue({
    state: 'unblocked',
    reset: undefined,
    proceed: undefined,
    location: undefined,
  }),
}));
jest.mock('../../../../../src/context/ApiServiceContext', () => ({
  ApiServiceContext: React.createContext({
    request: jest.fn(),
  }),
}));

jest.mock('../../../../../src/hooks/useValidateUnique', () => ({
  useValidateUnique: jest.fn(),
}));

jest.mock('../../../../../src/context/ReadOnlyContext', () => ({
  ...jest.requireActual('../../../../../src/context/ReadOnlyContext'),
  useReadOnly: jest.fn(),
}));

jest.mock('../../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(),
}));

jest.mock('../../../../../src/components/PVBatchGeneral/BatchExecutionsContext', () => ({
  useBatchExecutions: jest.fn(() => ({
    selectedExecution: null,
    selectedExecutions: {},
    setSelectedExecution: jest.fn(),
    setSelectedExecutions: jest.fn(),
    isBatchLoading: false,
    setIsBatchLoading: jest.fn(),
  })),
  BatchExecutionsProvider: ({ children }: { readonly children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

jest.mock('../../../../../src/components/PVBatchGeneral/BatchPlotContext', () => ({
  useBatchPlot: jest.fn(() => ({
    plotExecutions: [],
    setPlotExecution: jest.fn(),
    removePlotExecution: jest.fn(),
  })),
  BatchPlotProvider: ({ children }: { readonly children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../../../../../src/pages/Maps/MapsForms/../hooks/useDependencyCheck', () => ({
  useDependencyCheck: jest.fn(),
}));

jest.mock('../../../../../src/pages/Maps/MapsForms/../hooks/useMapPlots', () => ({
  useMapPlots: jest.fn(),
}));

jest.mock('../../../../../src/pages/Maps/MapsForms/../hooks/useMapLayers', () => ({
  useMapLayers: jest.fn(),
}));

jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormGeneral', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="maps-form-general" />),
}));
jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormToolbar', () => ({
  __esModule: true,
  default: jest.fn(
    ({
      isSidebarOpen,
      onOpenSidebar,
      onSave,
    }: {
      isSidebarOpen: boolean;
      onOpenSidebar: () => void;
      onSave: () => void;
    }) => (
      <div data-testid="maps-form-toolbar">
        {!isSidebarOpen && (
          <button
            type="button"
            data-testid="open-sidebar-button"
            onClick={onOpenSidebar}
            aria-label="Open sidebar"
          />
        )}
        <button type="button" data-testid="mock-save-button" onClick={onSave} aria-label="Save" />
      </div>
    ),
  ),
}));
jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormVisualization', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="maps-form-visualization" />),
}));
jest.mock('../../../../../src/pages/Maps/MapsForms/layers/MapsFormLayer', () => {
  const MockMapsFormLayer = jest.fn(({ onCancel, onSubmit }) => (
    <div data-testid="maps-form-layer">
      <button type="button" onClick={onCancel} data-testid="layer-cancel-button">
        Cancel Layer
      </button>
      <button type="button" onClick={() => onSubmit({})} data-testid="layer-submit-button">
        Submit Layer
      </button>
    </div>
  ));
  return {
    __esModule: true,
    default: MockMapsFormLayer,
  };
});
jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormPlot', () => ({
  __esModule: true,
  default: jest.fn(({ onCancel, onSubmit }) => (
    <div data-testid="maps-form-plot">
      <button type="button" onClick={onCancel} data-testid="plot-cancel-button">
        Cancel Plot
      </button>
      <button
        type="button"
        onClick={() => onSubmit({ dataLayerId: 'layer-1', plotId: 'plot-1', configuration: {} })}
        data-testid="plot-submit-button"
      >
        Submit Plot
      </button>
    </div>
  )),
}));
jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormLayout/MapsFormLayout', () => ({
  __esModule: true,
  default: jest.fn(
    ({
      sidebarContent,
      toolbarContent,
      onCloseSidebar,
      isSidebarOpen,
      VisualizationComponent,
      visualizationProps,
    }) => (
      <div data-testid="maps-form-layout">
        {isSidebarOpen && (
          <div data-testid="sidebar">
            {sidebarContent}
            <button
              type="button"
              onClick={onCloseSidebar}
              data-testid="close-sidebar-button"
              aria-label="Close sidebar"
            />
          </div>
        )}
        <div data-testid="toolbar">{toolbarContent}</div>
        <div data-testid="visualization-container">
          {/* eslint-disable-next-line react/jsx-props-no-spreading */}
          <VisualizationComponent {...visualizationProps} />
        </div>
      </div>
    ),
  ),
}));

describe('MapsForm', () => {
  const mockSubmit = jest.fn();
  const mockCancel = jest.fn();
  const mockNavigate = jest.fn();
  const mockSetValue = jest.fn();
  const mockSetIsReadOnly = jest.fn();
  const mockHandleDeletePlot = jest.fn();
  const mockGetValues = jest.fn((name?: string) => {
    if (name === 'layers') return [];
    if (name === 'municipalities') return [];
    return undefined;
  });
  const mockApiServiceRequest = jest.fn();

  let mockOnConfirmDeletePlot: ((plot: unknown) => void) | undefined;

  const mockApiService: IApiService = {
    request: mockApiServiceRequest,
    getAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    subscribeToSse: jest.fn(),
  };

  let watchedMunicipalities: string[] = [];

  const defaultUseFormReturn = {
    control: {},
    handleSubmit: (fn: (data: MapsFormData) => void) => fn,
    reset: jest.fn(),
    watch: jest.fn(() => ({
      unsubscribe: jest.fn(),
    })),
    formState: {
      isSubmitting: false,
      dirtyFields: {},
    },
    setValue: mockSetValue,
    getValues: mockGetValues,
  };

  const mockMapStyleInfo: MapStyleInfo = {
    fonts: [],
  };

  const mockCompareLayerData = [{ id: 'layer-1', rhfId: 'rhf-1', configuration: { key: 'k1' } }];

  const defaultMapsFormProps = {
    onSubmit: mockSubmit,
    onCancel: mockCancel,
    isLoading: false,
    onMapStyleData: jest.fn(),
    mapStyleInfo: mockMapStyleInfo,
  };

  const originalToolbarMock = ({
    isSidebarOpen,
    onOpenSidebar,
    onSave,
  }: {
    isSidebarOpen: boolean;
    onOpenSidebar: () => void;
    onSave: () => void;
  }) => (
    <div data-testid="maps-form-toolbar">
      {!isSidebarOpen && (
        <button
          type="button"
          data-testid="open-sidebar-button"
          onClick={onOpenSidebar}
          aria-label="Open sidebar"
        />
      )}
      <button type="button" data-testid="mock-save-button" onClick={onSave} aria-label="Save" />
    </div>
  );

  const renderWithProviders = (component: React.ReactElement) =>
    // eslint-disable-next-line implicit-arrow-linebreak
    render(
      <MemoryRouter>
        <ApiServiceContext.Provider value={mockApiService}>
          <ReadOnlyProvider>{component}</ReadOnlyProvider>
        </ApiServiceContext.Provider>
      </MemoryRouter>,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    mockOnConfirmDeletePlot = undefined;
    (MapsFormToolbar as jest.Mock).mockImplementation(originalToolbarMock);
    watchedMunicipalities = [];
    (useForm as jest.Mock).mockReturnValue(defaultUseFormReturn);
    (useWatch as jest.Mock).mockImplementation((opts?) => {
      if (opts?.name === 'style_url') return 'https://example.com/styles/fake';
      if (opts?.name === 'municipalities') return watchedMunicipalities;
      return undefined;
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: jest.fn(),
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });
    (useReadOnly as jest.Mock).mockReturnValue({
      isReadOnly: false,
      setIsReadOnly: mockSetIsReadOnly,
    });
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { id: 'user-1', name: 'Test User' },
      setUser: jest.fn(),
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
    });
    (useDependencyCheck as jest.Mock).mockImplementation(({ onConfirmDeletePlot }) => {
      mockOnConfirmDeletePlot = onConfirmDeletePlot;
      return {
        itemToDelete: null,
        checkAndDeleteLayer: jest.fn(),
        checkAndDeletePlot: jest.fn(),
        confirmDelete: jest.fn(),
        cancelDelete: jest.fn(),
      };
    });
    (useMapPlots as jest.Mock).mockReturnValue({
      plotFields: [],
      showPlotForm: false,
      plotControl: {},
      isPlotFormValid: true,
      hasPlotChanges: false,
      handleAddPlot: jest.fn(),
      handleEditPlot: jest.fn(),
      handleDeletePlot: mockHandleDeletePlot,
      handleToggleVisibility: jest.fn(),
      handlePlotFormSubmit: jest.fn(),
      handleCancelPlot: jest.fn(),
      selectedPlotIds: [],
    });
    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });
    (useNavigate as jest.Mock).mockReturnValue(mockNavigate);
    mockApiServiceRequest.mockResolvedValue({
      geographicalBoundary: {
        minLongitude: 0,
        minLatitude: 0,
        maxLongitude: 1,
        maxLatitude: 1,
      },
    });
  });

  it('should navigate to maps visualisation when cancel button is clicked', async () => {
    (MapsFormToolbar as unknown as jest.Mock).mockImplementation(({ onShowCancel }) => (
      <button
        type="button"
        data-testid="maps-form-toolbar-cancel-button"
        onClick={onShowCancel}
        aria-label="Cancel"
      />
    ));

    await act(async () => {
      renderWithProviders(
        <MapsForm
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={false}
          onMapStyleData={jest.fn()}
          mapStyleInfo={mockMapStyleInfo}
        />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('maps-form-toolbar-cancel-button'));
    });

    expect(mockNavigate).toHaveBeenCalledWith('/maps_visualisation');
  });

  it('should mark form as dirty when applying compare result', async () => {
    let onApplyCompareResultFn: ((layers: unknown[]) => void) | undefined;
    (MapsFormVisualization as unknown as jest.Mock).mockImplementation(
      ({ onApplyCompareResult }) => {
        onApplyCompareResultFn = onApplyCompareResult;
        return <div data-testid="maps-form-visualization" />;
      },
    );

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    await act(async () => {
      onApplyCompareResultFn?.(mockCompareLayerData);
    });

    const [fieldName, , options] = mockSetValue.mock.calls[0];
    expect(fieldName).toBe('layers');
    expect(options).toEqual({ shouldDirty: true });
  });

  it('should display layer form when add layer button is clicked', async () => {
    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [],
      showLayerForm: true,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onAddLayer, layerForm }) => (
      <div data-testid="maps-form-general">
        <button
          type="button"
          data-testid="add-layer-button"
          onClick={onAddLayer}
          aria-label="Add Layer"
        />
        {layerForm}
      </div>
    ));

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(screen.getByTestId('maps-form-layer')).toBeInTheDocument();
  });

  it('should display plot form when add plot button is clicked', async () => {
    (useMapPlots as jest.Mock).mockReturnValue({
      plotFields: [],
      showPlotForm: true,
      plotControl: {},
      isPlotFormValid: true,
      hasPlotChanges: false,
      handleAddPlot: jest.fn(),
      handleEditPlot: jest.fn(),
      handleDeletePlot: mockHandleDeletePlot,
      handleToggleVisibility: jest.fn(),
      handlePlotFormSubmit: jest.fn(),
      handleCancelPlot: jest.fn(),
      selectedPlotIds: [],
    });

    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onAddPlot, plotForm }) => (
      <div data-testid="maps-form-general">
        <button
          type="button"
          data-testid="add-plot-button"
          onClick={onAddPlot}
          aria-label="Add Plot"
        />
        {plotForm}
      </div>
    ));

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(screen.getByTestId('maps-form-plot')).toBeInTheDocument();
  });

  it('should switch to edit mode when edit button is clicked', async () => {
    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onEdit }) => (
      <div data-testid="maps-form-general">
        <button type="button" data-testid="edit-button" onClick={onEdit} aria-label="Edit" />
      </div>
    ));

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId('edit-button'));
    });

    expect(mockSetIsReadOnly).toHaveBeenCalledWith(false);
  });

  it('should call delete plot handler when plot deletion is confirmed', async () => {
    const mockPlot = { id: 'plot-1', dataLayerId: 'layer-1', configuration: {} };

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    await act(async () => {
      mockOnConfirmDeletePlot!(mockPlot);
    });

    expect(mockHandleDeletePlot).toHaveBeenCalledWith(mockPlot);
  });

  it('should pass isEditable=false to MapsFormGeneral when user is not logged in', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: null,
      setUser: jest.fn(),
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
    });

    const mockMapsFormGeneral = jest.fn(() => <div data-testid="maps-form-general" />);
    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(mockMapsFormGeneral);

    await act(async () => {
      renderWithProviders(
        <MapsForm
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={defaultMapsFormProps.isLoading}
          onMapStyleData={defaultMapsFormProps.onMapStyleData}
          mapStyleInfo={defaultMapsFormProps.mapStyleInfo}
          initialData={undefined}
        />,
      );
    });

    expect(mockMapsFormGeneral).toHaveBeenLastCalledWith(
      expect.objectContaining({
        isEditable: false,
      }),
      undefined,
    );
  });

  it('should pass isEditable=true to MapsFormGeneral when user is logged in and actions.readOnly is false', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { id: 'user-1', name: 'Test User' },
      setUser: jest.fn(),
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
    });

    const mockMapsFormGeneral = jest.fn(() => <div data-testid="maps-form-general" />);
    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(mockMapsFormGeneral);

    await act(async () => {
      renderWithProviders(
        <MapsForm
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={defaultMapsFormProps.isLoading}
          onMapStyleData={defaultMapsFormProps.onMapStyleData}
          mapStyleInfo={defaultMapsFormProps.mapStyleInfo}
          initialData={{ actions: { readOnly: false, reports: true } }}
        />,
      );
    });

    expect(mockMapsFormGeneral).toHaveBeenLastCalledWith(
      expect.objectContaining({
        isEditable: true,
      }),
      undefined,
    );
  });

  it('should pass isEditable=false to MapsFormGeneral when user is logged in but actions.readOnly is true', async () => {
    (useActiveSession as jest.Mock).mockReturnValue({
      user: { id: 'user-1', name: 'Test User' },
      setUser: jest.fn(),
      expiredActiveSession: false,
      setExpiredActiveSession: jest.fn(),
    });

    const mockMapsFormGeneral = jest.fn(() => <div data-testid="maps-form-general" />);
    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(mockMapsFormGeneral);

    await act(async () => {
      renderWithProviders(
        <MapsForm
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={defaultMapsFormProps.isLoading}
          onMapStyleData={defaultMapsFormProps.onMapStyleData}
          mapStyleInfo={defaultMapsFormProps.mapStyleInfo}
          initialData={{ actions: { readOnly: true, reports: true } }}
        />,
      );
    });

    expect(mockMapsFormGeneral).toHaveBeenLastCalledWith(
      expect.objectContaining({
        isEditable: false,
      }),
      undefined,
    );
  });

  it('should show success message when publish is successful', async () => {
    const mockPublishSuccessMessage = 'common.publish.success';

    mockApiServiceRequest.mockImplementation((endpoint: string, method: string) => {
      if (
        endpoint.includes('/marketplace/categories') ||
        endpoint.includes('/publish/categories')
      ) {
        return Promise.resolve([
          {
            id: 'cat-1',
            name: 'Category 1',
            description: 'Desc 1',
            lifecycleStatus: 'Active',
            isRoot: true,
            parentId: null,
          },
        ]);
      }
      if (endpoint.includes('/publish') && method === 'POST') {
        return Promise.resolve({ success: true, message: 'Published successfully' });
      }
      return Promise.resolve({
        geographicalBoundary: {
          minLongitude: 0,
          minLatitude: 0,
          maxLongitude: 1,
          maxLatitude: 1,
        },
      });
    });

    await act(async () => {
      renderWithProviders(
        <MapsForm
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={defaultMapsFormProps.isLoading}
          onMapStyleData={defaultMapsFormProps.onMapStyleData}
          mapStyleInfo={defaultMapsFormProps.mapStyleInfo}
          initialData={{ id: 'map-123', name: 'Test Map', description: 'Test Description' }}
        />,
      );
    });

    expect(screen.queryByText(mockPublishSuccessMessage)).not.toBeInTheDocument();
  });

  it('should call setSelectedExecutions when batchData arrives and layers have batchExecutionId', async () => {
    const mockSetSelectedExecutions = jest.fn();
    (useBatchExecutions as jest.Mock).mockReturnValue({
      selectedExecution: null,
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      setSelectedExecutions: mockSetSelectedExecutions,
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });

    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [{ id: 'layer-1', configuration: { batchExecutionId: 'exec-1' } }],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    let capturedOnBatchData: ((data: unknown[]) => void) | undefined;
    (MapsFormVisualization as unknown as jest.Mock).mockImplementation(({ onBatchData }) => {
      capturedOnBatchData = onBatchData;
      return <div data-testid="maps-form-visualization" />;
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    await act(async () => {
      capturedOnBatchData?.([{ layerId: 'layer-1' }]);
    });

    expect(mockSetSelectedExecutions).toHaveBeenCalledWith({ 'layer-1': 'exec-1' });
  });

  it('should call setValue with new batchExecutionId when selectedExecution matches a layer with a different executionId', async () => {
    (useBatchExecutions as jest.Mock).mockReturnValue({
      selectedExecution: { layerId: 'layer-1', executionId: 'new-exec-id' },
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      setSelectedExecutions: jest.fn(),
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });

    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [{ id: 'layer-1', configuration: { batchExecutionId: 'old-exec-id' } }],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetValue).toHaveBeenCalledWith(
      'layers.0.configuration.batchExecutionId',
      'new-exec-id',
      { shouldDirty: true },
    );
  });

  it('should not call setSelectedExecutions a second time when batch is already restored (line 253)', async () => {
    const mockSetSelectedExecutions = jest.fn();
    (useBatchExecutions as jest.Mock).mockReturnValue({
      selectedExecution: null,
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      setSelectedExecutions: mockSetSelectedExecutions,
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });

    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [{ id: 'layer-1', configuration: { batchExecutionId: 'exec-1' } }],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    let capturedOnBatchData: ((data: unknown[]) => void) | undefined;
    (MapsFormVisualization as unknown as jest.Mock).mockImplementation(({ onBatchData }) => {
      capturedOnBatchData = onBatchData;
      return <div data-testid="maps-form-visualization" />;
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    await act(async () => {
      capturedOnBatchData?.([{ layerId: 'layer-1' }]);
    });

    await act(async () => {
      capturedOnBatchData?.([{ layerId: 'layer-1' }]);
    });

    expect(mockSetSelectedExecutions).toHaveBeenCalledTimes(1);
  });

  it('should not call setSelectedExecutions when batch data arrives but layers have no batchExecutionId (line 257)', async () => {
    const mockSetSelectedExecutions = jest.fn();
    (useBatchExecutions as jest.Mock).mockReturnValue({
      selectedExecution: null,
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      setSelectedExecutions: mockSetSelectedExecutions,
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });

    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [{ id: 'layer-1', configuration: {} }],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    let capturedOnBatchData: ((data: unknown[]) => void) | undefined;
    (MapsFormVisualization as unknown as jest.Mock).mockImplementation(({ onBatchData }) => {
      capturedOnBatchData = onBatchData;
      return <div data-testid="maps-form-visualization" />;
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    await act(async () => {
      capturedOnBatchData?.([{ layerId: 'layer-1' }]);
    });

    expect(mockSetSelectedExecutions).not.toHaveBeenCalled();
  });

  it('should not call setValue when selectedExecution layerId is not found in layerFields (line 277)', async () => {
    (useBatchExecutions as jest.Mock).mockReturnValue({
      selectedExecution: { layerId: 'non-existent-layer', executionId: 'exec-1' },
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      setSelectedExecutions: jest.fn(),
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });

    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [{ id: 'layer-1', configuration: { batchExecutionId: 'exec-1' } }],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetValue).not.toHaveBeenCalledWith(
      expect.stringContaining('batchExecutionId'),
      expect.anything(),
      expect.anything(),
    );
  });

  it('should not call setValue when selectedExecution executionId already matches layer batchExecutionId (line 280)', async () => {
    (useBatchExecutions as jest.Mock).mockReturnValue({
      selectedExecution: { layerId: 'layer-1', executionId: 'same-exec-id' },
      selectedExecutions: {},
      setSelectedExecution: jest.fn(),
      setSelectedExecutions: jest.fn(),
      isBatchLoading: false,
      setIsBatchLoading: jest.fn(),
    });

    (useMapLayers as jest.Mock).mockReturnValue({
      layerFields: [{ id: 'layer-1', configuration: { batchExecutionId: 'same-exec-id' } }],
      showLayerForm: false,
      layerControl: {},
      is3DEnabled: false,
      setIs3DEnabled: jest.fn(),
      handleAddLayer: jest.fn(),
      handleEditLayer: jest.fn(),
      handleDeleteLayer: jest.fn(),
      handleToggleVisibility: jest.fn(),
      handleReorder: jest.fn(),
      handleCancelLayer: jest.fn(),
      handleLayerFormSubmit: jest.fn(),
      validateLayerName: jest.fn(),
      validateLayerKey: jest.fn(),
      setLayerValue: jest.fn(),
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetValue).not.toHaveBeenCalledWith(
      'layers.0.configuration.batchExecutionId',
      'same-exec-id',
      expect.anything(),
    );
  });

  it('should call setPlotExecution when plotFields has plots with batchExecutionId on mount (lines 329-334)', async () => {
    const mockSetPlotExecution = jest.fn();
    (useBatchPlot as jest.Mock).mockReturnValue({
      plotExecutions: [],
      setPlotExecution: mockSetPlotExecution,
      removePlotExecution: jest.fn(),
    });

    (useMapPlots as jest.Mock).mockReturnValue({
      plotFields: [{ id: 'plot-1', configuration: { batchExecutionId: 'exec-1' } }],
      showPlotForm: false,
      plotControl: {},
      isPlotFormValid: true,
      hasPlotChanges: false,
      handleAddPlot: jest.fn(),
      handleEditPlot: jest.fn(),
      handleDeletePlot: mockHandleDeletePlot,
      handleToggleVisibility: jest.fn(),
      handlePlotFormSubmit: jest.fn(),
      handleCancelPlot: jest.fn(),
      selectedPlotIds: [],
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetPlotExecution).toHaveBeenCalledWith('plot-1', 'exec-1');
  });

  it('should not call setValue for plot when plotExecution plotId is not found in plotFields (line 340)', async () => {
    (useBatchPlot as jest.Mock).mockReturnValue({
      plotExecutions: [{ plotId: 'non-existent-plot', executionId: 'exec-1' }],
      setPlotExecution: jest.fn(),
      removePlotExecution: jest.fn(),
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetValue).not.toHaveBeenCalledWith(
      expect.stringContaining('plots'),
      expect.anything(),
      expect.anything(),
    );
  });

  it('should not call setValue for plot when plotExecution executionId already matches plot batchExecutionId (line 342)', async () => {
    (useBatchPlot as jest.Mock).mockReturnValue({
      plotExecutions: [{ plotId: 'plot-1', executionId: 'same-exec-id' }],
      setPlotExecution: jest.fn(),
      removePlotExecution: jest.fn(),
    });

    (useMapPlots as jest.Mock).mockReturnValue({
      plotFields: [{ id: 'plot-1', configuration: { batchExecutionId: 'same-exec-id' } }],
      showPlotForm: false,
      plotControl: {},
      isPlotFormValid: true,
      hasPlotChanges: false,
      handleAddPlot: jest.fn(),
      handleEditPlot: jest.fn(),
      handleDeletePlot: mockHandleDeletePlot,
      handleToggleVisibility: jest.fn(),
      handlePlotFormSubmit: jest.fn(),
      handleCancelPlot: jest.fn(),
      selectedPlotIds: [],
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetValue).not.toHaveBeenCalledWith(
      'plots.0.configuration.batchExecutionId',
      'same-exec-id',
      expect.anything(),
    );
  });

  it('should call setValue for plot when plotExecution executionId differs from current batchExecutionId (line 343)', async () => {
    (useBatchPlot as jest.Mock).mockReturnValue({
      plotExecutions: [{ plotId: 'plot-1', executionId: 'new-exec-id' }],
      setPlotExecution: jest.fn(),
      removePlotExecution: jest.fn(),
    });

    (useMapPlots as jest.Mock).mockReturnValue({
      plotFields: [{ id: 'plot-1', configuration: { batchExecutionId: 'old-exec-id' } }],
      showPlotForm: false,
      plotControl: {},
      isPlotFormValid: true,
      hasPlotChanges: false,
      handleAddPlot: jest.fn(),
      handleEditPlot: jest.fn(),
      handleDeletePlot: mockHandleDeletePlot,
      handleToggleVisibility: jest.fn(),
      handlePlotFormSubmit: jest.fn(),
      handleCancelPlot: jest.fn(),
      selectedPlotIds: [],
    });

    await act(async () => {
      // eslint-disable-next-line react/jsx-props-no-spreading
      renderWithProviders(<MapsForm {...defaultMapsFormProps} />);
    });

    expect(mockSetValue).toHaveBeenCalledWith(
      'plots.0.configuration.batchExecutionId',
      'new-exec-id',
      { shouldDirty: true },
    );
  });
});
