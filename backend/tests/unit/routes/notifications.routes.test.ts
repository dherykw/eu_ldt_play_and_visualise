import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FastifyInstance } from 'fastify';
import { notificationsRoutes } from '../../../src/routes/notifications.routes.js';
import { createNotification } from '../../../src/controllers/notifications.controller.js';
import { createNotificationSchema } from '../../../src/schemas/notifications.schema.js';

vi.mock('../../../src/controllers/notifications.controller.js', () => ({
  createNotification: vi.fn(),
}));

describe('notificationsRoutes', () => {
  let mockServer: FastifyInstance;
  const mockPost = vi.fn();

  beforeEach(() => {
    mockPost.mockClear();
    mockServer = {
      post: mockPost,
    } as unknown as FastifyInstance;
  });

  it('should register the POST /notifications/:DATALAYER_ID/:API_KEY route', async () => {
    await notificationsRoutes(mockServer);

    expect(mockPost).toHaveBeenCalledWith(
      '/notifications/:DATALAYER_ID/:API_KEY',
      {
        schema: createNotificationSchema,
      },
      createNotification
    );
  });
});
