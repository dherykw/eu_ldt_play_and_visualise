import { render, screen, fireEvent } from '@testing-library/react';
import MapsFormToolbar from '../../../../../src/pages/Maps/MapsForms/MapsFormToolbar';

describe('MapsFormToolbar', () => {
  const defaultProps = {
    isSidebarOpen: false,
    onOpenSidebar: jest.fn(),
    onCancel: jest.fn(),
    actualIsSubmitting: false,
    isSubmitDisabled: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the "Open Sidebar" button when isSidebarOpen is false', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
      />,
    );
    expect(screen.getByRole('button', { name: 'domains.maps.open' })).toBeInTheDocument();
  });

  it('should not render the "Open Sidebar" button when isSidebarOpen is true', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
      />,
    );
    expect(screen.queryByRole('button', { name: 'domains.maps.open' })).not.toBeInTheDocument();
  });

  it('should call onOpenSidebar when the "Open Sidebar" button is clicked', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'domains.maps.open' }));
    expect(defaultProps.onOpenSidebar).toHaveBeenCalledTimes(1);
  });

  it('should pass onCancel prop correctly to FormButtons', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('should pass actualIsSubmitting as isLoading to FormButtons', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={false}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
      />,
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    render(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting
        isSubmitDisabled={defaultProps.isSubmitDisabled}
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
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={false}
      />,
    );
    expect(screen.getByRole('button', { name: 'common.save' })).not.toBeDisabled();

    rerender(
      <MapsFormToolbar
        isSidebarOpen={defaultProps.isSidebarOpen}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled
      />,
    );
    expect(screen.getByRole('button', { name: 'common.save' })).toBeDisabled();
  });

  it('should display the translated text for the "Open Sidebar" button', () => {
    render(
      <MapsFormToolbar
        isSidebarOpen={false}
        onOpenSidebar={defaultProps.onOpenSidebar}
        onCancel={defaultProps.onCancel}
        actualIsSubmitting={defaultProps.actualIsSubmitting}
        isSubmitDisabled={defaultProps.isSubmitDisabled}
      />,
    );
    expect(screen.getByRole('button', { name: 'domains.maps.open' })).toHaveTextContent(
      'domains.maps.open',
    );
  });
});
