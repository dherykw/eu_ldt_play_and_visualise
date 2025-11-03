// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export interface ILogger {
  info(message: string): void;
  error(message: string, error?: unknown): void;
}

const getFormattedUTCTime = (): string => {
  const now = new Date();
  return now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'UTC',
  });
};

export const createLogger = (consoleInstance: Console = console): ILogger => ({
  info: (message: string): void => {
    const time = getFormattedUTCTime();
    consoleInstance.log(`[${time}] INFO: ${message}`);
  },
  error: (message: string, error?: unknown): void => {
    const time = getFormattedUTCTime();
    consoleInstance.error(`[${time}] ERROR: ${message}`, error ?? '');
  },
});
