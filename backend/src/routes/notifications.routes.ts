import { FastifyInstance } from 'fastify';
import { createNotification } from '../controllers/notifications.controller.js';
import { createNotificationSchema } from '../schemas/notifications.schema.js';

export async function notificationsRoutes(server: FastifyInstance) {
  server.post(
    '/notifications/:DATALAYER_ID/:API_KEY',
    {
      schema: createNotificationSchema,
    },
    createNotification
  );
}
