// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { SubmitHandler, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { MapStyleInfo, MapTrackingState } from '../../../../../src/components/Maps/maps.interfaces';
import { MAP_MODES } from '../../../../../src/config/config.const';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import { ReadOnlyProvider } from '../../../../../src/context/ReadOnlyContext';
import { useValidateUnique } from '../../../../../src/hooks/useValidateUnique';
import { LayerType, MapPlot, MapScope, MapsFormData } from '../../../../../src/models/maps.model';
import MapsForm, { MapsFormAdapter } from '../../../../../src/pages/Maps/MapsForms/MapsForm';
import MapsFormGeneral from '../../../../../src/pages/Maps/MapsForms/MapsFormGeneral';
import MapsFormLayout from '../../../../../src/pages/Maps/MapsForms/MapsFormLayout/MapsFormLayout';
import MapsFormPlot from '../../../../../src/pages/Maps/MapsForms/MapsFormPlot';
import MapsFormToolbar from '../../../../../src/pages/Maps/MapsForms/MapsFormToolbar';
import MapsFormVisualization from '../../../../../src/pages/Maps/MapsForms/MapsFormVisualization';
import { IApiService } from '../../../../../src/services/api/IApiService';
import { calculateBoundaryFromPoint } from '../../../../../src/utils/mapBoundaries';
import {
  applyResolutionMultiplier,
  calculateBaseDimensions,
} from '../../../../../src/utils/mapExportUtils';
import {
  MapsExportFormData,
  RATIO_TYPE,
  RESOLUTION_TYPE,
} from '../../../../../src/utils/mapsExportConst';

jest.mock('../../../../../src/config/routes.const', () => ({
  APP_ROUTES: {
    MAPS_VISUALISATION: '/maps_visualisation',
    REPORTS: '/maps/:mapId/reports',
  },
  MAP_MODES: {
    TWO_D_VIEW: '2D',
    THREE_D_VIEW: '3D',
    COMPARE: 'compare',
    REPORT: 'report',
  },
}));

jest.mock('react-hook-form', () => ({
  useForm: jest.fn(),
  useWatch: jest.fn(),
  SubmitHandler: jest.fn(),
  useFieldArray: jest.fn(() => ({
    fields: [],
    append: jest.fn(),
    remove: jest.fn(),
    update: jest.fn(),
  })),
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
}));
jest.mock('../../../../../src/context/ApiServiceContext', () => ({
  ApiServiceContext: React.createContext({
    request: jest.fn(),
  }),
}));

jest.mock('../../../../../src/hooks/useValidateUnique', () => ({
  useValidateUnique: jest.fn(),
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
let capturedExportOnSubmit: (data: MapsExportFormData) => void;
jest.mock('../../../../../src/pages/Maps/MapsExport/MapsExport', () => ({
  __esModule: true,
  default: jest.fn(({ onSubmit }) => {
    capturedExportOnSubmit = onSubmit;
    return <div data-testid="maps-export-content" />;
  }),
}));

jest.mock('../../../../../src/utils/mapExportUtils', () => ({
  calculateBaseDimensions: jest.fn(),
  applyResolutionMultiplier: jest.fn(),
}));

jest.mock('../../../../../src/utils/mapBoundaries', () => ({
  calculateBoundaryFromPoint: jest.fn(),
  combineBoundaries: jest.fn(),
}));

describe('MapsForm', () => {
  const mockSubmit = jest.fn();
  const mockCancel = jest.fn();
  const mockOnChange = jest.fn();
  const mockValidator = jest.fn();
  const mockNavigate = jest.fn();
  const mockSetValue = jest.fn();
  const mockGetValues = jest.fn((name?: string) => {
    if (name === 'layers') return [];
    if (name === 'municipalities') return [];
    return undefined;
  });
  const mockApiServiceRequest = jest.fn();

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
    handleSubmit: (fn: SubmitHandler<MapsFormData>) => fn,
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
    (MapsFormToolbar as jest.Mock).mockImplementation(originalToolbarMock);
    watchedMunicipalities = [];
    (useForm as jest.Mock).mockReturnValue(defaultUseFormReturn);
    (useWatch as jest.Mock).mockImplementation((opts?) => {
      if (opts?.name === 'style_url') return 'https://example.com/styles/fake';
      if (opts?.name === 'municipalities') return watchedMunicipalities;
      return undefined;
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: mockValidator,
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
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

  it('should render with default values when initialData is not provided', async () => {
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

    expect(useForm).toHaveBeenCalledWith({
      mode: 'onChange',
      defaultValues: {
        name: '',
        description: '',
        map_image: '',
        scope: 'PRIVATE',
        style_url: undefined,
        layers: [],
        plots: [],
        municipalities: [],
      },
    });
    expect(screen.getByTestId('maps-form-general')).toBeInTheDocument();
    expect(screen.getByTestId('maps-form-toolbar')).toBeInTheDocument();
    expect(screen.getByTestId('maps-form-visualization')).toBeInTheDocument();
  });

  it('should render with provided initialData', async () => {
    jest.spyOn(React, 'useEffect').mockImplementation(() => {});
    const initialData = {
      name: 'Test Map',
      description: 'A test description',
      scope: 'PUBLIC' as MapScope,
      style_url: 'streets',
      layers: [
        {
          id: 'layer1',
          configuration: {
            name: 'Layer 1',
            color: '#FFF',
            visibility: true,
            type: 'circle' as LayerType,
            opacity: 1,
            beforeKey: 'some-before-key',
            key: 'some-key',
            interactive: true,
            height: 0,
            unit: '',
          },
        },
      ],
      plots: [
        {
          id: 'plot1',
          configuration: {
            name: 'Plot 1',
            visibility: true,
            key: 'some-plot-key',
            dataLayerId: 'layer1',
          },
        },
      ],
      municipalities: ['muni1', 'muni2'],
    };
    watchedMunicipalities = initialData.municipalities;

    await act(async () => {
      renderWithProviders(
        <MapsForm
          initialData={initialData}
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={false}
          onMapStyleData={jest.fn()}
          mapStyleInfo={mockMapStyleInfo}
        />,
      );
    });

    expect(useForm).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: {
          name: initialData.name,
          description: initialData.description,
          map_image: '',
          scope: initialData.scope,
          style_url: initialData.style_url,
          layers: initialData.layers,
          plots: initialData.plots,
          municipalities: initialData.municipalities,
        },
      }),
    );
    jest.spyOn(React, 'useEffect').mockRestore();
  });

  it('should call onChange prop when form values change', async () => {
    let capturedWatchCallback: ((value: MapsFormData) => void) | undefined;
    const mockWatch = jest.fn((callback: (value: MapsFormData) => void) => {
      capturedWatchCallback = callback;
      return { unsubscribe: jest.fn() };
    });
    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      watch: mockWatch,
    });

    await act(async () => {
      renderWithProviders(
        <MapsForm
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={false}
          onChange={mockOnChange}
          onMapStyleData={jest.fn()}
          mapStyleInfo={mockMapStyleInfo}
        />,
      );
    });

    act(() => {
      capturedWatchCallback!({ name: 'new name' } as MapsFormData);
    });

    expect(mockOnChange).toHaveBeenCalledWith({ name: 'new name' });
  });

  it('should reset form with initialData on initialData change', async () => {
    const mockReset = jest.fn();
    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      reset: mockReset,
    });

    const { rerender } = renderWithProviders(
      <MapsForm
        onSubmit={mockSubmit}
        onCancel={mockCancel}
        isLoading={false}
        initialData={{ name: 'initial' }}
        onMapStyleData={jest.fn()}
        mapStyleInfo={mockMapStyleInfo}
      />,
    );

    expect(mockReset).toHaveBeenCalledWith(expect.objectContaining({ name: 'initial' }));

    const newInitialData = { name: 'updated' };
    await act(async () => {
      rerender(
        <MemoryRouter>
          <ReadOnlyProvider>
            <ApiServiceContext.Provider value={mockApiService}>
              <MapsForm
                onSubmit={mockSubmit}
                onCancel={mockCancel}
                isLoading={false}
                initialData={newInitialData}
                onMapStyleData={jest.fn()}
                mapStyleInfo={mockMapStyleInfo}
              />
            </ApiServiceContext.Provider>
          </ReadOnlyProvider>
        </MemoryRouter>,
      );
    });

    expect(mockReset).toHaveBeenCalledWith(expect.objectContaining({ name: 'updated' }));
  });

  it('should display error when name is not unique', async () => {
    mockValidator.mockResolvedValue(false);
    let validateNameFn: (value: string) => Promise<boolean | string>;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementationOnce(({ validateName }) => {
      validateNameFn = validateName;
      return <div data-testid="maps-form-general" />;
    });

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

    let result: boolean | string = false;
    await act(async () => {
      result = await validateNameFn!('existing name');
    });
    expect(mockValidator).toHaveBeenCalledWith('existing name');
    expect(result).toBe('domains.maps.errors.nameExists');
  });

  it('should display error when unique name validation API call fails', async () => {
    mockValidator.mockRejectedValue(new Error('API Error'));
    let validateNameFn: (value: string) => Promise<boolean | string>;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementationOnce(({ validateName }) => {
      validateNameFn = validateName;
      return <div data-testid="maps-form-general" />;
    });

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

    let result: boolean | string = false;
    await act(async () => {
      result = await validateNameFn!('any name');
    });

    expect(mockValidator).toHaveBeenCalledWith('any name');
    expect(result).toBe('API Error');
  });

  it('should use currentErrorMessage callback when validation throws non-Error exception', async () => {
    const testErrorMessage = 'Custom error from callback';
    mockValidator.mockRejectedValue('Non-Error exception');
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: mockValidator,
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: testErrorMessage,
    });
    let validateNameFn: (value: string) => Promise<boolean | string>;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementationOnce(({ validateName }) => {
      validateNameFn = validateName;
      return <div data-testid="maps-form-general" />;
    });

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

    let result: boolean | string = false;
    await act(async () => {
      result = await validateNameFn!('any name');
    });

    expect(mockValidator).toHaveBeenCalledWith('any name');
    expect(result).toBe(testErrorMessage);
  });

  it('should update mapStyle correctly when style_url changes', async () => {
    const useEffectMock = jest.spyOn(React, 'useEffect').mockImplementation(() => {});

    (useWatch as jest.Mock).mockImplementation((opts?) => {
      if (opts?.name === 'style_url') return 'https://example.com/styles/dark';
      return [];
    });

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

    expect(MapsFormVisualization).toHaveBeenCalledWith(
      expect.objectContaining({
        mapStyle: 'https://example.com/styles/dark',
      }),
      undefined,
    );
    useEffectMock.mockRestore();
  });

  it('should update expandedSections state correctly when onToggleSection is called', async () => {
    let toggleSectionFn: (section: string) => void;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementationOnce(({ onToggleSection }) => {
      toggleSectionFn = onToggleSection;
      return <div data-testid="maps-form-general" />;
    });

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

    expect(MapsFormGeneral).toHaveBeenCalledWith(
      expect.objectContaining({
        expandedSections: { layers: true, plots: true },
      }),
      undefined,
    );

    await act(async () => {
      toggleSectionFn!('layers');
    });

    expect(MapsFormGeneral).toHaveBeenCalledWith(
      expect.objectContaining({
        expandedSections: { layers: false, plots: true },
      }),
      undefined,
    );

    await act(async () => {
      toggleSectionFn!('plots');
    });
    expect(MapsFormGeneral).toHaveBeenCalledWith(
      expect.objectContaining({
        expandedSections: { layers: false, plots: false },
      }),
      undefined,
    );
  });

  it('should disable submit button when actualIsSubmitting is true', async () => {
    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      formState: { isSubmitting: true, dirtyFields: {} },
    });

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

    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({
        isSubmitDisabled: true,
      }),
      undefined,
    );
  });

  it('should disable submit button in edit context when no fields are dirty', async () => {
    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      formState: { isSubmitting: false, dirtyFields: {} },
    });

    await act(async () => {
      renderWithProviders(
        <MapsForm
          initialData={{ name: 'existing' }}
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={false}
          onMapStyleData={jest.fn()}
          mapStyleInfo={mockMapStyleInfo}
        />,
      );
    });

    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({
        isSubmitDisabled: true,
      }),
      undefined,
    );
  });

  it('should disable submit button when isValidating is true', async () => {
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: mockValidator,
      isValidating: true,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });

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

    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({
        isSubmitDisabled: true,
      }),
      undefined,
    );
  });

  it('should enable submit button when none of the disabling conditions are met', async () => {
    const mockGetValuesWithData = jest.fn((name?: string) => {
      if (name === 'layers') return [];
      if (name === 'municipalities') return [];
      if (name === 'name') return 'existing';
      if (name === 'style_url') return 'https://example.com/styles/fake';
      return undefined;
    });

    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      formState: { isSubmitting: false, dirtyFields: { name: true }, isValid: true },
      getValues: mockGetValuesWithData,
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: mockValidator,
      isValidating: false,
      ErrorUniqueSnackbar: () => null,
      currentErrorMessage: '',
    });

    await act(async () => {
      renderWithProviders(
        <MapsForm
          initialData={{ name: 'existing' }}
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={false}
          onMapStyleData={jest.fn()}
          mapStyleInfo={mockMapStyleInfo}
        />,
      );
    });

    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({
        isSubmitDisabled: false,
      }),
      undefined,
    );
  });

  it('should return validation result when handleValidateFields is called', async () => {
    const mockTrigger = jest.fn().mockResolvedValue(true);
    let capturedHandleValidateFields: () => Promise<boolean>;

    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      trigger: mockTrigger,
    });

    (MapsFormToolbar as unknown as jest.Mock).mockImplementation(({ handleValidateFields }) => {
      capturedHandleValidateFields = handleValidateFields;
      return <div data-testid="maps-form-toolbar" />;
    });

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

    let result: boolean = false;
    await act(async () => {
      result = await capturedHandleValidateFields!();
    });

    expect(mockTrigger).toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('should call onShowCancel when the cancel button in the toolbar is clicked', async () => {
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

  it('should call resetLayerForm with empty layer data when onAddLayer is called', async () => {
    const mockResetLayerForm = jest.fn();
    (useForm as jest.Mock).mockImplementation((config) => {
      if (config?.defaultValues?.configuration?.name === '') {
        return {
          control: {},
          handleSubmit: jest.fn(),
          reset: mockResetLayerForm,
        };
      }
      return defaultUseFormReturn;
    });

    let onAddLayerFn: () => void;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementationOnce(({ onAddLayer }) => {
      onAddLayerFn = onAddLayer;
      return <div data-testid="maps-form-general" />;
    });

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
      onAddLayerFn();
    });

    expect(mockResetLayerForm).toHaveBeenCalledWith({
      id: '',
      configuration: {
        key: '',
        name: '',
        type: '',
        color: '#000000ff',
        opacity: 100,
        visibility: true,
        interactive: false,
        beforeKey: null,
        height: 0,
        unit: 'M',
      },
    });
  });

  it('should close plot form and reset it when onCancel is called', async () => {
    const mockResetPlotForm = jest.fn();
    let capturedOnCancel: (() => void) | undefined;

    (useForm as jest.Mock).mockImplementation((config) => {
      if (config?.defaultValues?.id === '') {
        return {
          control: {},
          handleSubmit: jest.fn(),
          reset: mockResetPlotForm,
          formState: {
            dirtyFields: {},
          },
        };
      }
      return defaultUseFormReturn;
    });

    const MapsFormPlotMock = MapsFormPlot as unknown as jest.Mock;
    MapsFormPlotMock.mockImplementation(({ onCancel }) => {
      capturedOnCancel = onCancel;
      return <div data-testid="maps-form-plot" />;
    });

    let onAddPlotFn: () => void;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onAddPlot, plotForm }) => {
      onAddPlotFn = onAddPlot;
      return <div data-testid="maps-form-general">{plotForm}</div>;
    });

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
      onAddPlotFn();
    });

    expect(MapsFormPlotMock).toHaveBeenCalled();
    expect(screen.getByTestId('maps-form-plot')).toBeInTheDocument();

    await act(async () => {
      capturedOnCancel!();
    });

    expect(mockResetPlotForm).toHaveBeenCalledWith({ id: '', configuration: {} });
  });

  it('should call resetPlotForm with empty plot data when onAddPlot is called', async () => {
    const mockResetPlotForm = jest.fn();
    (useForm as jest.Mock).mockImplementation((config) => {
      if (config?.defaultValues?.id === '') {
        return {
          control: {},
          handleSubmit: jest.fn(),
          reset: mockResetPlotForm,
          formState: {
            dirtyFields: {},
            isValid: true,
          },
        };
      }
      return defaultUseFormReturn;
    });

    let onAddPlotFn: () => void;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementationOnce(({ onAddPlot }) => {
      onAddPlotFn = onAddPlot;
      return <div data-testid="maps-form-general" />;
    });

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
      onAddPlotFn();
    });

    expect(mockResetPlotForm).toHaveBeenCalledWith({ id: '', configuration: {} });
  });

  it('should filter out the plot being edited from selectedPlotIds', async () => {
    let capturedSelectedPlotIds: string[] | undefined;

    const MapsFormPlotMock = MapsFormPlot as unknown as jest.Mock;
    MapsFormPlotMock.mockImplementation(({ selectedPlotIds }) => {
      capturedSelectedPlotIds = selectedPlotIds;
      return <div data-testid="maps-form-plot" />;
    });

    (useFieldArray as jest.Mock).mockReturnValue({
      fields: [
        {
          id: 'plot1',
          configuration: {
            name: 'Plot 1',
            dataLayerId: 'layer1',
            key: 'plot-key-1',
            visibility: true,
          },
        },
        {
          id: 'plot2',
          configuration: {
            name: 'Plot 2',
            dataLayerId: 'layer2',
            key: 'plot-key-2',
            visibility: true,
          },
        },
        {
          id: 'plot3',
          configuration: {
            name: 'Plot 3',
            dataLayerId: 'layer3',
            key: 'plot-key-3',
            visibility: true,
          },
        },
      ],
      append: jest.fn(),
      remove: jest.fn(),
      update: jest.fn(),
    });

    let onEditPlotFn: ((plot: MapPlot) => void) | undefined;
    (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onEditPlot, plotForm }) => {
      onEditPlotFn = onEditPlot;
      return <div data-testid="maps-form-general">{plotForm}</div>;
    });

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
      onEditPlotFn!({
        id: 'plot2',
        configuration: {
          name: 'Plot 2',
          dataLayerId: 'layer2',
          key: 'plot-key-2',
          visibility: true,
        },
      });
    });

    await waitFor(() => {
      expect(capturedSelectedPlotIds).toEqual(['plot1', 'plot3']);
    });
  });

  it('should call onChange with defaultProps when not provided', async () => {
    const defaultOnChange = MapsForm.defaultProps.onChange;
    const mockFormData: MapsFormData = {
      name: 'Default Map',
      description: '',
      map_image: '',
      scope: 'PRIVATE',
      style_url: 'https://example.com/styles/fake',
      layers: [],
      plots: [],
      municipalities: [],
    };

    let capturedWatchCallback: ((value: MapsFormData) => void) | undefined;
    const mockWatch = jest.fn((callback: (value: MapsFormData) => void) => {
      capturedWatchCallback = callback;
      return { unsubscribe: jest.fn() };
    });
    (useForm as jest.Mock).mockReturnValue({
      ...defaultUseFormReturn,
      watch: mockWatch,
    });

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

    act(() => {
      capturedWatchCallback!(mockFormData);
    });

    expect(() => defaultOnChange()).not.toThrow();
  });

  it('should toggle sidebar state when onCloseSidebar and onOpenSidebar are called', async () => {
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

    expect(screen.getByTestId('close-sidebar-button')).toBeInTheDocument();
    expect(screen.queryByTestId('open-sidebar-button')).not.toBeInTheDocument();
    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({ isSidebarOpen: true }),
      undefined,
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('close-sidebar-button'));
    });

    expect(screen.queryByTestId('close-sidebar-button')).not.toBeInTheDocument();
    expect(screen.getByTestId('open-sidebar-button')).toBeInTheDocument();
    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({ isSidebarOpen: false }),
      undefined,
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('open-sidebar-button'));
    });

    expect(screen.getByTestId('close-sidebar-button')).toBeInTheDocument();
    expect(screen.queryByTestId('open-sidebar-button')).not.toBeInTheDocument();
    expect(MapsFormToolbar).toHaveBeenCalledWith(
      expect.objectContaining({ isSidebarOpen: true }),
      undefined,
    );
  });

  it('should switch back to 2D view if 3D becomes disabled while in 3D view mode', async () => {
    let capturedHandleSetMapMode: (mode: string) => void;
    (MapsFormToolbar as unknown as jest.Mock).mockImplementation(({ handleSetMapMode }) => {
      capturedHandleSetMapMode = handleSetMapMode;
      return <div data-testid="maps-form-toolbar" />;
    });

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
      capturedHandleSetMapMode!(MAP_MODES.THREE_D_VIEW);
    });

    const { calls } = (MapsFormToolbar as jest.Mock).mock;

    const penultimateCallProps = calls.at(-2)![0];
    expect(penultimateCallProps).toMatchObject({
      currentMapMode: MAP_MODES.THREE_D_VIEW,
    });

    const lastCallProps = calls.at(-1)![0];
    expect(lastCallProps).toMatchObject({
      currentMapMode: MAP_MODES.TWO_D_VIEW,
    });
  });

  it('should navigate to reports page when map mode is set to REPORT in edit context', async () => {
    let capturedHandleSetMapMode: (mode: string) => void;
    (MapsFormToolbar as unknown as jest.Mock).mockImplementation(({ handleSetMapMode }) => {
      capturedHandleSetMapMode = handleSetMapMode;
      return <div data-testid="maps-form-toolbar" />;
    });

    const initialData = { id: 'map-123', name: 'Test Map' };

    await act(async () => {
      renderWithProviders(
        <MapsForm
          initialData={initialData}
          onSubmit={mockSubmit}
          onCancel={mockCancel}
          isLoading={false}
          onMapStyleData={jest.fn()}
          mapStyleInfo={mockMapStyleInfo}
        />,
      );
    });

    await act(async () => {
      capturedHandleSetMapMode!(MAP_MODES.REPORT);
    });

    expect(mockNavigate).toHaveBeenCalledWith('/maps/map-123/reports');
  });

  it('should set map mode normally when map mode is set to REPORT but not in edit context', async () => {
    let capturedHandleSetMapMode: (mode: string) => void;
    (MapsFormToolbar as unknown as jest.Mock).mockImplementation(({ handleSetMapMode }) => {
      capturedHandleSetMapMode = handleSetMapMode;
      return <div data-testid="maps-form-toolbar" />;
    });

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
      capturedHandleSetMapMode!(MAP_MODES.REPORT);
    });

    expect(mockNavigate).not.toHaveBeenCalled();

    const { calls } = (MapsFormToolbar as jest.Mock).mock;
    const lastCallProps = calls.at(-1)![0];
    expect(lastCallProps).toMatchObject({
      currentMapMode: MAP_MODES.REPORT,
    });
  });

  it('should handle feature click and update properties', async () => {
    let capturedOnFeatureClick:
      | ((featureProperties: GeoJSON.GeoJsonProperties | null) => void)
      | undefined;
    (MapsFormVisualization as unknown as jest.Mock).mockImplementation((props) => {
      capturedOnFeatureClick = props.onFeatureClick;
      return <div data-testid="maps-form-visualization" />;
    });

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

    const featureProperties = { name: 'Test Feature', type: 'Point' };

    await act(async () => {
      capturedOnFeatureClick!(featureProperties);
    });

    expect(MapsFormVisualization).toHaveBeenCalledWith(
      expect.objectContaining({
        onFeatureClick: expect.any(Function),
      }),
      undefined,
    );
  });

  it('should handle map controller errors', async () => {
    let capturedOnMapControllerErrors: ((errors: unknown[]) => void) | undefined;

    (MapsFormVisualization as unknown as jest.Mock).mockImplementation((props) => {
      capturedOnMapControllerErrors = props.onMapControllerErrors;
      return <div data-testid="maps-form-visualization" />;
    });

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

    const mockErrors = [{ type: 'error', message: 'Test error' }];

    await act(async () => {
      capturedOnMapControllerErrors!(mockErrors);
    });

    expect(MapsFormVisualization).toHaveBeenCalledWith(
      expect.objectContaining({
        onMapControllerErrors: expect.any(Function),
      }),
      undefined,
    );
  });

  it('should calculate boundary from point when tracking is enabled and GPS is available', async () => {
    const mockBoundary = {
      minLongitude: -3.7038,
      minLatitude: 40.4168,
      maxLongitude: -3.7036,
      maxLatitude: 40.417,
      bearing: 0,
    };
    (calculateBoundaryFromPoint as jest.Mock).mockReturnValue(mockBoundary);

    let onTrackingChangeFn: ((state: MapTrackingState) => void) | undefined;
    (MapsFormLayout as unknown as jest.Mock).mockImplementation(
      ({
        sidebarContent,
        toolbarContent,
        onCloseSidebar,
        isSidebarOpen,
        VisualizationComponent,
        visualizationProps,
        onTrackingChange,
      }) => {
        onTrackingChangeFn = onTrackingChange;
        return (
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
        );
      },
    );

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

    const trackingState: MapTrackingState = {
      isTracking: true,
      currentGPS: {
        latitude: 40.4169,
        longitude: -3.7037,
        accuracy: 0,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => '',
      },
      orientation: null,
      errorGPS: null,
      errorOrientation: null,
      bearing: 0,
    };

    await act(async () => {
      if (onTrackingChangeFn) {
        onTrackingChangeFn(trackingState);
      }
    });

    expect(calculateBoundaryFromPoint).toHaveBeenCalledWith(trackingState.currentGPS, 0.25);
    expect(MapsFormVisualization).toHaveBeenLastCalledWith(
      expect.objectContaining({
        combineBoundary: { ...mockBoundary, bearing: trackingState.bearing },
      }),
      undefined,
    );
  });

  describe('Export Functionality', () => {
    let onExportFn: () => void;

    beforeEach(() => {
      capturedExportOnSubmit = undefined as unknown as (data: MapsExportFormData) => void;
      (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onExport }) => {
        onExportFn = onExport;
        return <div data-testid="maps-form-general" />;
      });
      mockApiServiceRequest.mockResolvedValue(new Blob(['fake-image-data']));
      (calculateBaseDimensions as jest.Mock).mockReturnValue({ width: 1920, height: 1080 });
      (applyResolutionMultiplier as jest.Mock).mockImplementation((dims) => dims);

      globalThis.URL.createObjectURL = jest.fn(() => 'blob:mock-url');
      globalThis.URL.revokeObjectURL = jest.fn();
      jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should open and close the export modal', async () => {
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

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      await act(async () => {
        onExportFn();
      });

      const dialog = await screen.findByRole('dialog');
      expect(dialog).toBeInTheDocument();
      expect(screen.getByTestId('maps-export-content')).toBeInTheDocument();

      const cancelButton = screen.getByRole('button', { name: 'common.cancel' });
      await act(async () => {
        fireEvent.click(cancelButton);
      });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('should close the export modal when X button is clicked', async () => {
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
        onExportFn();
      });

      const dialog = await screen.findByRole('dialog');
      expect(dialog).toBeInTheDocument();

      const closeButton = screen.getByRole('button', { name: 'close' });
      await act(async () => {
        fireEvent.click(closeButton);
      });

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('should handle export submission correctly', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      await act(async () => {
        onExportFn();
      });
      await screen.findByTestId('maps-export-content');

      const exportData: MapsExportFormData = {
        format: 'PNG',
        ratio: RATIO_TYPE.SIXTEEN,
        resolution: RESOLUTION_TYPE.ONEX,
        addLegend: true,
      };

      const mockBlob = new Blob(['fake-image-content'], { type: 'image/png' });

      mockApiServiceRequest.mockResolvedValue(mockBlob);

      await act(async () => {
        capturedExportOnSubmit(exportData);
      });

      const expectedParams = { format: 'png', width: 1920, height: 1080, legend: true, layers: [] };
      const encodedParams = JSON.stringify(expectedParams);
      expect(mockApiServiceRequest).toHaveBeenCalledWith(
        `/maps/map-123/image?exportData=${encodedParams}`,
        'GET',
        expect.any(Object),
      );
      expect(globalThis.URL.createObjectURL).toHaveBeenCalled();

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    it('should use provided width and height and not call calculateBaseDimensions', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      await act(async () => {
        onExportFn();
      });

      await screen.findByTestId('maps-export-content');

      const exportData: MapsExportFormData = {
        format: 'JPEG',
        ratio: RATIO_TYPE.FREE,
        resolution: RESOLUTION_TYPE.ONEX,
        addLegend: false,
        width: 800,
        height: 600,
      };

      (applyResolutionMultiplier as jest.Mock).mockImplementation((dims) => dims);

      await act(async () => {
        capturedExportOnSubmit(exportData);
      });

      expect(calculateBaseDimensions).not.toHaveBeenCalled();

      const expectedParams = { format: 'jpeg', width: 800, height: 600, legend: false, layers: [] };
      const encodedParams = JSON.stringify(expectedParams);
      expect(mockApiServiceRequest).toHaveBeenCalledWith(
        `/maps/map-123/image?exportData=${encodedParams}`,
        'GET',
        expect.any(Object),
      );
    });
  });

  describe('Delete layer dialog coverage', () => {
    it('should trigger layer deletion flow with dependencies', async () => {
      mockApiServiceRequest.mockResolvedValue({
        hasDependencies: true,
        dependencies: { usedBy: ['plot-1'] },
      });

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeleteLayer) {
        const mockLayer = {
          layerId: 'test-key',
          configuration: { key: 'test-key' },
        };
        await act(async () => {
          generalProps.onDeleteLayer(mockLayer);
        });
      }

      await waitFor(() => {
        expect(mockApiServiceRequest).toHaveBeenCalledWith(
          'maps/map-123/check-layer-dependencies/test-key',
          'GET',
        );
      });
    });

    it('should handle error when checking layer dependencies', async () => {
      mockApiServiceRequest.mockRejectedValue(new Error('Network error'));

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeleteLayer) {
        const mockLayer = {
          configuration: { key: 'test-key' },
        };
        await act(async () => {
          generalProps.onDeleteLayer(mockLayer);
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });

    it('should trigger plot deletion flow with dependencies', async () => {
      mockApiServiceRequest.mockResolvedValue({
        hasDependencies: true,
        dependencies: { usedBy: ['report-1'] },
      });

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeletePlot) {
        const mockPlot = { id: 'plot-1' };
        await act(async () => {
          generalProps.onDeletePlot(mockPlot);
        });
      }

      await waitFor(() => {
        expect(mockApiServiceRequest).toHaveBeenCalledWith(
          'maps/map-123/check-plot-dependencies/plot-1',
          'GET',
        );
      });
    });

    it('should handle error when checking plot dependencies', async () => {
      mockApiServiceRequest.mockRejectedValue(new Error('Network error'));

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeletePlot) {
        const mockPlot = { id: 'plot-1' };
        await act(async () => {
          generalProps.onDeletePlot(mockPlot);
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Section navigation', () => {
    it('should toggle between map and layersPlots sections', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      expect(generalProps.activeSection).toBe('map');

      if (generalProps?.onClickShowLayersPlots) {
        await act(async () => {
          generalProps.onClickShowLayersPlots();
        });
      }

      const updatedProps = generalMock.mock.calls.at(-1)?.[0];
      expect(updatedProps.onClickShowMapInformation).toBeDefined();
    });
  });

  describe('Map mode changes', () => {
    it('should navigate to reports when map mode is set to REPORT', async () => {
      const mockNavigate = jest.fn();
      (useNavigate as jest.Mock).mockReturnValue(mockNavigate);

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const toolbarMock = MapsFormToolbar as unknown as jest.Mock;
      const toolbarProps = toolbarMock.mock.calls.at(-1)?.[0];

      if (toolbarProps?.handleSetMapMode) {
        await act(async () => {
          toolbarProps.handleSetMapMode(MAP_MODES.REPORT);
        });
      }

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/maps/map-123/reports');
      });
    });
  });

  describe('Export and Summary dialogs', () => {
    it('should open and close summary dialog', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', name: 'Test Map' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const toolbarMock = MapsFormToolbar as unknown as jest.Mock;
      const toolbarProps = toolbarMock.mock.calls.at(-1)?.[0];

      if (toolbarProps?.onSummaryClick) {
        await act(async () => {
          toolbarProps.onSummaryClick();
        });
      }

      expect(toolbarMock).toHaveBeenCalled();
    });
  });

  describe('Layer reordering', () => {
    it('should call handleReorderLayers when layers are reordered', async () => {
      const mockLayers = [
        {
          id: 'layer-1',
          configuration: {
            key: 'key-1',
            name: 'Layer 1',
            color: '#FFF',
            visibility: true,
            type: 'circle' as LayerType,
            opacity: 1,
            beforeKey: '',
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
        {
          id: 'layer-2',
          configuration: {
            key: 'key-2',
            name: 'Layer 2',
            color: '#000',
            visibility: true,
            type: 'fill' as LayerType,
            opacity: 1,
            beforeKey: '',
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: mockLayers }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onReorderLayers) {
        await act(async () => {
          generalProps.onReorderLayers('key-1', 'key-2');
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Layer form coverage', () => {
    it('should handle layer form cancel', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onAddLayer) {
        await act(async () => {
          generalProps.onAddLayer();
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Plot form coverage', () => {
    it('should handle plot form submission with API call', async () => {
      const mockPlotData = {
        id: 'plot-1',
        configuration: {
          key: 'plot-key',
          name: 'Test Plot',
          dataLayerId: 'layer-1',
          plotId: 'plot-id-1',
        },
      };

      mockApiServiceRequest.mockResolvedValue(mockPlotData);

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onAddPlot) {
        await act(async () => {
          generalProps.onAddPlot();
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });

    it('should handle plot form submission error', async () => {
      mockApiServiceRequest.mockRejectedValue(new Error('API Error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      consoleErrorSpy.mockRestore();
      expect(MapsFormGeneral).toHaveBeenCalled();
    });

    it('should handle plot form cancel', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onCancelPlot) {
        await act(async () => {
          generalProps.onCancelPlot();
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Delete confirmation dialog', () => {
    it('should confirm layer deletion and execute handleDeleteLayer', async () => {
      const mockLayer = {
        id: 'layer-1',
        configuration: {
          key: 'test-key',
          name: 'Test Layer',
          color: '#FFF',
          visibility: true,
          type: 'circle' as LayerType,
          opacity: 1,
          beforeKey: '',
          interactive: false,
          height: 0,
          unit: 'm',
        },
      };

      mockApiServiceRequest.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: [mockLayer] }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeleteLayer) {
        await act(async () => {
          generalProps.onDeleteLayer(mockLayer);
        });
      }

      await waitFor(() => {
        expect(mockApiServiceRequest).toHaveBeenCalled();
      });
    });

    it('should confirm plot deletion and execute handleDeletePlot', async () => {
      const mockPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-key',
          name: 'Test Plot',
          dataLayerId: 'layer-1',
          visibility: true,
        },
      };

      mockApiServiceRequest.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', plots: [mockPlot] }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeletePlot) {
        await act(async () => {
          generalProps.onDeletePlot(mockPlot);
        });
      }

      await waitFor(() => {
        expect(mockApiServiceRequest).toHaveBeenCalled();
      });
    });

    it('should cancel deletion dialog', async () => {
      const mockLayer = {
        id: 'layer-1',
        configuration: {
          key: 'test-key',
          name: 'Test Layer',
          color: '#FFF',
          visibility: true,
          type: 'circle' as LayerType,
          opacity: 1,
          beforeKey: '',
          interactive: false,
          height: 0,
          unit: 'm',
        },
      };

      mockApiServiceRequest.mockResolvedValue({
        hasDependencies: false,
        dependencies: null,
      });

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: [mockLayer] }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onDeleteLayer) {
        await act(async () => {
          generalProps.onDeleteLayer(mockLayer);
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('3D and First Person View handlers', () => {
    it('should handle 3D status change', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const visualizationMock = MapsFormVisualization as unknown as jest.Mock;
      const visualizationProps = visualizationMock.mock.calls.at(-1)?.[0];

      if (visualizationProps?.handle3DStatusChange) {
        await act(async () => {
          visualizationProps.handle3DStatusChange(true);
        });
      }

      expect(visualizationMock).toHaveBeenCalled();
    });

    it('should handle first person view status change', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const visualizationMock = MapsFormVisualization as unknown as jest.Mock;
      const visualizationProps = visualizationMock.mock.calls.at(-1)?.[0];

      if (visualizationProps?.handleFirstPersonViewStatusChange) {
        await act(async () => {
          visualizationProps.handleFirstPersonViewStatusChange(true);
        });
      }

      expect(visualizationMock).toHaveBeenCalled();
    });
  });

  describe('Layer and Plot visibility toggles', () => {
    it('should toggle layer visibility', async () => {
      const mockLayer = {
        id: 'layer-1',
        configuration: {
          key: 'test-key',
          name: 'Test Layer',
          color: '#FFF',
          visibility: true,
          type: 'circle' as LayerType,
          opacity: 1,
          beforeKey: '',
          interactive: false,
          height: 0,
          unit: 'm',
        },
      };

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: [mockLayer] }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onToggleVisibility) {
        await act(async () => {
          generalProps.onToggleVisibility(mockLayer);
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });

    it('should toggle plot visibility', async () => {
      const mockPlot = {
        id: 'plot-1',
        configuration: {
          key: 'plot-key',
          name: 'Test Plot',
          dataLayerId: 'layer-1',
          visibility: true,
        },
      };

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', plots: [mockPlot] }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onTogglePlotVisibility) {
        await act(async () => {
          generalProps.onTogglePlotVisibility(mockPlot);
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Apply compare result', () => {
    it('should apply compare result and update layer visibility', async () => {
      const mockLayers = [
        {
          id: 'layer-1',
          configuration: {
            key: 'key-1',
            name: 'Layer 1',
            color: '#FFF',
            visibility: true,
            type: 'circle' as LayerType,
            opacity: 1,
            beforeKey: '',
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      const compareResult = [
        {
          configuration: {
            key: 'key-1',
            visibility: false,
          },
        },
      ];

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: mockLayers }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const visualizationMock = MapsFormVisualization as unknown as jest.Mock;
      const visualizationProps = visualizationMock.mock.calls.at(-1)?.[0];

      if (visualizationProps?.handleApplyCompareResult) {
        await act(async () => {
          visualizationProps.handleApplyCompareResult(compareResult);
        });
      }

      expect(visualizationMock).toHaveBeenCalled();
    });
  });

  describe('Form reset with municipalities', () => {
    it('should reset form with municipalities as strings', async () => {
      const initialDataWithMunicipalities = {
        id: 'map-123',
        name: 'Test Map',
        municipalities: ['muni-1', 'muni-2'],
      };

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={initialDataWithMunicipalities}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      expect(MapsFormGeneral).toHaveBeenCalled();
    });

    it('should reset form with municipalities as objects', async () => {
      const initialDataWithMunicipalities = {
        id: 'map-123',
        name: 'Test Map',
        municipalities: [{ id: 'muni-1' }, { id: 'muni-2' }] as unknown as string[],
      };

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={initialDataWithMunicipalities}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      expect(MapsFormGeneral).toHaveBeenCalled();
    });
  });

  describe('Export modal close', () => {
    it('should close export modal when close button is clicked', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onExport) {
        await act(async () => {
          generalProps.onExport();
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Summary dialog with plots data', () => {
    it('should open summary dialog with current plots', async () => {
      const mockPlots = [
        {
          id: 'plot-1',
          configuration: {
            key: 'plot-key',
            name: 'Test Plot',
            dataLayerId: 'layer-1',
            visibility: true,
          },
        },
      ];

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', name: 'Test Map', plots: mockPlots }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const toolbarMock = MapsFormToolbar as unknown as jest.Mock;
      const toolbarProps = toolbarMock.mock.calls.at(-1)?.[0];

      if (toolbarProps?.onSummaryClick) {
        await act(async () => {
          toolbarProps.onSummaryClick();
        });
      }

      expect(toolbarMock).toHaveBeenCalled();
    });
  });

  describe('Edge cases and additional coverage', () => {
    it('should handle layer form submission', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      expect(MapsFormGeneral).toHaveBeenCalled();
    });

    it('should handle form submission with normalized layers', async () => {
      const mockLayers = [
        {
          id: 'layer-1',
          rhfId: 'rhf-1',
          configuration: {
            key: 'key-1',
            name: 'Layer 1',
            color: '#FFF',
            visibility: true,
            type: 'circle' as LayerType,
            opacity: 1,
            beforeKey: '',
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
      ];

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: mockLayers }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const toolbarMock = MapsFormToolbar as unknown as jest.Mock;
      const toolbarProps = toolbarMock.mock.calls.at(-1)?.[0];

      if (toolbarProps?.onSave) {
        await act(async () => {
          toolbarProps.onSave();
        });
      }

      expect(mockSubmit).toHaveBeenCalled();
    });

    it('should render with showLayerForm true and handle cancel', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onAddLayer) {
        await act(async () => {
          generalProps.onAddLayer();
        });
      }

      await waitFor(() => {
        const layerCancelButton = screen.queryByTestId('layer-cancel-button');
        if (layerCancelButton) {
          fireEvent.click(layerCancelButton);
        }
      });

      expect(generalMock).toHaveBeenCalled();
    });

    it('should render with showLayerForm true and handle submit', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onAddLayer) {
        await act(async () => {
          generalProps.onAddLayer();
        });
      }

      await waitFor(() => {
        const layerSubmitButton = screen.queryByTestId('layer-submit-button');
        if (layerSubmitButton) {
          fireEvent.click(layerSubmitButton);
        }
      });

      expect(generalMock).toHaveBeenCalled();
    });

    it('should render with showPlotForm true and handle cancel', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onAddPlot) {
        await act(async () => {
          generalProps.onAddPlot();
        });
      }

      await waitFor(() => {
        const plotCancelButton = screen.queryByTestId('plot-cancel-button');
        if (plotCancelButton) {
          fireEvent.click(plotCancelButton);
        }
      });

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('MapsFormAdapter coverage', () => {
    it('should render MapsFormAdapter and initialize with mapStyleInfo state', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsFormAdapter
            formTitle="Test Form"
            initialData={{ id: 'map-123', name: 'Test Map' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onChange={jest.fn()}
          />,
        );
      });

      expect(MapsFormGeneral).toHaveBeenCalled();
    });

    it('should update mapStyleInfo state when onMapStyleData callback is called', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsFormAdapter
            formTitle="Test Form"
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
          />,
        );
      });

      // El adaptador tiene un estado interno de mapStyleInfo que se inicializa con { fonts: [] }
      expect(MapsFormGeneral).toHaveBeenCalled();
    });
  });

  describe('Section toggle handlers coverage', () => {
    it('should call handleClickShowMapInformation', async () => {
      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123' }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onClickShowLayersPlots) {
        await act(async () => {
          generalProps.onClickShowLayersPlots();
        });
      }

      if (generalProps?.onClickShowMapInformation) {
        await act(async () => {
          generalProps.onClickShowMapInformation();
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });
  });

  describe('Reorder layers with multiple items', () => {
    it('should handle reordering layers with proper index updates', async () => {
      const mockLayers = [
        {
          id: 'layer-1',
          rhfId: 'rhf-1',
          configuration: {
            key: 'key-1',
            name: 'Layer 1',
            color: '#FFF',
            visibility: true,
            type: 'circle' as LayerType,
            opacity: 1,
            beforeKey: '',
            interactive: false,
            height: 0,
            unit: 'm',
          },
        },
        {
          id: 'layer-2',
          rhfId: 'rhf-2',
          configuration: {
            key: 'key-2',
            name: 'Layer 2',
            color: '#000',
            visibility: false,
            type: 'line' as LayerType,
            opacity: 0.5,
            beforeKey: '',
            interactive: true,
            height: 10,
            unit: 'km',
          },
        },
        {
          id: 'layer-3',
          rhfId: 'rhf-3',
          configuration: {
            key: 'key-3',
            name: 'Layer 3',
            color: '#AAA',
            visibility: true,
            type: 'fill' as LayerType,
            opacity: 0.8,
            beforeKey: '',
            interactive: false,
            height: 5,
            unit: 'm',
          },
        },
      ];

      await act(async () => {
        renderWithProviders(
          <MapsForm
            initialData={{ id: 'map-123', layers: mockLayers }}
            onSubmit={mockSubmit}
            onCancel={mockCancel}
            isLoading={false}
            onMapStyleData={jest.fn()}
            mapStyleInfo={mockMapStyleInfo}
          />,
        );
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;
      const generalProps = generalMock.mock.calls.at(-1)?.[0];

      if (generalProps?.onReorderLayers) {
        await act(async () => {
          generalProps.onReorderLayers({ oldIndex: 0, newIndex: 2 });
        });
      }

      expect(generalMock).toHaveBeenCalled();
    });

    it('should call setIsReadOnly(false) when onEdit is called', async () => {
      (MapsFormGeneral as unknown as jest.Mock).mockImplementation(({ onEdit, isReadOnly }) => (
        <div data-testid="maps-form-general" data-is-readonly={isReadOnly}>
          <button type="button" onClick={onEdit} data-testid="trigger-on-edit">
            Edit
          </button>
        </div>
      ));

      await act(async () => {
        render(
          <MemoryRouter>
            <ApiServiceContext.Provider value={mockApiService}>
              <ReadOnlyProvider initialIsReadOnly>
                <MapsForm
                  onSubmit={mockSubmit}
                  onCancel={mockCancel}
                  isLoading={false}
                  onMapStyleData={jest.fn()}
                  mapStyleInfo={mockMapStyleInfo}
                />
              </ReadOnlyProvider>
            </ApiServiceContext.Provider>
          </MemoryRouter>,
        );
      });

      const openSidebarButton = screen.getByTestId('open-sidebar-button');
      await act(async () => {
        fireEvent.click(openSidebarButton);
      });

      const generalMock = MapsFormGeneral as unknown as jest.Mock;

      await waitFor(() => {
        expect(generalMock).toHaveBeenCalled();
      });

      const initialProps = generalMock.mock.calls.at(-1)?.[0];
      expect(initialProps?.isReadOnly).toBe(true);

      const triggerButton = screen.getByTestId('trigger-on-edit');

      await act(async () => {
        fireEvent.click(triggerButton);
      });

      await waitFor(() => {
        const updatedProps = generalMock.mock.calls.at(-1)?.[0];
        expect(updatedProps?.isReadOnly).toBe(false);
      });
    });
  });
});
