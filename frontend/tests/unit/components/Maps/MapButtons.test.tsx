// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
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
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D={false}
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeEnabled();

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const reportButton = screen.getByText('domains.maps.buttons.reports').closest('button');
    expect(reportButton).toBeDisabled();

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(viewDropdown).toBeInTheDocument();
  });

  it('currentMode menu item should be disabled on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(viewDropdown).toBeInTheDocument();

    if (viewDropdown) {
      fireEvent.click(viewDropdown);
    }

    const twoDViewMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.2Dview' });
    expect(twoDViewMenuItem).toHaveAttribute('aria-disabled', 'true');

    const threeDViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.3Dview',
    });
    expect(threeDViewMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should not call handleSetMapMode when a disabled button is clicked', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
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
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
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
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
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
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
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

  it('should render view buttons as dropdown', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(viewDropdown).toBeInTheDocument();

    if (viewDropdown) {
      fireEvent.click(viewDropdown);
    }

    const twoDViewMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.2Dview' });
    const threeDViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.3Dview',
    });
    const firstPersonViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.1stPersonView',
    });

    expect(twoDViewMenuItem).toBeInTheDocument();
    expect(threeDViewMenuItem).toBeInTheDocument();
    expect(firstPersonViewMenuItem).toBeInTheDocument();
  });

  it('should have correct enabled/disabled states for view menu items', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (viewDropdown) {
      fireEvent.click(viewDropdown);
    }

    const twoDViewMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.2Dview' });
    const threeDViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.3Dview',
    });
    const firstPersonViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.1stPersonView',
    });

    expect(twoDViewMenuItem).toHaveAttribute('aria-disabled', 'true');
    expect(threeDViewMenuItem).toHaveAttribute('aria-disabled', 'true');
    expect(firstPersonViewMenuItem).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('should call handleSetMapMode when view menu item is clicked', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (viewDropdown) {
      fireEvent.click(viewDropdown);
    }

    const twoDViewMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.2Dview' });
    if (twoDViewMenuItem) {
      fireEvent.click(twoDViewMenuItem);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.TWO_D_VIEW);
  });

  it('should disable compare button when hasLayers is false', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers={false}
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeDisabled();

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
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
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

  it('should call onSummaryClick when summary button is clicked', () => {
    const mockOnSummaryClick = jest.fn();
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        onSummaryClick={mockOnSummaryClick}
        isTablet={false}
      />,
    );

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeEnabled();

    if (summaryButton) {
      fireEvent.click(summaryButton);
    }
    expect(mockOnSummaryClick).toHaveBeenCalledTimes(1);
    expect(mockHandleSetMode).not.toHaveBeenCalled();
  });

  it('should disable summary button when onSummaryClick is not provided', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();
  });

  it('should disable summary button when hasLayers is false even with onSummaryClick', () => {
    const mockOnSummaryClick = jest.fn();
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers={false}
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        onSummaryClick={mockOnSummaryClick}
        isTablet={false}
      />,
    );

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    if (summaryButton) {
      fireEvent.click(summaryButton);
    }
    expect(mockOnSummaryClick).not.toHaveBeenCalled();
    expect(mockHandleSetMode).not.toHaveBeenCalled();
  });

  it('should call onSummaryClick when summary menu item is clicked in dropdown on small screens', () => {
    const mockOnSummaryClick = jest.fn();
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        onSummaryClick={mockOnSummaryClick}
        isTablet={false}
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    if (dropdownButton) {
      fireEvent.click(dropdownButton);
    }

    const summaryMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.summary' });
    if (summaryMenuItem) {
      fireEvent.click(summaryMenuItem);
    }
    expect(mockOnSummaryClick).toHaveBeenCalledTimes(1);
    expect(mockHandleSetMode).not.toHaveBeenCalled();
  });

  it('should enable first person view menu item when enableFirstPersonView is true', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={true}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (viewDropdown) {
      fireEvent.click(viewDropdown);
    }

    const firstPersonViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.1stPersonView',
    });
    expect(firstPersonViewMenuItem).not.toHaveAttribute('aria-disabled', 'true');

    if (firstPersonViewMenuItem) {
      fireEvent.click(firstPersonViewMenuItem);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.FIRST_PERSON_VIEW);
  });

  it('should disable first person view menu item when it is the current mode even with enableFirstPersonView true', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.FIRST_PERSON_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={true}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.1stPersonView').closest('button');
    if (viewDropdown) {
      fireEvent.click(viewDropdown);
    }

    const firstPersonViewMenuItem = screen.getByRole('menuitem', {
      name: 'domains.maps.buttons.1stPersonView',
    });
    expect(firstPersonViewMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should call handleSetMapMode when clicking Reports button in large screen', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        mapId="test-map-id"
        isTablet={false}
      />,
    );

    const reportButton = screen.getByText('domains.maps.buttons.reports').closest('button');
    if (reportButton) {
      fireEvent.click(reportButton);
    }

    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.REPORT);
  });

  it('should use default value for enableFirstPersonView when not provided', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(viewDropdown).toBeInTheDocument();
  });

  it('should close opened menu when screen size changes from small to large', () => {
    const mockMediaQuery = mediaQuery.default as jest.Mock;
    mockMediaQuery.mockReturnValue(false);

    const { rerender } = render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    if (summaryButton) {
      fireEvent.click(summaryButton);
    }

    let menu = screen.queryByRole('menu');
    expect(menu).toBeInTheDocument();

    mockMediaQuery.mockReturnValue(true);

    rerender(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    menu = screen.queryByRole('menu');
    expect(menu).not.toBeInTheDocument();
  });

  it('should disable all buttons except exitCompare when in COMPARE mode', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.COMPARE}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const locationButton = screen.getByTestId('map-tracking-button');
    expect(locationButton).toBeDisabled();

    const exitCompareButton = screen
      .getByText('domains.maps.buttons.exitCompare')
      .closest('button');
    expect(exitCompareButton).toBeEnabled();

    const viewDropdown = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(viewDropdown).toBeDisabled();
  });

  it('should call handleSetMapMode with TWO_D_VIEW when exitCompare button is clicked', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.COMPARE}
        hasLayers
        enable3D
        enableFirstPersonView
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const exitCompareButton = screen
      .getByText('domains.maps.buttons.exitCompare')
      .closest('button');
    if (exitCompareButton) {
      fireEvent.click(exitCompareButton);
    }

    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.TWO_D_VIEW);
  });

  it('should not render main buttons menu when isTablet is true', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet
      />,
    );

    const summaryButton = screen.queryByText('domains.maps.buttons.summary');
    const reportsButton = screen.queryByText('domains.maps.buttons.reports');

    expect(summaryButton).not.toBeInTheDocument();
    expect(reportsButton).not.toBeInTheDocument();
  });

  it('should render main buttons menu when isTablet is false', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        isTablet={false}
      />,
    );

    const summaryButton = screen.getByText('domains.maps.buttons.summary');
    expect(summaryButton).toBeInTheDocument();
  });
});
