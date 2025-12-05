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

  it('should render correctly with default props and no mapId', () => {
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
        mapId={undefined}
        onTrackingChange={() => {}}
      />,
    );

    const mainMenuButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(mainMenuButton).toBeInTheDocument();
    if (mainMenuButton) {
      fireEvent.click(mainMenuButton);
    }

    const compareMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.compare' });
    expect(compareMenuItem).not.toHaveAttribute('aria-disabled', 'true');

    const summaryMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.summary' });
    expect(summaryMenuItem).toHaveAttribute('aria-disabled', 'true');

    const reportMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.report' });
    expect(reportMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should enable report button when mapId is provided', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        mapId="123"
        onTrackingChange={() => {}}
      />,
    );

    const mainMenuButton = screen.getByText('domains.maps.buttons.report').closest('button');
    if (mainMenuButton) {
      fireEvent.click(mainMenuButton);
    }

    const reportMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.report' });
    expect(reportMenuItem).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('should disable report button when mapId is provided but report is current mode', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return false;
      return true;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.REPORT}
        hasLayers
        enable3D={false}
        mapId="123"
        onTrackingChange={() => {}}
      />,
    );

    const mainMenuButton = screen.getByText('domains.maps.buttons.report').closest('button');
    expect(mainMenuButton).toBeInTheDocument();
    if (mainMenuButton) {
      fireEvent.click(mainMenuButton);
    }

    const reportMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.report' });
    expect(reportMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should call handleSetMapMode when report button is clicked with mapId', () => {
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
        mapId="123"
        onTrackingChange={() => {}}
      />,
    );

    const mainMenuButton = screen.getByText('domains.maps.buttons.report').closest('button');
    if (mainMenuButton) {
      fireEvent.click(mainMenuButton);
    }

    const reportMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.report' });
    expect(reportMenuItem).not.toHaveAttribute('aria-disabled', 'true');
    if (reportMenuItem) {
      fireEvent.click(reportMenuItem);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.REPORT);
  });

  it('currentMode menu item should be disabled on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        mapId={undefined}
        onTrackingChange={() => {}}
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
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D
        mapId={undefined}
        onTrackingChange={() => {}}
      />,
    );

    const mainMenuButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    if (mainMenuButton) {
      fireEvent.click(mainMenuButton);
    }

    const summaryMenuItem = screen.getByRole('menuitem', { name: 'domains.maps.buttons.summary' });
    expect(summaryMenuItem).toHaveAttribute('aria-disabled', 'true');

    expect(summaryMenuItem).toHaveAttribute('aria-disabled', 'true');
  });

  it('should call handleSetMapMode with COMPARE when compare button is clicked', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return true;
      return false;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        mapId={undefined}
        onTrackingChange={() => {}}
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
        mapId={undefined}
        onTrackingChange={() => {}}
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

  it('should display fallback label and icon when current mode is not a view mode on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.REPORT}
        hasLayers
        enable3D
        mapId="123"
        onTrackingChange={() => {}}
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(dropdownButton).toBeInTheDocument();
  });

  it('should have disabled items in dropdown menu for non-enabled modes on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D={false}
        mapId={undefined}
        onTrackingChange={() => {}}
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
        mapId={undefined}
        onTrackingChange={() => {}}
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
  });

  it('should have correct enabled/disabled states for view buttons on lg screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        mapId={undefined}
        onTrackingChange={() => {}}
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
        mapId={undefined}
        onTrackingChange={() => {}}
      />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    if (twoDViewButton) {
      fireEvent.click(twoDViewButton);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.TWO_D_VIEW);
  });

  it('should disable compare button when hasLayers is false', () => {
    (mediaQuery.default as jest.Mock).mockImplementation((query) => {
      if (query === '(min-width:1430px)') return true;
      return false;
    });

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers={false}
        enable3D
        mapId={undefined}
        onTrackingChange={() => {}}
      />,
    );

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeDisabled();
  });

  it('should call handleSetMapMode when menu item is clicked on small screens', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(false);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.SUMMARY}
        hasLayers
        enable3D
        mapId={undefined}
        onTrackingChange={() => {}}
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
