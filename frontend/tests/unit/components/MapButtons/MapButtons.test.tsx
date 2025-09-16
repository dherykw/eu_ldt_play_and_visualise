import { fireEvent, render, screen } from '@testing-library/react';
import { MAP_MODES } from '../../../../src/config/config.const';
import MapButtons from '../../../../src/components/MapButtons/MapButtons';

describe('MapButtons', () => {
  const mockHandleSetMode = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('2Dview and compare buttons should be enabled, others disabled', () => {
    render(<MapButtons handleSetMapMode={mockHandleSetMode} currentMapMode={MAP_MODES.SUMMARY} />);

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(twoDViewButton).toBeEnabled();

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeEnabled();

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const threeDViewButton = screen.getByText('domains.maps.buttons.3Dview').closest('button');
    expect(threeDViewButton).toBeDisabled();

    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');
    expect(firstPersonViewButton).toBeDisabled();
  });

  it('currentMode should be disabled', () => {
    render(
      <MapButtons handleSetMapMode={mockHandleSetMode} currentMapMode={MAP_MODES.TWO_D_VIEW} />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(twoDViewButton).toBeDisabled(); // Current mode

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toBeEnabled();

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toBeDisabled();

    const threeDViewButton = screen.getByText('domains.maps.buttons.3Dview').closest('button');
    expect(threeDViewButton).toBeDisabled();

    const firstPersonViewButton = screen
      .getByText('domains.maps.buttons.1stPersonView')
      .closest('button');
    expect(firstPersonViewButton).toBeDisabled();
  });

  it('should display buttons with correct opacity based on currentMapMode', () => {
    const { rerender } = render(
      <MapButtons handleSetMapMode={mockHandleSetMode} currentMapMode={MAP_MODES.TWO_D_VIEW} />,
    );

    const twoDViewButton = screen.getByText('domains.maps.buttons.2Dview').closest('button');
    expect(twoDViewButton).toHaveStyle('opacity: 1');

    const summaryButton = screen.getByText('domains.maps.buttons.summary').closest('button');
    expect(summaryButton).toHaveStyle('opacity: 0.3');

    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    expect(compareButton).toHaveStyle('opacity: 0.8');

    rerender(
      <MapButtons handleSetMapMode={mockHandleSetMode} currentMapMode={MAP_MODES.COMPARE} />,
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
      <MapButtons handleSetMapMode={mockHandleSetMode} currentMapMode={MAP_MODES.TWO_D_VIEW} />,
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
      <MapButtons handleSetMapMode={mockHandleSetMode} currentMapMode={MAP_MODES.TWO_D_VIEW} />,
    );
    const compareButton = screen.getByText('domains.maps.buttons.compare').closest('button');
    if (compareButton) {
      fireEvent.click(compareButton);
    }
    expect(mockHandleSetMode).toHaveBeenCalledWith(MAP_MODES.COMPARE);
  });
});
