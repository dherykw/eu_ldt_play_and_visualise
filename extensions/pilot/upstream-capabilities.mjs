// SPDX-License-Identifier: EUPL-1.2
// Assembly for the upstream Fastify route plugins. The extension entry owns when
// each plugin is loaded. Authentication and request schemas stay upstream.
import { createLogger } from '../../backend/dist/utils/tasks-manager/createLogger.js';

const route = (load, name) => async (server) => (await load())[name](server);

export function upstreamCapabilities() {
  const logger = createLogger(console);
  const db = {
    user: process.env.DB_USERNAME,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
  };
  const maps = () => import('../../backend/dist/routes/map.routes.js');
  const locks = () => import('../../backend/dist/utils/tasks-manager/pgLockAndListen.js');
  const notifications = () => import('../../backend/dist/utils/notifications/startNotificationService.js');
  const election = () => import('../../backend/dist/utils/tasks-manager/startLeaderElection.js');
  const tasks = () => import('../../backend/dist/utils/tasks-manager/startScheduledTasks.js');
  return {
    upstream: {
      maps: route(maps, 'mapResourceRoutes'),
      instanceFile: route(maps, 'mapInstanceFileRoutes'),
      sources: route(() => import('../../backend/dist/routes/datasource.routes.js'), 'datasourceRoutes'),
      layers: route(() => import('../../backend/dist/routes/dataLayer.routes.js'), 'dataLayerRoutes'),
      charts: route(() => import('../../backend/dist/routes/plot.routes.js'), 'plotRoutes'),
      reports: route(() => import('../../backend/dist/routes/report.routes.js'), 'reportRoutes'),
      instances: route(() => import('../../backend/dist/routes/instance.routes.js'), 'instanceRoutes'),
      assets: route(() => import('../../backend/dist/routes/asset.routes.js'), 'assetsRoutes'),
      marketplace: route(() => import('../../backend/dist/routes/marketplace.routes.js'), 'marketplaceRoutes'),
      notifications: route(() => import('../../backend/dist/routes/notifications.routes.js'), 'notificationsRoutes'),
    },
    catalog: {
      async start() {
        const { startNotificationService } = await notifications();
        const { createPostgresNotificationListener } = await locks();
        const { handleNewNotificationEvent } = await import('../../backend/dist/utils/notifications/eventsHandlers.js');
        await startNotificationService({
          logger, postgresNotificationListener: createPostgresNotificationListener,
          handleNewNotification: handleNewNotificationEvent,
        }, db);
      },
      async stop() { await (await notifications()).stopNotificationService(); },
    },
    reporting: {
      async start(municipalities) {
        const { startLeaderElection } = await election();
        const { startScheduledTasks } = await tasks();
        const { createPostgresLockProvider } = await locks();
        const { LeaderElector } = await import('../../backend/dist/utils/tasks-manager/LeaderElector.js');
        startLeaderElection({ logger, lockProvider: createPostgresLockProvider, LeaderElectorImpl: LeaderElector }, db);
        startScheduledTasks(logger, municipalities);
        logger.info('Reporting scheduler started');
      },
      async stop() {
        await (await tasks()).stopScheduledTasks();
        await (await election()).stopLeaderElection();
        logger.info('Reporting scheduler stopped');
      },
    },
  };
}
