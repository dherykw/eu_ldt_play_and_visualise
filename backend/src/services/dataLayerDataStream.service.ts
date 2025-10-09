import { DataLayerDataType, DataLayerType } from '../types/dataLayer.types.js';
import {
  getDataFromDB,
  getAPIAuthInfo,
  getDataFromAPI,
  fetchDataLayerData,
  IGetDataFromDB,
  IGetAPIAuthInfo,
  IGetDataFromAPI,
  ICsrfHandshake,
  DataLayerWithAssociations,
  getCsrfHandshake,
} from './dataLayerData.service.js';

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

async function handleSingleEventSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  } = { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getCsrfHandshake }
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
  } finally {
    streamer.close();
  }
}

const SCHEDULED_SSE_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes

async function handleScheduledSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  } = { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getCsrfHandshake }
): Promise<void> {
  let timeoutId: any;

  const executeFetchAndStream = async () => {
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
    } finally {
      timeoutId = setTimeout(executeFetchAndStream, SCHEDULED_SSE_INTERVAL_MS);
    }
  };

  streamer.registerCleanup(() => {
    clearTimeout(timeoutId);
  });

  await executeFetchAndStream();
}

async function handleScenarioSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  // eslint-disable-next-line no-unused-vars
  dependencies: {
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  } = { getAPIAuthInfo, getDataFromAPI, getCsrfHandshake }
): Promise<void> {
  streamer.write(
    sseFormat({ errors: ['Scenario SSE is not yet implemented.'] }, 'error')
  );
  streamer.close();

  streamer.registerCleanup(() => {
    // Placeholder cleanup for Scenario SSE executed.
  });
}

async function handleRealTimeSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  // eslint-disable-next-line no-unused-vars
  dependencies: {
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  } = { getAPIAuthInfo, getDataFromAPI, getCsrfHandshake }
): Promise<void> {
  streamer.write(
    sseFormat({ errors: ['Real-Time SSE is not yet implemented.'] }, 'error')
  );
  streamer.close();

  streamer.registerCleanup(() => {
    // Placeholder cleanup for Real-Time SSE executed.
  });
}

async function handleLongLivedSSE(
  streamer: Streamer,
  dataLayer: DataLayerWithAssociations,
  cookieHeader?: string,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  } = { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getCsrfHandshake }
): Promise<void> {
  const dataLayerType = dataLayer.type;

  streamer.onClientDisconnect(() => {
    streamer.executeCleanup();
  });

  switch (dataLayerType) {
    case DataLayerType.SCHEDULED:
      await handleScheduledSSE(streamer, dataLayer, cookieHeader, dependencies);
      break;
    case DataLayerType.SCENARIO:
      await handleScenarioSSE(streamer, dataLayer, cookieHeader, dependencies);
      break;
    case DataLayerType.REAL_TIME:
      await handleRealTimeSSE(streamer, dataLayer, cookieHeader, dependencies);
      break;
    default:
      break;
  }
}

export async function streamDataLayerData(
  dataLayerId: string,
  cookieHeader: string,
  streamer: Streamer,
  dependencies: {
    getDataFromDB: IGetDataFromDB;
    getAPIAuthInfo: IGetAPIAuthInfo;
    getDataFromAPI: IGetDataFromAPI;
    getCsrfHandshake: ICsrfHandshake;
  } = { getDataFromDB, getAPIAuthInfo, getDataFromAPI, getCsrfHandshake }
): Promise<void> {
  const wrappedStreamer = new StreamerWrapper(streamer);

  const { getDataFromDB: getDataFromDBImpl } = dependencies;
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
        dependencies
      );
      break;
    case DataLayerType.SCHEDULED:
    case DataLayerType.SCENARIO:
    case DataLayerType.REAL_TIME:
      await handleLongLivedSSE(
        wrappedStreamer,
        dataLayerWithConfigs,
        cookieHeader,
        dependencies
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
