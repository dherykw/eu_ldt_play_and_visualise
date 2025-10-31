import { DataLayerDataType, DataLayerType } from '../types/dataLayer.types.js';
import {
  getDataFromDB,
  getDataFromAPI,
  fetchDataLayerData,
  IGetDataFromDB,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  ICsrfHandshake,
  DataLayerWithAssociations,
} from './dataLayerData.service.js';
import { sharedEventEmitter } from '../utils/notifications/sharedEventEmitter.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import { getCsrfHandshake } from '../utils/dataLayerData/getCsrfHandshake.js';

export interface Streamer {
  write: (formattedData: string) => void;
  close: () => void;
  onClientDisconnect: (callback: () => void) => void;
  registerCleanup: (cleanupFn: () => void) => void;
  executeCleanup: () => void;
}

export class StreamerWrapper implements Streamer {
  private readonly currentStreamer: Streamer;

  private readonly cleanupFunctions: (() => void)[] = [];

  constructor(currentStreamer: Streamer) {
    this.currentStreamer = currentStreamer;
  }

  write(formattedData: string): void {
    this.currentStreamer.write(formattedData);
  }

  close(): void {
    this.currentStreamer.close();
  }

  onClientDisconnect(callback: () => void): void {
    this.currentStreamer.onClientDisconnect(callback);
  }

  registerCleanup(cleanupFn: () => void): void {
    this.cleanupFunctions.push(cleanupFn);
  }

  executeCleanup(): void {
    this.cleanupFunctions.forEach((fn) => {
      try {
        fn();
      } catch {
        // Error during cleanup function execution
      }
    });
    this.cleanupFunctions.length = 0;
  }
}

export function sseFormat(data: any, event?: string, id?: string): string {
  let formattedData = '';
  if (id) {
    formattedData += `id: ${id}\n`;
  }
  if (event) {
    formattedData += `event: ${event}\n`;
  }
  formattedData += `data: ${JSON.stringify(data)}\n\n`;
  return formattedData;
}

async function fetchAndStreamData(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader: string | undefined,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  }
): Promise<void> {
  const allErrors: string[] = [];
  try {
    const { data, properties, errors } = await fetchDataLayerData(
      dataLayer.id,
      cookieHeader ?? '',
      dependencies,
      dataLayer.type === DataLayerType.BASE
        ? DataLayerDataType.BASE
        : DataLayerDataType.GEO
    );
    allErrors.push(...errors);

    if (allErrors.length > 0) {
      streamer.write(sseFormat({ errors: allErrors }, 'error'));
    } else {
      streamer.write(sseFormat({ data, properties }));
    }
  } catch (error: any) {
    allErrors.push(`An unexpected error occurred: ${error.message}`);
    streamer.write(sseFormat({ errors: allErrors }, 'error'));
  }
}

async function handleSingleEventSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  }
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getCsrfHandshake,
  };
  await fetchAndStreamData(
    streamer,
    dataLayer,
    cookieHeader,
    resolvedDependencies
  );
  streamer.close();
}

async function handleScheduledSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  }
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getCsrfHandshake,
  };
  let timeoutId: any;

  const scheduledInterval = Number.parseInt(
    String(dataLayer?.dataValues?.configuration?.scheduled_interval ?? 10),
    10
  );
  const scheduledIntervalMs = scheduledInterval * 60 * 1000;

  const executeFetchAndStream = async () => {
    await fetchAndStreamData(
      streamer,
      dataLayer,
      cookieHeader,
      resolvedDependencies
    );
    timeoutId = setTimeout(executeFetchAndStream, scheduledIntervalMs);
  };

  streamer.registerCleanup(() => {
    clearTimeout(timeoutId);
  });

  await executeFetchAndStream();
}

async function handleRealTimeSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  }
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getCsrfHandshake,
  };
  const eventHandler = async (record: { datalayer_id?: string }) => {
    if (record?.datalayer_id === dataLayer.id) {
      await fetchAndStreamData(
        streamer,
        dataLayer,
        cookieHeader,
        resolvedDependencies
      );
    }
  };

  sharedEventEmitter.on('newNotification', eventHandler);

  streamer.registerCleanup(() => {
    sharedEventEmitter.off('newNotification', eventHandler);
  });

  await fetchAndStreamData(
    streamer,
    dataLayer,
    cookieHeader,
    resolvedDependencies
  );
}

async function handleLongLivedSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  }
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getCsrfHandshake,
  };
  const dataLayerType = dataLayer.type;

  let pingIntervalId: number;

  streamer.onClientDisconnect(() => {
    clearInterval(pingIntervalId);
    streamer.executeCleanup();
  });

  // Send a ping every 30 seconds to keep the connection alive
  pingIntervalId = setInterval(() => {
    streamer.write(sseFormat({ message: 'ping' }, 'heartbeat'));
  }, 30000) as unknown as number;

  switch (dataLayerType) {
    case DataLayerType.SCHEDULED:
      await handleScheduledSSE(
        streamer,
        dataLayer,
        cookieHeader,
        resolvedDependencies
      );
      break;
    case DataLayerType.REAL_TIME:
      await handleRealTimeSSE(
        streamer,
        dataLayer,
        cookieHeader,
        resolvedDependencies
      );
      break;
    default:
      break;
  }
}

export async function streamDataLayerData(
  dataLayerId: string,
  cookieHeader: string,
  streamer: Streamer,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  }
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getCsrfHandshake,
  };
  const wrappedStreamer = new StreamerWrapper(streamer);

  const { getDataFromDB: getDataFromDBImpl } = resolvedDependencies;
  const { dataLayer: dataLayerWithConfigs, error: dbError } =
    await getDataFromDBImpl(dataLayerId);

  if (dbError) {
    wrappedStreamer.write(sseFormat({ errors: [dbError.message] }, 'error'));
    wrappedStreamer.close();
    return;
  }

  if (!dataLayerWithConfigs?.datasource) {
    const errorMessage = `DataLayer with ID ${dataLayerId} has no associated DataSource.`;
    wrappedStreamer.write(sseFormat({ errors: [errorMessage] }, 'error'));
    wrappedStreamer.close();
    return;
  }

  const dataLayerType = dataLayerWithConfigs.type;

  switch (dataLayerType) {
    case DataLayerType.BASE:
    case DataLayerType.STATIC:
      await handleSingleEventSSE(
        wrappedStreamer,
        dataLayerWithConfigs,
        cookieHeader,
        resolvedDependencies
      );
      break;
    case DataLayerType.SCHEDULED:
    case DataLayerType.REAL_TIME:
      await handleLongLivedSSE(
        wrappedStreamer,
        dataLayerWithConfigs,
        cookieHeader,
        resolvedDependencies
      );
      break;
    default:
      wrappedStreamer.write(
        sseFormat(
          { errors: [`Unsupported DataLayer type for SSE: ${dataLayerType}`] },
          'error'
        )
      );
      wrappedStreamer.close();
      break;
  }
}
