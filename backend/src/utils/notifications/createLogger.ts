export interface ILogger {
  info(message: string): void;
  error(message: string, error?: unknown): void;
}

const getFormattedUTCTime = (): string => {
  const now = new Date();
  const hours = now.getUTCHours().toString().padStart(2, '0');
  const minutes = now.getUTCMinutes().toString().padStart(2, '0');
  const seconds = now.getUTCSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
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
