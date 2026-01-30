// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MapTracking from '../../../../src/components/Maps/MapTracking';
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
    const button = screen.getByText('domains.maps.buttons.location');
    expect(button).toBeInTheDocument();
  });

  it('should emit initial state after debounce delay', () => {
    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    const expectedState = {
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
    const updatedButton = await screen.findByText('domains.maps.buttons.location');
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

  it('should stop tracking when clicked while active', async () => {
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

    fireEvent.click(button);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const { calls } = mockOnTrackingChange.mock;
      const lastCall = calls.at(-1);
      expect(lastCall[0].isTracking).toBe(false);
    });
  });

  it('should show generic error notification if permission request fails', async () => {
    const mockReqPermissionReject = jest.fn().mockRejectedValue(new Error('Failed'));
    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      reqPermission: mockReqPermissionReject,
    });

    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');

    fireEvent.click(button);

    const alert = await screen.findByText('domains.maps.tracking.error_generic');
    expect(alert).toBeInTheDocument();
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

  it('should show error notification and disable tracking on permanent GPS error', async () => {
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

  it('should show total failure error when both sensors fail permanently', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorGPS: { code: 'PERMISSION_DENIED', isPermanent: true },
      errorOrientation: { code: 'UNSUPPORTED', isPermanent: true },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const alert = await screen.findByText('domains.maps.tracking.error_all_sensors');
    expect(alert).toBeInTheDocument();

    await waitFor(() => {
      const { calls } = mockOnTrackingChange.mock;
      const lastCall = calls.at(-1);
      expect(lastCall[0].isTracking).toBe(false);
    });
  });

  it('should show warning but keep tracking if orientation is unsupported but GPS works', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    const gpsData = {
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
      errorOrientation: { code: 'UNSUPPORTED', isPermanent: true },
    };

    (useGPS as jest.Mock).mockReturnValue(gpsData);

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const successAlert = await screen.findByText('domains.maps.tracking.success');
    expect(successAlert).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(3100);
    });

    (useGPS as jest.Mock).mockReturnValue({
      ...gpsData,
      currentGPS: { ...gpsData.currentGPS },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const warningAlert = await screen.findByText('domains.maps.tracking.orientation_unsupported');
    expect(warningAlert).toBeInTheDocument();

    await waitFor(() => {
      const { calls } = mockOnTrackingChange.mock;
      const lastCall = calls.at(-1);
      expect(lastCall[0].isTracking).toBe(true);
    });
  });

  it('should show warning if orientation signal is lost temporarily', async () => {
    const { rerender } = render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    const gpsData = {
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
      errorOrientation: { code: 'UNAVAILABLE', isPermanent: false },
    };

    (useGPS as jest.Mock).mockReturnValue(gpsData);

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    await screen.findByText('domains.maps.tracking.success');

    act(() => {
      jest.advanceTimersByTime(3100);
    });

    (useGPS as jest.Mock).mockReturnValue({
      ...gpsData,
      currentGPS: { ...gpsData.currentGPS },
    });

    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    const warningAlert = await screen.findByText('domains.maps.tracking.orientation_signal_lost');
    expect(warningAlert).toBeInTheDocument();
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

    act(() => {
      jest.advanceTimersByTime(3100);
    });

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
      errorGPS: { code: 'SIGNAL_LOST', isPermanent: false },
    });
    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const warning = await screen.findByText('domains.maps.tracking.signal_lost');
    expect(warning).toBeInTheDocument();

    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      currentGPS: { latitude: 10, longitude: 10 },
      errorGPS: null,
    });
    rerender(<MapTracking onTrackingChange={mockOnTrackingChange} />);

    await waitFor(() => {
      expect(warning).not.toBeInTheDocument();
    });
  });

  it('should show error message for both GPS and orientation permanent failures', async () => {
    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorGPS: { code: 'PERMISSION_DENIED', isPermanent: true },
      errorOrientation: { code: 'PERMISSION_DENIED', isPermanent: true },
      orientation: null,
    });

    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const errorMessage = screen.getByText('domains.maps.tracking.error_all_sensors');
      expect(errorMessage).toBeInTheDocument();
    });
  });

  it('should show generic error message for unknown GPS error codes', async () => {
    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorGPS: { code: 'UNKNOWN_ERROR', isPermanent: true },
      orientation: null,
    });

    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const errorMessage = screen.getByText('domains.maps.tracking.error_generic');
      expect(errorMessage).toBeInTheDocument();
    });
  });

  it('should handle orientation data present with GPS error', async () => {
    (useGPS as jest.Mock).mockReturnValue({
      ...defaultGPSState,
      errorGPS: { code: 'PERMISSION_DENIED', isPermanent: true },
      orientation: { alpha: 90, beta: 45, gamma: 30 },
      errorOrientation: null,
      currentGPS: null,
    });

    render(<MapTracking onTrackingChange={mockOnTrackingChange} />);
    const button = screen.getByTestId('map-tracking-button');
    fireEvent.click(button);

    act(() => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      const errorMessage = screen.getByText('domains.maps.tracking.permission_denied');
      expect(errorMessage).toBeInTheDocument();
    });
  });
});
