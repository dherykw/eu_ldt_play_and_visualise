// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataLayerDataType, DataLayerType } from '../types/dataLayer.types.js';
import {
  getDataFromDB,
  getDataFromAPI,
  fetchDataLayerData,
} from './dataLayerData.service.js';
import {
  IGetDataFromDB,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  DataLayerWithAssociations,
} from '../utils/dataLayerData/interfaces.js';
import { sharedEventEmitter } from '../utils/notifications/sharedEventEmitter.js';
import { getAPIAuthInfo } from '../utils/dataLayerData/getAPIAuthInfo.js';
import {
  getUCSToken,
  IGetUCSToken,
} from '../utils/dataLayerData/getUCSToken.js';

export interface Streamer {
  write: (formattedData: object) => void;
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

  write(formattedData: object): void {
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

export function sseFormat(data: unknown, id?: string): object {
  if (id) {
    return { id, data: JSON.stringify(data) };
  }
  return { data: JSON.stringify(data) };
}

async function fetchAndStreamData(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type?: DataLayerDataType,
  bid?: string
): Promise<void> {
  const allErrors: string[] = [];
  try {
    const dataType = type ?? (dataLayer.type === DataLayerType.BASE
      ? DataLayerDataType.BASE
      : DataLayerDataType.GEO);
    const { data, properties, errors, attribution, batch: batchResponse } = await fetchDataLayerData(
      dataLayer.id,
      dependencies,
      dataType,
      bid
    );
    allErrors.push(...errors);

    if (allErrors.length > 0) {
      streamer.write(sseFormat({ errors: allErrors }, 'error'));
    } else {
      streamer.write(sseFormat({ data, properties, attribution, batch: batchResponse?.batch ?? null }));
    }
  } catch (error: any) {
    allErrors.push(`An unexpected error occurred: ${error.message}`);
    streamer.write(sseFormat({ errors: allErrors }, 'error'));
  }
}

async function handleSingleEventSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type?: DataLayerDataType,
  bid?: string
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getUCSToken,
  };
  await fetchAndStreamData(streamer, dataLayer, resolvedDependencies, type, bid);
  streamer.write(sseFormat({ message: 'done' }));
  streamer.close();
}

async function handleScheduledSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type?: DataLayerDataType,
  bid?: string
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getUCSToken,
  };
  let timeoutId: any;

  const scheduledInterval = Number.parseInt(
    String(dataLayer?.dataValues?.configuration?.scheduled_interval ?? 10),
    10
  );
  const scheduledIntervalMs = scheduledInterval * 60 * 1000;

  const executeFetchAndStream = async () => {
    await fetchAndStreamData(streamer, dataLayer, resolvedDependencies, type, bid);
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
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type?: DataLayerDataType,
  bid?: string
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getUCSToken,
  };
  const eventHandler = async (record: { datalayer_id?: string }) => {
    if (record?.datalayer_id === dataLayer.id) {
      await fetchAndStreamData(streamer, dataLayer, resolvedDependencies, type, bid);
    }
  };

  sharedEventEmitter.on('newNotification', eventHandler);

  streamer.registerCleanup(() => {
    sharedEventEmitter.off('newNotification', eventHandler);
  });

  await fetchAndStreamData(streamer, dataLayer, resolvedDependencies, type, bid);
}

async function handleLongLivedSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type?: DataLayerDataType,
  bid?: string
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getUCSToken,
  };

  const dataLayerType = dataLayer.type;

  let pingIntervalMs = Number(process.env.SSE_PING_INTERVAL);
  if (
    Number.isNaN(pingIntervalMs) ||
    pingIntervalMs <= 1000 ||
    !pingIntervalMs
  ) {
    pingIntervalMs = 15000;
  }

  const pingIntervalId = setInterval(() => {
    streamer.write(sseFormat({ event: 'ping' }));
  }, pingIntervalMs);

  streamer.registerCleanup(() => {
    clearInterval(pingIntervalId);
  });

  streamer.onClientDisconnect(() => {
    streamer.executeCleanup();
  });

  switch (dataLayerType) {
    case DataLayerType.SCHEDULED:
      await handleScheduledSSE(streamer, dataLayer, resolvedDependencies, type, bid);
      break;
    case DataLayerType.REAL_TIME:
      await handleRealTimeSSE(streamer, dataLayer, resolvedDependencies, type, bid);
      break;
    default:
      break;
  }
}

export async function streamDataLayerData(
  dataLayerId: string,
  streamer: Streamer,
  dependencies?: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getUCSToken: IGetUCSToken;
  },
  type?: DataLayerDataType,
  bid?: string
): Promise<void> {
  const resolvedDependencies = dependencies ?? {
    getDataFromDB,
    getAPIAuthInfo,
    getDataFromAPI,
    getUCSToken,
  };
  const wrappedStreamer = new StreamerWrapper(streamer);

  const { getDataFromDB: getDataFromDBImpl } = resolvedDependencies;
  const { dataLayer: dataLayerWithConfigs, error: dbError } =
    await getDataFromDBImpl(dataLayerId);

  if (dbError) {
    wrappedStreamer.write(sseFormat({ errors: [dbError.message] }, 'data'));
    wrappedStreamer.close();
    return;
  }

  if (!dataLayerWithConfigs?.datasource) {
    const errorMessage = `DataLayer with ID ${dataLayerId} has no associated DataSource.`;
    wrappedStreamer.write(sseFormat({ errors: [errorMessage] }, 'data'));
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
        resolvedDependencies,
        type,
        bid
      );
      break;
    case DataLayerType.SCHEDULED:
    case DataLayerType.REAL_TIME:
      await handleLongLivedSSE(
        wrappedStreamer,
        dataLayerWithConfigs,
        resolvedDependencies,
        type,
        bid
      );
      break;
    default:
      wrappedStreamer.write(
        sseFormat(
          { errors: [`Unsupported DataLayer type for SSE: ${dataLayerType}`] },
          'data'
        )
      );
      wrappedStreamer.close();
      break;
  }
}
