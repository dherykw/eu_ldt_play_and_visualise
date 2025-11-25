// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MapTracking, { MapTrackingState } from '../../../../src/components/Maps/MapTracking';
import { useGPS } from '../../../../src/hooks/useGPS';

jest.mock('../../../../src/hooks/useGPS');

describe('MapTracking', () => {
  const mockOnTrackingChange = jest.fn();
  const mockReqPermission = jest.fn();
  const defaultGPSState = {
    currentGPS: null,
    orientation: null,
    errorGPS: null,
    errorOrientation: null,
    reqPermission: mockReqPermission,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (useGPS as jest.Mock).mockReturnValue(defaultGPSState);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should render the button with tracking off label initially', () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const buttonLabel = 'domains.maps.buttons.tracking';
    const button = screen.getByText(buttonLabel);

    expect(button).toBeInTheDocument();
  });

  it('should emit initial state after debounce delay', () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    const expectedState: MapTrackingState = {
      isTracking: false,
      currentGPS: null,
      orientation: null,
      errorGPS: null,
      errorOrientation: null,
    };

    expect(mockOnTrackingChange).toHaveBeenCalledWith(expectedState);
  });

  it('should request permission and toggle tracking state when clicked', async () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');

    fireEvent.click(button);

    expect(mockReqPermission).toHaveBeenCalled();

    const onLabel = 'domains.maps.buttons.tracking';
    const updatedButton = await screen.findByText(onLabel);
    expect(updatedButton).toBeInTheDocument();
  });

  it('should emit updated tracking state when enabled', async () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');

    fireEvent.click(button);

    const onLabel = 'domains.maps.buttons.tracking';
    await screen.findByText(onLabel);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const { calls } = mockOnTrackingChange.mock;
      const lastCallIndex = calls.length - 1;
      const lastCall = calls[lastCallIndex];
      const emittedState = lastCall[0];
      expect(emittedState.isTracking).toBe(true);
    });
  });

  it('should emit new GPS data when hook updates', () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const mockCoordinates = {
      latitude: 40.4168,
      longitude: -3.7038,
    } as GeolocationCoordinates;

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: mockCoordinates,
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    const { calls } = mockOnTrackingChange.mock;
    const lastCallIndex = calls.length - 1;
    const lastCall = calls[lastCallIndex];
    const emittedState = lastCall[0];

    expect(emittedState.currentGPS).toBe(mockCoordinates);
  });

  it('should not emit state if data remains unchanged after debounce', () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    mockOnTrackingChange.mockClear();

    act(() => {
      jest.advanceTimersByTime(100);
    });

    expect(mockOnTrackingChange).not.toHaveBeenCalled();
  });
});
