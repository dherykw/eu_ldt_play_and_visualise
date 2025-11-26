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

  it('should render the button with tracking label initially', () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByText('domains.maps.buttons.tracking');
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
    const updatedButton = await screen.findByText('domains.maps.buttons.tracking');
    expect(updatedButton).toBeInTheDocument();
  });

  it('should emit updated tracking state when enabled', async () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');

    fireEvent.click(button);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const { calls } = mockOnTrackingChange.mock;
      const lastCall = calls.at(-1);
      expect(lastCall[0].isTracking).toBe(true);
    });
  });

  it('should show success notification when GPS data arrives', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const alert = await screen.findByText('domains.maps.tracking.success');
    expect(alert).toBeInTheDocument();
  });

  it('should show warning notification when signal is lost', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorGPS: { code: 'SIGNAL_LOST', isPermanent: false },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const alert = await screen.findByText('domains.maps.tracking.signal_lost');
    expect(alert).toBeInTheDocument();
  });

  it('should show error notification and disable tracking on permanent error', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorGPS: { code: 'PERMISSION_DENIED', isPermanent: true },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const alert = await screen.findByText('domains.maps.tracking.permission_denied');
    expect(alert).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const { calls } = mockOnTrackingChange.mock;
      const lastCall = calls.at(-1);
      expect(lastCall[0].isTracking).toBe(false);
    });
  });

  it('should show unsupported error notification on permanent unsupported error', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorOrientation: { code: 'UNSUPPORTED', isPermanent: true },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const alert = await screen.findByText('domains.maps.tracking.unsupported');
    expect(alert).toBeInTheDocument();
  });

  it('should close warning notification when signal recovers', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
    });
    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    await screen.findByText('domains.maps.tracking.success');

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
      errorGPS: { code: 'SIGNAL_LOST', isPermanent: false },
    });
    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    await screen.findByText('domains.maps.tracking.signal_lost');

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
      errorGPS: null,
    });
    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    await waitFor(() => {
      const alert = screen.queryByText('domains.maps.notifications.signal_lost');
      expect(alert).toBeNull();
    });
  });
});
