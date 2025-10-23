import { describe, it, expect, vi } from 'vitest';
import { handleNewNotificationEvent } from '../../../../src/utils/notifications/eventsHandlers.js';
import { ILogger } from '../../../../src/utils/notifications/createLogger.js';

describe('handleNewNotificationEvent', () => {
  it('should log the business logic processing with the given payload', () => {
    const mockLogger: ILogger = {
      info: vi.fn(),
      error: vi.fn(),
    };
    const payload = { id: 1, name: 'test' };

    handleNewNotificationEvent(payload, mockLogger);

    expect(mockLogger.info).toHaveBeenCalledWith(
      `Business logic processing record: ${JSON.stringify(payload)}`
    );
  });
});
