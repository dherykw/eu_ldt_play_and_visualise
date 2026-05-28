// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MapError } from '../../../../../src/components/Maps/maps.interfaces';
import { MAP_MODES } from '../../../../../src/config/config.const';
import MapsFormLayout from '../../../../../src/pages/Maps/MapsForms/MapsFormLayout/MapsFormLayout';
import { CustomError } from '../../../../../src/services/api';

// Mock DetailsPanel to avoid plotly.js canvas issues
jest.mock('../../../../../src/components/DetailsPanel/DetailsPanel', () => {
  function DetailsPanelMock({ onClose }: { readonly onClose: () => void }) {
    return (
      <div data-testid="details-panel">
        Details Panel Mock{' '}
        <button type="button" onClick={onClose} data-testid="close-details-panel">
          Close Panel
        </button>
      </div>
    );
  }
  return DetailsPanelMock;
});

const MockMapsFormVisualization = jest.fn(
  ({ onMapControllerErrors }: { onMapControllerErrors: (errors: MapError[]) => void }) => {
    const errorsToPass = [
      { id: 'test', type: 'map' as const, error: new CustomError('test error', 'TEST_ERROR') },
    ];
    return (
      <div data-testid="visualization-content">
        Visualization Content{' '}
        <button type="button" onClick={() => onMapControllerErrors(errorsToPass)}>
          Simulate Error
        </button>
      </div>
    );
  },
);

describe('MapsFormLayout', () => {
  const defaultProps = {
    isSidebarOpen: false,
    onCloseSidebar: jest.fn(),
    sidebarContent: <div data-testid="sidebar-content">Sidebar Content</div>,
    toolbarContent: <div data-testid="toolbar-content">Toolbar Content</div>,
    VisualizationComponent: MockMapsFormVisualization,
    visualizationProps: {
      id: undefined,
      mapStyle: 'some-style',
      mapRef: { current: null },
      shouldCapture: false,
      onMapCaptured: jest.fn(),
      layers: [],
      onMapControllerErrors: jest.fn(),
      onMapStyleData: jest.fn(),
      currentMapMode: MAP_MODES.TWO_D_VIEW,
      combineBoundary: {
        minLongitude: 0,
        minLatitude: 0,
        maxLongitude: 0,
        maxLatitude: 0,
      },
      on3DStatusChange: jest.fn(),
      onFirstPersonViewStatusChange: jest.fn(),
    },
    onVisualizationErrors: jest.fn(),
    properties: {},
    onCloseDetailsPanel: jest.fn(),
    currentMapMode: MAP_MODES.TWO_D_VIEW,
    plots: [],
    onTrackingChange: jest.fn(),
    isEmbedded: false,
    isEditable: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render toolbar and visualization content regardless of sidebar state', () => {
    const { container } = render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );
    expect(screen.getByTestId('toolbar-content')).toBeInTheDocument();
    expect(screen.getByTestId('visualization-content')).toBeInTheDocument();

    const mainBox = container.firstChild as HTMLElement;
    expect(mainBox).toHaveStyle({ height: 'calc(100vh - 161px)' });
  });

  it('should render sidebar content and close button when isSidebarOpen is true', () => {
    render(
      <MapsFormLayout
        isSidebarOpen
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );
    expect(screen.getByTestId('sidebar-content')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'domains.maps.close' })).toBeInTheDocument();
  });

  it('should not render sidebar content or close button when isSidebarOpen is false', () => {
    render(
      <MapsFormLayout
        isSidebarOpen={false}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );
    expect(screen.queryByTestId('sidebar-content')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'domains.maps.close' })).not.toBeInTheDocument();
  });

  it('should not render sidebar content when isSidebarOpen is true but currentMapMode is COMPARE', () => {
    render(
      <MapsFormLayout
        isSidebarOpen
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={MAP_MODES.COMPARE}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );
    expect(screen.queryByTestId('sidebar-content')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'domains.maps.close' })).not.toBeInTheDocument();
  });

  it('should call onCloseSidebar when the close button is clicked', () => {
    render(
      <MapsFormLayout
        isSidebarOpen
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.close' }));
    expect(defaultProps.onCloseSidebar).toHaveBeenCalledTimes(1);
  });

  it('should display the translated text for the "Close" button', () => {
    render(
      <MapsFormLayout
        isSidebarOpen
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );
    expect(screen.getByRole('button', { name: 'domains.maps.close' })).toHaveTextContent(
      'domains.maps.close',
    );
  });

  it('should pass onMapControllerErrors to MapsFormVisualization and call onVisualizationErrors', () => {
    render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );

    fireEvent.click(screen.getByText('Simulate Error'));
    expect(defaultProps.onVisualizationErrors).toHaveBeenCalledWith([
      { id: 'test', type: 'map', error: new CustomError('test error', 'TEST_ERROR') },
    ]);
  });

  it('should show plot button and open DetailsPanel when plots are provided and button is clicked', () => {
    const plotsData = [
      {
        id: '1',
        configuration: {
          key: 'test-plot',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'test-layer-id',
        },
      },
    ];
    render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={plotsData}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );

    const plotButton = screen.getByLabelText('show plots');
    expect(plotButton).toBeInTheDocument();

    fireEvent.click(plotButton);
    expect(screen.getByTestId('details-panel')).toBeInTheDocument();
  });

  it('should call onCloseDetailsPanel when DetailsPanel is closed', () => {
    const mockOnCloseDetailsPanel = jest.fn();
    const testProperties = { testProp: 'testValue' };

    render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={testProperties}
        onCloseDetailsPanel={mockOnCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );

    expect(screen.getByTestId('details-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('close-details-panel'));

    expect(mockOnCloseDetailsPanel).toHaveBeenCalledTimes(1);
  });

  it('should render plot button with COMPARE mode styles when currentMapMode is COMPARE', () => {
    const plotsData = [
      {
        id: '1',
        configuration: {
          key: 'test-plot',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'test-layer-id',
        },
      },
    ];

    render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={MAP_MODES.COMPARE}
        plots={plotsData}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );

    const plotButton = screen.getByLabelText('show plots');
    expect(plotButton).toBeInTheDocument();
  });

  it('should open DetailsPanel when plot button clicked and properties is undefined', () => {
    const plotsData = [
      {
        id: '1',
        configuration: {
          key: 'test-plot',
          name: 'Test Plot',
          visibility: true,
          dataLayerId: 'test-layer-id',
        },
      },
    ];

    render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={undefined}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={plotsData}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded={defaultProps.isEmbedded}
        isEditable={defaultProps.isEditable}
      />,
    );

    expect(screen.queryByTestId('details-panel')).not.toBeInTheDocument();

    const plotButton = screen.getByLabelText('show plots');
    fireEvent.click(plotButton);

    expect(screen.getByTestId('details-panel')).toBeInTheDocument();
  });

  it('should render with full viewport height when isEmbedded is true', () => {
    const { container } = render(
      <MapsFormLayout
        isSidebarOpen={defaultProps.isSidebarOpen}
        onCloseSidebar={defaultProps.onCloseSidebar}
        sidebarContent={defaultProps.sidebarContent}
        toolbarContent={defaultProps.toolbarContent}
        VisualizationComponent={defaultProps.VisualizationComponent}
        visualizationProps={defaultProps.visualizationProps}
        onVisualizationErrors={defaultProps.onVisualizationErrors}
        properties={defaultProps.properties}
        onCloseDetailsPanel={defaultProps.onCloseDetailsPanel}
        currentMapMode={defaultProps.currentMapMode}
        plots={defaultProps.plots}
        onTrackingChange={defaultProps.onTrackingChange}
        isEmbedded
        isEditable={defaultProps.isEditable}
      />,
    );

    const mainBox = container.firstChild as HTMLElement;
    expect(mainBox).toHaveStyle({ height: '100vh' });
  });
});
