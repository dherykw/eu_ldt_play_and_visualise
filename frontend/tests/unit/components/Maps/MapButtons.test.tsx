import * as mediaQuery from '@mui/material/useMediaQuery';
import { fireEvent, render, screen } from '@testing-library/react';
import MapButtons from '../../../../src/components/Maps/MapButtons';
import { MAP_MODES } from '../../../../src/config/config.const';

jest.mock('@mui/material/useMediaQuery');

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('MapButtons', () => {
  const mockHandleSetMode = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
  });

  it('2Dview and compare buttons should be enabled, others disabled', () => {
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(twoDViewButton).toBeEnabled();

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeEnabled();

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const reportButton = screen.getByText('domains.maps.buttons.report').closest('button');
    expect(reportButton).toBeDisabled();
  });

  it('currentMode menu item should be disabled on small screens', () => {
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (dropdownButton) {
      fireEvent.click(dropdownButton);
    }

    const twoDViewMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.2Dview' });
    expect(twoDViewMenuItem).toHaveAttribute('aria-disabled', 'true');

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeEnabled();

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const reportButton = screen.getByText('domains.maps.buttons.report').closest('button');
    expect(reportButton).toBeDisabled();
  });

  it('should display buttons with correct opacity based on currentMapMode', () => {
    const { rerender } = render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(twoDViewButton).toHaveStyle('opacity: 0.8');

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toHaveStyle('opacity: 0.3');

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toHaveStyle('opacity: 0.8');

    rerender(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.COMPARE}
        hasLayers
        enable3D
      />,
    );

    const activeCompareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(activeCompareButton).toHaveStyle('opacity: 1');

    const inactiveTwoDViewButton = screen
      .getByText('domains.maps.buttons.2Dview')
      .closest('button');
    expect(inactiveTwoDViewButton).toHaveStyle('opacity: 0.8');

    const inactiveSummaryButton = screen
      .getByText('domains.maps.buttons.summary')
      .closest('button');
    expect(inactiveSummaryButton).toHaveStyle('opacity: 0.3');
  });

  it('should not call handleSetMapMode when a disabled button is clicked', () => {
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
      />,
    );
    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();
    if (summaryButton) {
      fireEvent.click(summaryButton);
    }
    expect(mockHandleSetMode).not.toHaveBeenCalled();
  });

  it('should call handleSetMapMode with COMPARE when compare button is clicked', () => {
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
      />,
    );
    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    if (compareButton) {
      fireEvent.click(compareButton);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.COMPARE);
  });

  it('should open menu when view dropdown button is clicked on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(dropdownButton).toBeInTheDocument();

    if (dropdownButton) {
      fireEvent.click(dropdownButton);
    }

    expect(screen.getByText('domains.maps.buttons.3Dview')).toBeInTheDocument();
    expect(screen.getByText('domains.maps.buttons.1stPersonView')).toBeInTheDocument();
  });

  it('should have disabled items in dropdown menu for non-enabled modes on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D={false}
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (dropdownButton) {
      fireEvent.click(dropdownButton);
    }

    const threeDMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.3Dview' });
    const firstPersonMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.1stPersonView',
    });

    expect(threeDMenuItem).toHaveAttribute('aria-disabled', 'true');
    expect(firstPersonMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should render individual view buttons on lg screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    const threeDViewButton = screen.getByText('domains.maps.buttons.3Dview').closest('button');
    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');

    expect(twoDViewButton).toBeInTheDocument();
    expect(threeDViewButton).toBeInTheDocument();
    expect(firstPersonViewButton).toBeInTheDocument();

    expect(screen.queryByTestId('maps-view-mode-menu')).not.toBeInTheDocument();
  });

  it('should have correct enabled/disabled states for view buttons on lg screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    const threeDViewButton = screen.getByText('domains.maps.buttons.3Dview').closest('button');
    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');

    expect(twoDViewButton).toBeDisabled();
    expect(threeDViewButton).toBeDisabled();
    expect(firstPersonViewButton).toBeDisabled();
  });

  it('should call handleSetMapMode when enabled view button is clicked on lg screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (twoDViewButton) {
      fireEvent.click(twoDViewButton);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.TWO_D_VIEW);
  });

  it('should have correct opacity for view buttons on lg screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    const threeDViewButton = screen.getByText('domains.maps.buttons.3Dview').closest('button');
    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');

    expect(twoDViewButton).toHaveStyle('opacity: 1');
    expect(threeDViewButton).toHaveStyle('opacity: 0.3');
    expect(firstPersonViewButton).toHaveStyle('opacity: 0.3');
  });

  it('should disable compare button when hasLayers is false', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers={false}
        enable3D
      />,
    );

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeDisabled();
    expect(compareButton).toHaveStyle('opacity: 0.3');

    if (compareButton) {
      fireEvent.click(compareButton);
    }
    expect(mockHandleSetMode).not.toHaveBeenCalled();
  });

  it('should call handleSetMapMode when menu item is clicked on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (dropdownButton) {
      fireEvent.click(dropdownButton);
    }

    const twoDViewMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.2Dview' });
    if (twoDViewMenuItem) {
      fireEvent.click(twoDViewMenuItem);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.TWO_D_VIEW);
  });
});
