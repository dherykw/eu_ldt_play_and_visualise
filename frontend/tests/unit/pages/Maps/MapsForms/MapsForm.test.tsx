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
import MapsForm from '../../../../../src/pages/Maps/MapsForms/MapsForm';
import MapsFormGeneral from '../../../../../src/pages/Maps/MapsForms/MapsFormGeneral';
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
  const MockMapsFormLayer = jest.fn(() => <div data-testid="maps-form-layer" />);
  return {
    __esModule: true,
    default: MockMapsFormLayer,
  };
});
jest.mock('../../../../../src/pages/Maps/MapsForms/MapsFormPlot', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="maps-form-plot" />),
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
      mode: 'onBlur',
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
    expect(result).toBe('common.apiError');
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
      formState: { isSubmitting: false, dirtyFields: { name: true } },
      getValues: mockGetValuesWithData,
    });
    (useValidateUnique as jest.Mock).mockReturnValue({
      validator: mockValidator,
      isValidating: false,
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
    (MapsFormToolbar as unknown as jest.Mock).mockImplementation((props) => {
      onTrackingChangeFn = props.onTrackingChange;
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
        combineBoundary: mockBoundary,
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
});
