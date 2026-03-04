// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MAP_MODES } from '../../../../../src/config/config.const';
import MapsFormToolbar from '../../../../../src/pages/Maps/MapsForms/MapsFormToolbar';

describe('MapsFormToolbar', () => {
  const defaultProps = {
    isSidebarOpen: false,
    onOpenSidebar: jest.fn(),
    onCancel: jest.fn(),
    onShowCancel: jest.fn(),
    actualIsSubmitting: false,
    isSubmitDisabled: false,
    isReadOnly: false,
    handleSetMapMode: jest.fn(),
    currentMapMode: MAP_MODES.TWO_D_VIEW,
    onSave: jest.fn(),
    handleValidateFields: jest.fn(),
    enable3D: false,
    mapId: undefined,
    onTrackingChange: jest.fn(),
    enableFirstPersonView: false,
    isTablet: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the mapSettings button when isSidebarOpen is false', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        onShowCancel={defaultProps.onShowCancel}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'domains.maps.buttons.mapSettings' }),
    ).toBeInTheDocument();
  });

  it('should not render the mapSettings button when Map Mode is compare', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        onShowCancel={defaultProps.onShowCancel}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={MAP_MODES.COMPARE}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(
      screen.queryAllByRole('button', { name: 'domains.maps.buttons.mapSettings' }),
    ).toHaveLength(0);
  });

  it('should not render the mapSettings button when isSidebarOpen is true', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        onShowCancel={defaultProps.onShowCancel}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'domains.maps.buttons.mapSettings' }),
    ).not.toBeInTheDocument();
  });

  it('should call onOpenSidebar when the mapSettings button is clicked', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.buttons.mapSettings' }));
    expect(defaultProps.onOpenSidebar).toHaveBeenCalledTimes(1);
  });

  it('should pass onCancel prop correctly to FormButtons', async () => {
    const { baseElement } = render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={false}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));

    expect(defaultProps.onCancel).not.toHaveBeenCalled();

    const discardButtonInDialog = await within(baseElement).findByRole('button', {
      name: 'common.discard',
    });

    fireEvent.click(discardButtonInDialog);

    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('should pass onShowCancel prop correctly to FormButtons', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(defaultProps.onShowCancel).toHaveBeenCalledTimes(1);
  });

  it('should pass actualIsSubmitting as isLoading to FormButtons', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={false}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(screen.getByRole('button', { name: 'common.saving' })).toBeInTheDocument();
  });

  it('should pass isSubmitDisabled prop correctly to FormButtons', () => {
    const { rerender } = render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={false}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(screen.getByRole('button', { name: 'common.save' })).not.toBeDisabled();

    rerender(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(screen.getByRole('button', { name: 'common.save' })).toBeDisabled();
  });

  it('should display the translated text for the mapSettings button', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'domains.maps.buttons.mapSettings' }),
    ).toHaveTextContent('domains.maps.buttons.mapSettings');
  });

  it('should show Cancel and Save buttons on compare mode', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={MAP_MODES.COMPARE}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={defaultProps.isTablet}
      />,
    );
    expect(screen.queryAllByRole('button', { name: 'common.save' })).toHaveLength(1);
    expect(screen.queryAllByRole('button', { name: 'common.cancel' })).toHaveLength(1);
  });

  it('should accept and render with isTablet prop set to true', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet
      />,
    );
    // Verify that the component renders without errors with isTablet=true
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
  });

  it('should accept and render with isTablet prop set to false', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        onSave={defaultProps.onSave}
        handleValidateFields={defaultProps.handleValidateFields}
        enable3D={false}
        mapId={defaultProps.mapId}
        onTrackingChange={defaultProps.onTrackingChange}
        enableFirstPersonView={defaultProps.enableFirstPersonView}
        isTablet={false}
      />,
    );
    // Verify that the component renders without errors with isTablet=false
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeInTheDocument();
  });
});
