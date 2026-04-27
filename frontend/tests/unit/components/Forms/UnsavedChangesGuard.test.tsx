// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useBlocker } from 'react-router-dom';
import UnsavedChangesGuard from '../../../../src/components/Forms/UnsavedChangesGuard';

jest.mock('react-router-dom', () => ({
  useBlocker: jest.fn(),
}));

const mockUseBlocker = jest.mocked(useBlocker);

describe('UnsavedChangesGuard', () => {
  let addEventListenerSpy: jest.SpyInstance;
  let removeEventListenerSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    addEventListenerSpy = jest.spyOn(globalThis, 'addEventListener');
    removeEventListenerSpy = jest.spyOn(globalThis, 'removeEventListener');
    mockUseBlocker.mockReturnValue({
      state: 'unblocked',
      reset: undefined,
      proceed: undefined,
      location: undefined,
    } as ReturnType<typeof useBlocker>);
  });

  afterEach(() => {
    addEventListenerSpy.mockRestore();
    removeEventListenerSpy.mockRestore();
  });

  describe('useBlocker configuration', () => {
    it('should call useBlocker with a function that blocks when isDirty and pathname changes', () => {
      render(<UnsavedChangesGuard isDirty={true} />);

      expect(mockUseBlocker).toHaveBeenCalledWith(expect.any(Function));

      const blockerFn = mockUseBlocker.mock.calls[0][0] as (args: {
        currentLocation: { pathname: string };
        nextLocation: { pathname: string };
      }) => boolean;

      expect(
        blockerFn({
          currentLocation: { pathname: '/maps/1' },
          nextLocation: { pathname: '/maps' },
        }),
      ).toBe(true);
    });

    it('should not block when isDirty is false', () => {
      render(<UnsavedChangesGuard isDirty={false} />);

      const blockerFn = mockUseBlocker.mock.calls[0][0] as (args: {
        currentLocation: { pathname: string };
        nextLocation: { pathname: string };
      }) => boolean;

      expect(
        blockerFn({
          currentLocation: { pathname: '/maps/1' },
          nextLocation: { pathname: '/maps' },
        }),
      ).toBe(false);
    });

    it('should not block when navigating to the same pathname', () => {
      render(<UnsavedChangesGuard isDirty={true} />);

      const blockerFn = mockUseBlocker.mock.calls[0][0] as (args: {
        currentLocation: { pathname: string };
        nextLocation: { pathname: string };
      }) => boolean;

      expect(
        blockerFn({
          currentLocation: { pathname: '/maps/1' },
          nextLocation: { pathname: '/maps/1' },
        }),
      ).toBe(false);
    });

    it('should not block when form is clean and navigating to different pathname', () => {
      render(<UnsavedChangesGuard isDirty={false} />);

      const blockerFn = mockUseBlocker.mock.calls[0][0] as (args: {
        currentLocation: { pathname: string };
        nextLocation: { pathname: string };
      }) => boolean;

      expect(
        blockerFn({
          currentLocation: { pathname: '/maps/1' },
          nextLocation: { pathname: '/data-layers' },
        }),
      ).toBe(false);
    });
  });

  describe('beforeunload event', () => {
    it('should add beforeunload event listener when isDirty is true', () => {
      render(<UnsavedChangesGuard isDirty={true} />);

      expect(addEventListenerSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    });

    it('should not add beforeunload event listener when isDirty is false', () => {
      render(<UnsavedChangesGuard isDirty={false} />);

      const beforeunloadCalls = addEventListenerSpy.mock.calls.filter(
        (call) => call[0] === 'beforeunload',
      );
      expect(beforeunloadCalls).toHaveLength(0);
    });

    it('should remove beforeunload event listener on cleanup when isDirty', () => {
      const { unmount } = render(<UnsavedChangesGuard isDirty={true} />);

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    });

    it('should call preventDefault on beforeunload event', () => {
      render(<UnsavedChangesGuard isDirty={true} />);

      const handler = addEventListenerSpy.mock.calls.find(
        (call) => call[0] === 'beforeunload',
      )?.[1];

      const mockEvent = { preventDefault: jest.fn() } as unknown as BeforeUnloadEvent;
      handler(mockEvent);

      expect(mockEvent.preventDefault).toHaveBeenCalled();
    });

    it('should remove old listener and add new one when isDirty changes to false', () => {
      const { rerender } = render(<UnsavedChangesGuard isDirty={true} />);

      const beforeunloadCallsBefore = addEventListenerSpy.mock.calls.filter(
        (call) => call[0] === 'beforeunload',
      );
      expect(beforeunloadCallsBefore).toHaveLength(1);

      rerender(<UnsavedChangesGuard isDirty={false} />);

      expect(removeEventListenerSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    });
  });

  describe('confirmation dialog', () => {
    it('should not show dialog when blocker state is unblocked', () => {
      mockUseBlocker.mockReturnValue({
        state: 'unblocked',
        reset: undefined,
        proceed: undefined,
        location: undefined,
      } as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      expect(screen.queryByText('cancel.cancelTitle')).not.toBeInTheDocument();
    });

    it('should show dialog when blocker state is blocked', () => {
      mockUseBlocker.mockReturnValue({
        state: 'blocked',
        reset: jest.fn(),
        proceed: jest.fn(),
        location: { pathname: '/maps' } as ReturnType<typeof useBlocker>['location'],
      } as unknown as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      expect(screen.getByText('cancel.cancelTitle')).toBeInTheDocument();
    });

    it('should display cancel body messages in dialog', () => {
      mockUseBlocker.mockReturnValue({
        state: 'blocked',
        reset: jest.fn(),
        proceed: jest.fn(),
        location: { pathname: '/maps' } as ReturnType<typeof useBlocker>['location'],
      } as unknown as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      expect(screen.getByText(/cancel\.cancelBody1/)).toBeInTheDocument();
      expect(screen.getByText(/cancel\.cancelBody2/)).toBeInTheDocument();
    });

    it('should show keep editing and discard buttons', () => {
      mockUseBlocker.mockReturnValue({
        state: 'blocked',
        reset: jest.fn(),
        proceed: jest.fn(),
        location: { pathname: '/maps' } as ReturnType<typeof useBlocker>['location'],
      } as unknown as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      expect(screen.getByText('common.keep_editing')).toBeInTheDocument();
      expect(screen.getByText('common.discard')).toBeInTheDocument();
    });

    it('should call blocker.reset when keep editing button is clicked', () => {
      const mockReset = jest.fn();
      mockUseBlocker.mockReturnValue({
        state: 'blocked',
        reset: mockReset,
        proceed: jest.fn(),
        location: { pathname: '/maps' } as ReturnType<typeof useBlocker>['location'],
      } as unknown as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      fireEvent.click(screen.getByText('common.keep_editing'));

      expect(mockReset).toHaveBeenCalled();
    });

    it('should call blocker.proceed when discard button is clicked', () => {
      const mockProceed = jest.fn();
      mockUseBlocker.mockReturnValue({
        state: 'blocked',
        reset: jest.fn(),
        proceed: mockProceed,
        location: { pathname: '/maps' } as ReturnType<typeof useBlocker>['location'],
      } as unknown as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      fireEvent.click(screen.getByText('common.discard'));

      expect(mockProceed).toHaveBeenCalled();
    });

    it('should call blocker.reset when dialog is closed', () => {
      const mockReset = jest.fn();
      mockUseBlocker.mockReturnValue({
        state: 'blocked',
        reset: mockReset,
        proceed: jest.fn(),
        location: { pathname: '/maps' } as ReturnType<typeof useBlocker>['location'],
      } as unknown as ReturnType<typeof useBlocker>);

      render(<UnsavedChangesGuard isDirty={true} />);

      const closeButton = screen.getByLabelText('close');
      fireEvent.click(closeButton);

      expect(mockReset).toHaveBeenCalled();
    });
  });
});
