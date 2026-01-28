// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Luis Aviles
 *   Fernando Navarro Páez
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
      />,
    );

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeEnabled();

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const reportButton = screen.getByText('domains.maps.buttons.report').closest('button');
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
    // Both expanded (very large screen)
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={false}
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
    // Both expanded
    (mediaQuery.default as jest.Mock).mockReturnValue(true);

    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D={false}
        enableFirstPersonView={false}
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
        enableFirstPersonView={false}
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
        currentMapMode={MAP_MODES.COMPARE}
        hasLayers
        enable3D
        enableFirstPersonView={false}
        onTrackingChange={() => {}}
        onSummaryClick={mockOnSummaryClick}
      />,
    );

    const dropdownButton = screen.getByText('domains.maps.buttons.compare').closest('button');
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

  it('should enable first person view button when enableFirstPersonView is true', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.TWO_D_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={true}
        onTrackingChange={() => {}}
      />,
    );

    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');
    expect(firstPersonViewButton).toBeEnabled();

    if (firstPersonViewButton) {
      fireEvent.click(firstPersonViewButton);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.FIRST_PERSON_VIEW);
  });

  it('should disable first person view button when it is the current mode even with enableFirstPersonView true', () => {
    (mediaQuery.default as jest.Mock).mockReturnValue(true);
    render(
      <MapButtons
        handleSetMapMode={mockHandleSetMode}
        currentMapMode={MAP_MODES.FIRST_PERSON_VIEW}
        hasLayers
        enable3D
        enableFirstPersonView={true}
        onTrackingChange={() => {}}
      />,
    );

    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');
    expect(firstPersonViewButton).toBeDisabled();

    if (firstPersonViewButton) {
      fireEvent.click(firstPersonViewButton);
    }
    expect(mockHandleSetMode).not.toHaveBeenCalled();
  });
});
