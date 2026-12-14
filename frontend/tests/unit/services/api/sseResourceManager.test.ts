// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { CustomError, IApiService } from '../../../../src/services/api';
import { SseCallbacks, SseResourceManager } from '../../../../src/services/api/sseResourceManager';

describe('SseResourceManager', () => {
  let mockApiService: jest.Mocked<IApiService>;
  let manager: SseResourceManager;
  let mockEventSource: { close: jest.Mock };

  beforeEach(() => {
    mockEventSource = { close: jest.fn() };
    mockApiService = {
      request: jest.fn(),
      getAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      subscribeToSse: jest.fn(),
    };
    (mockApiService.subscribeToSse as jest.Mock).mockReturnValue(mockEventSource);
    manager = new SseResourceManager(mockApiService);
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('should start fetching and create connections for each resource', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1', 'layer2'], callbacks);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/layer1/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/layer2/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should close a specific resource connection', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks);
    manager.close('layer1');
    expect(mockEventSource.close).toHaveBeenCalled();
  });

  it('should abort all connections', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1', 'layer2'], callbacks);
    manager.abort();
    expect(mockEventSource.close).toHaveBeenCalledTimes(2);
  });

  it('does not reconnect after the map is unmounted during a scheduled retry', () => {
    manager.startFetching(['layer1'], { onData: jest.fn(), onError: jest.fn(), onComplete: jest.fn() });
    const [[, , handleError]] = mockApiService.subscribeToSse.mock.calls;
    handleError(new Event('error'));
    manager.abort();
    jest.runAllTimers();
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
  });

  it('should call onData when receiving data', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    manager.startFetching(['layer1'], { onData, onError, onComplete });
    const [[, handleMessage]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    handleMessage({ data: JSON.stringify({ data: { foo: 'bar' } }) });
    expect(onData).toHaveBeenCalledWith({
      id: 'layer1',
      data: { foo: 'bar' },
      attribution: undefined,
      batch: null,
    });
  });

  it('should call onError and onComplete on parse error', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    manager.startFetching(['layer1'], { onData, onError, onComplete });
    const [[, handleMessage]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    handleMessage({ data: 'not-json' });
    expect(onError).toHaveBeenCalledWith({
      id: 'layer1',
      type: 'layer',
      error: expect.any(CustomError),
    });
    expect(onComplete).toHaveBeenCalledWith('layer1');
  });

  it('should call onError for API response errors', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    manager.startFetching(['layer1'], { onData, onError, onComplete });
    const [[, handleMessage]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    handleMessage({ data: JSON.stringify({ errors: ['fail1', 'fail2'] }) });
    expect(onError).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledWith({
      id: 'layer1',
      type: 'layer',
      error: expect.any(CustomError),
    });
    expect(onComplete).toHaveBeenCalledWith('layer1');
  });

  it('should call onComplete when message is done', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    manager.startFetching(['layer1'], { onData, onError, onComplete });
    const [[, handleMessage]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    handleMessage({ data: JSON.stringify({ message: 'done' }) });
    expect(onComplete).toHaveBeenCalledWith('layer1');
  });

  it('should pass attribution and batch data in onData callback', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    manager.startFetching(['layer1'], { onData, onError, onComplete });
    const [[, handleMessage]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    const batchPayload = {
      parameters: [{ id: 'p1', name: 'param1', type: 'number', unit: 'm', values: ['1', '2'] }],
      executions: [{ id: 'e1', parameters: [{ id: 'p1', value: '1' }] }],
    };
    handleMessage({
      data: JSON.stringify({
        data: { type: 'FeatureCollection', features: [] },
        attribution: 'Test Attribution',
        batch: batchPayload,
      }),
    });
    expect(onData).toHaveBeenCalledWith({
      id: 'layer1',
      data: { type: 'FeatureCollection', features: [] },
      attribution: 'Test Attribution',
      batch: batchPayload,
    });
  });

  it('should retry on error and eventually call onError after max retries', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    manager.startFetching(['layer1'], { onData, onError, onComplete });
    const [[, , handleError]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    for (let i = 0; i < 6; i += 1) {
      handleError();
      jest.advanceTimersByTime(30000);
    }
    expect(onError).toHaveBeenCalledWith({
      id: 'layer1',
      type: 'layer',
      error: expect.any(CustomError),
    });
    expect(onComplete).toHaveBeenCalledWith('layer1');
  });

  it('should return true for hasConnection when a connection exists', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks);
    expect(manager.hasConnection('layer1')).toBe(true);
    expect(manager.hasConnection('nonexistent')).toBe(false);
  });

  it('should return false for hasConnection after close', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks);
    manager.close('layer1');
    expect(manager.hasConnection('layer1')).toBe(false);
  });

  it('should include bid parameter in SSE URL when provided', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks, 'exec-123');
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/layer1/updateLayer?type=geo&bid=exec-123',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should not include bid parameter when bid is undefined', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks, undefined);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledWith(
      'dataLayers/layer1/updateLayer?type=geo',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should create a new connection with updated bid via updateResourceBid', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks, 'exec-1');
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);

    manager.updateResourceBid('layer1', 'exec-2');
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(2);
    expect(mockApiService.subscribeToSse).toHaveBeenLastCalledWith(
      'dataLayers/layer1/updateLayer?type=geo&bid=exec-2',
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('should not create a new connection if bid has not changed', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks, 'exec-1');
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);

    manager.updateResourceBid('layer1', 'exec-1');
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
  });

  it('should not create a connection if resource has no active callbacks', () => {
    manager.updateResourceBid('nonexistent', 'exec-1');
    expect(mockApiService.subscribeToSse).not.toHaveBeenCalled();
  });

  it('should not create duplicate connections for same resource via startFetching', () => {
    const callbacks: SseCallbacks = {
      onData: jest.fn(),
      onError: jest.fn(),
      onComplete: jest.fn(),
    };
    manager.startFetching(['layer1'], callbacks);
    manager.startFetching(['layer1'], callbacks);
    expect(mockApiService.subscribeToSse).toHaveBeenCalledTimes(1);
  });

  it('should not close promoted pending connection when old connection receives done', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    const callbacks: SseCallbacks = { onData, onError, onComplete };

    const eventSources: { close: jest.Mock }[] = [];
    (mockApiService.subscribeToSse as jest.Mock).mockImplementation(() => {
      const es = { close: jest.fn() };
      eventSources.push(es);
      return es;
    });

    // Start initial connection (no bid)
    manager.startFetching(['layer1'], callbacks);
    const [[, handleMessageOld]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;
    expect(eventSources.length).toBe(1);

    // Update bid → creates pending connection
    manager.updateResourceBid('layer1', 'exec-1');
    expect(eventSources.length).toBe(2);

    // Old connection receives "done" → should promote pending but NOT close it
    handleMessageOld({ data: JSON.stringify({ message: 'done' }) });

    // Old connection (eventSources[0]) should be closed
    expect(eventSources[0].close).toHaveBeenCalled();
    // New promoted connection (eventSources[1]) should NOT be closed
    expect(eventSources[1].close).not.toHaveBeenCalled();
    // onComplete should NOT be called (the new connection is still active)
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('should call cleanupAndComplete when done received without pending connection', () => {
    const onData = jest.fn();
    const onError = jest.fn();
    const onComplete = jest.fn();
    const callbacks: SseCallbacks = { onData, onError, onComplete };

    manager.startFetching(['layer1'], callbacks);
    const [[, handleMessage]] = (mockApiService.subscribeToSse as jest.Mock).mock.calls;

    // "done" arrives without any pending connection
    handleMessage({ data: JSON.stringify({ message: 'done' }) });

    expect(onComplete).toHaveBeenCalledWith('layer1');
    expect(mockEventSource.close).toHaveBeenCalled();
  });
});
