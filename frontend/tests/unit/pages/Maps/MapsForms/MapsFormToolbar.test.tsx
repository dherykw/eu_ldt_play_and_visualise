import { fireEvent, render, screen } from '@testing-library/react';
import MapsFormToolbar from '../../../../../src/pages/Maps/MapsForms/MapsFormToolbar';
import { MAP_MODES } from '../../../../../src/config/config.const';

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
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.buttons.mapSettings' }));
    expect(defaultProps.onOpenSidebar).toHaveBeenCalledTimes(1);
  });

  it('should pass onCancel prop correctly to FormButtons', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        onShowCancel={defaultProps.onShowCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
        isReadOnly={defaultProps.isReadOnly}
        handleSetMapMode={defaultProps.handleSetMapMode}
        currentMapMode={defaultProps.currentMapMode}
        hasLayers
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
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
      />,
    );
    expect(
      screen.getByRole('button', { name: 'domains.maps.buttons.mapSettings' }),
    ).toHaveTextContent('domains.maps.buttons.mapSettings');
  });

  it('should hide Cancel and Save buttons on compare mode', () => {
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
      />,
    );
    expect(screen.queryAllByRole('button', { name: 'common.save' })).toHaveLength(0);
    expect(screen.queryAllByRole('button', { name: 'common.cancel' })).toHaveLength(0);
  });
});
