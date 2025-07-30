import { render, screen, fireEvent } from '@testing-library/react';
import MapsFormLayout from '../../../../../src/pages/Maps/MapsForms/MapsFormLayout';

describe('MapsFormLayout', () => {
  const defaultProps = {
    isSidebarOpen: false,
    onCloseSidebar: jest.fn(),
    sidebarContent: <div data-testid="sidebar-content">Sidebar Content</div>,
    toolbarContent: <div data-testid="toolbar-content">Toolbar Content</div>,
    visualizationContent: <div data-testid="visualization-content">Visualization Content</div>,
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
        visualizationContent={defaultProps.visualizationContent}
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
        visualizationContent={defaultProps.visualizationContent}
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
        visualizationContent={defaultProps.visualizationContent}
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
        visualizationContent={defaultProps.visualizationContent}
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
        visualizationContent={defaultProps.visualizationContent}
      />,
    );
    expect(screen.getByRole('button', { name: 'domains.maps.close' })).toHaveTextContent(
      'domains.maps.close',
    );
  });
});
