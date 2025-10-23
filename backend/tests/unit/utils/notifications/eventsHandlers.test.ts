import { describe, it, expect, vi } from 'vitest';
import { handleNewNotificationEvent } from '../../../../src/utils/notifications/eventsHandlers.js';
import { ILogger } from '../../../../src/utils/notifications/createLogger.js';
import { sharedEventEmitter } from '../../../../src/utils/notifications/sharedEventEmitter.js';

describe('handleNewNotificationEvent', () => {
  it('should log the business logic processing with the given payload and emit a newNotification event', () => {
    const mockLogger: ILogger = {
      info: vi.fn(),
      error: vi.fn(),
    };

    const payload = { id: 1, name: 'test' };

    vi.spyOn(sharedEventEmitter, 'emit');

    handleNewNotificationEvent(payload, mockLogger);

    expect(mockLogger.info).toHaveBeenCalledWith(
      `Business logic processing record: ${JSON.stringify(payload)}`
    );
    expect(sharedEventEmitter.emit).toHaveBeenCalledWith(
      'newNotification',
      payload
    );
  });
});
