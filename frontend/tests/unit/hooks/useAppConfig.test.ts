// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { renderHook, waitFor, act } from '@testing-library/react';
import {
  AppConfig,
  useAppConfig,
  configReducer,
  initialState,
} from '../../../src/hooks/useAppConfig';

const DEFAULT_API_BASE_URL = 'http://localhost:3000/api';
const mockValidConfigData: AppConfig = {
  apiBaseUrl: 'https://api.example.com/v1/prod',
};
const mockDefaultConfig: AppConfig = {
  apiBaseUrl: DEFAULT_API_BASE_URL,
};

const originalFetch = globalThis.fetch;

function createMockResponse(body: unknown, ok: boolean): Response {
  return { ok, json: async () => body } as Response;
}

jest.mock('../../../src/services/api', () => ({
  CustomError: class CustomError extends Error {
    constructor(
      message: string,
      public status: string,
    ) {
      super(message);
      this.name = 'CustomError';
    }
  },
}));

describe('useAppConfig', () => {
  beforeEach(() => {
    globalThis.fetch = jest.fn();
  });
  afterEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = originalFetch;
  });

  it('should start with loading true and null state', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue(createMockResponse({}, true));
    const { result } = renderHook(() => useAppConfig());

    expect(result.current.loading).toBe(true);
    expect(result.current.config).toBeNull();
    expect(result.current.error).toBeNull();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });

  it('should successfully fetch and set config', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue(
      createMockResponse(mockValidConfigData, true),
    );
    const { result } = renderHook(() => useAppConfig());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toEqual(mockValidConfigData);
      expect(result.current.error).toBeNull();
    });
  });

  it('should use default config if fetch returns non-ok response', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValue(createMockResponse({}, false));
    const { result } = renderHook(() => useAppConfig());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toEqual(mockDefaultConfig);
      expect(result.current.error).toBeNull();
    });
  });

  it('should use default config on network error', async () => {
    (globalThis.fetch as jest.Mock).mockRejectedValue(new TypeError('Failed to fetch'));
    const { result } = renderHook(() => useAppConfig());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toEqual(mockDefaultConfig);
      expect(result.current.error).toBeNull();
    });
  });

  it('should set error state if JSON is malformed', async () => {
    const syntaxError = new SyntaxError('Bad JSON');
    const mockResponse = { ok: true, json: () => Promise.reject(syntaxError) } as Response;
    (globalThis.fetch as jest.Mock).mockResolvedValue(mockResponse);
    const { result } = renderHook(() => useAppConfig());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toBeNull();
      expect(result.current.error).toEqual(syntaxError);
    });
  });

  it('should retry fetching on retry() call, then succeed', async () => {
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(createMockResponse({}, false));
    const { result } = renderHook(() => useAppConfig());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.config).toEqual(mockDefaultConfig);

    (globalThis.fetch as jest.Mock).mockResolvedValueOnce(
      createMockResponse(mockValidConfigData, true),
    );

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toEqual(mockValidConfigData);
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('should return current state for unknown action type', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const unknownAction = { type: 'UNKNOWN_ACTION' } as any;
    const newState = configReducer(initialState, unknownAction);
    expect(newState).toEqual(initialState);
  });

  it('should set error state if fetch rejects with a non-Error object', async () => {
    const nonErrorObject = 'Something unexpected happened';
    (globalThis.fetch as jest.Mock).mockRejectedValue(nonErrorObject);
    const { result } = renderHook(() => useAppConfig());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toBeNull();
      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe(String(nonErrorObject));
    });
  });

  it('should fetch from local config in development mode', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    const localMockConfig: AppConfig = {
      apiBaseUrl: 'http://localhost:3000/api',
      supportUrl: 'http://localhost/support',
    };

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(createMockResponse(localMockConfig, true))
      .mockResolvedValueOnce(createMockResponse(mockValidConfigData, true));

    const { result } = renderHook(() => useAppConfig());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toEqual(localMockConfig);
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('/setup.local.json'));

    process.env.NODE_ENV = originalEnv;
  });

  it('should fallback to main config if local config fails in development', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    (globalThis.fetch as jest.Mock)
      .mockResolvedValueOnce(createMockResponse({}, false))
      .mockResolvedValueOnce(createMockResponse(mockValidConfigData, true));

    const { result } = renderHook(() => useAppConfig());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.config).toEqual(mockValidConfigData);
    });

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);

    process.env.NODE_ENV = originalEnv;
  });
});
