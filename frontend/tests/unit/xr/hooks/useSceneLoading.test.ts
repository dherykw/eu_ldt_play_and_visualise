// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act } from '@testing-library/react';
import { useSceneLoading } from '../../../../src/xr/hooks/useSceneLoading';

describe('useSceneLoading', () => {
  describe('initial state', () => {
    it('should initialize with loading false', () => {
      const { result } = renderHook(() => useSceneLoading());
      expect(result.current.isLoading).toBe(false);
    });

    it('should initialize with default loading message', () => {
      const { result } = renderHook(() => useSceneLoading());
      expect(result.current.loadingMessage).toBe('Cargando escena...');
    });
  });

  describe('startLoading', () => {
    it('should set loading to true', () => {
      const { result } = renderHook(() => useSceneLoading());

      act(() => {
        result.current.startLoading();
      });

      expect(result.current.isLoading).toBe(true);
    });

    it('should keep default message when no message is provided', () => {
      const { result } = renderHook(() => useSceneLoading());

      act(() => {
        result.current.startLoading();
      });

      expect(result.current.loadingMessage).toBe('Cargando escena...');
    });

    it('should update message when message is provided', () => {
      const { result } = renderHook(() => useSceneLoading());
      const customMessage = 'Loading custom content...';

      act(() => {
        result.current.startLoading(customMessage);
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.loadingMessage).toBe(customMessage);
    });
  });

  describe('stopLoading', () => {
    it('should set loading to false', () => {
      const { result } = renderHook(() => useSceneLoading());

      act(() => {
        result.current.startLoading();
      });

      expect(result.current.isLoading).toBe(true);

      act(() => {
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
    });

    it('should preserve loading message when stopping', () => {
      const { result } = renderHook(() => useSceneLoading());
      const customMessage = 'Loading terrain...';

      act(() => {
        result.current.startLoading(customMessage);
      });

      act(() => {
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.loadingMessage).toBe(customMessage);
    });
  });

  describe('updateMessage', () => {
    it('should update loading message while loading', () => {
      const { result } = renderHook(() => useSceneLoading());

      act(() => {
        result.current.startLoading('Initial message');
      });

      act(() => {
        result.current.updateMessage('Updated message');
      });

      expect(result.current.loadingMessage).toBe('Updated message');
      expect(result.current.isLoading).toBe(true);
    });

    it('should update loading message when not loading', () => {
      const { result } = renderHook(() => useSceneLoading());

      act(() => {
        result.current.updateMessage('New message');
      });

      expect(result.current.loadingMessage).toBe('New message');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('function stability', () => {
    it('should maintain stable function references across renders', () => {
      const { result, rerender } = renderHook(() => useSceneLoading());

      const initialStartLoading = result.current.startLoading;
      const initialStopLoading = result.current.stopLoading;
      const initialUpdateMessage = result.current.updateMessage;

      rerender();

      expect(result.current.startLoading).toBe(initialStartLoading);
      expect(result.current.stopLoading).toBe(initialStopLoading);
      expect(result.current.updateMessage).toBe(initialUpdateMessage);
    });
  });

  describe('loading lifecycle', () => {
    it('should handle complete loading cycle', () => {
      const { result } = renderHook(() => useSceneLoading());

      expect(result.current.isLoading).toBe(false);

      act(() => {
        result.current.startLoading('Loading phase 1...');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.loadingMessage).toBe('Loading phase 1...');

      act(() => {
        result.current.updateMessage('Loading phase 2...');
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.loadingMessage).toBe('Loading phase 2...');

      act(() => {
        result.current.stopLoading();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.loadingMessage).toBe('Loading phase 2...');
    });

    it('should handle multiple start/stop cycles', () => {
      const { result } = renderHook(() => useSceneLoading());

      act(() => {
        result.current.startLoading('First load');
      });
      expect(result.current.isLoading).toBe(true);

      act(() => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(false);

      act(() => {
        result.current.startLoading('Second load');
      });
      expect(result.current.isLoading).toBe(true);
      expect(result.current.loadingMessage).toBe('Second load');

      act(() => {
        result.current.stopLoading();
      });
      expect(result.current.isLoading).toBe(false);
    });
  });
});
