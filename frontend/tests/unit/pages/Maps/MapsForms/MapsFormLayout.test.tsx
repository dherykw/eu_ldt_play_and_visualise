// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { MapError } from '../../../../../src/components/Maps/maps.interfaces';
import { MAP_MODES } from '../../../../../src/config/config.const';
import MapsFormLayout from '../../../../../src/pages/Maps/MapsForms/MapsFormLayout/MapsFormLayout';
import { CustomError } from '../../../../../src/services/api';

// Mock DetailsPanel to avoid plotly.js canvas issues
jest.mock('../../../../../src/components/DetailsPanel/DetailsPanel', () => {
  function DetailsPanelMock() {
    return <div data-testid="details-panel">Details Panel Mock</div>;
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
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render toolbar and visualization content regardless of sidebar state', () => {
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
      />,
    );
    expect(screen.getByTestId('toolbar-content')).toBeInTheDocument();
    expect(screen.getByTestId('visualization-content')).toBeInTheDocument();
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
      />,
    );

    fireEvent.click(screen.getByText('Simulate Error'));
    expect(defaultProps.onVisualizationErrors).toHaveBeenCalledWith([
      { id: 'test', type: 'map', error: new CustomError('test error', 'TEST_ERROR') },
    ]);
  });
});
