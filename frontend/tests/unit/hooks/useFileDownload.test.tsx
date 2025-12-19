// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import useFileDownload from '../../../src/hooks/useFileDownload';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';

describe('useFileDownload', () => {
  const mockApiService = {
    request: jest.fn(),
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    getAll: jest.fn(),
  };

  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiServiceContext.Provider value={mockApiService as never}>
      {children}
    </ApiServiceContext.Provider>
  );

  let mockCreateElement: jest.SpyInstance;
  let mockCreateObjectURL: jest.SpyInstance;
  let mockRevokeObjectURL: jest.SpyInstance;
  let mockLink: {
    href: string;
    setAttribute: jest.Mock;
    click: jest.Mock;
    remove: jest.Mock;
  };
  let mockDocumentFragment: {
    appendChild: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockLink = {
      href: '',
      setAttribute: jest.fn(),
      click: jest.fn(),
      remove: jest.fn(),
    };

    mockDocumentFragment = {
      appendChild: jest.fn(),
    };

    const originalCreateElement = document.createElement.bind(document);
    mockCreateElement = jest
      .spyOn(document, 'createElement')
      .mockImplementation((tagName: string) => {
        if (tagName === 'a') {
          return mockLink as unknown as HTMLAnchorElement;
        }
        return originalCreateElement(tagName);
      });

    jest
      .spyOn(document, 'createDocumentFragment')
      .mockReturnValue(mockDocumentFragment as unknown as DocumentFragment);

    Object.defineProperty(globalThis, 'URL', {
      writable: true,
      configurable: true,
      value: {
        createObjectURL: jest.fn().mockReturnValue('blob:mock-url'),
        revokeObjectURL: jest.fn(),
      },
    });

    mockCreateObjectURL = globalThis.URL.createObjectURL as jest.Mock;
    mockRevokeObjectURL = globalThis.URL.revokeObjectURL as jest.Mock;
  });

  afterEach(() => {
    mockCreateElement.mockRestore();
    jest.restoreAllMocks();
  });

  it('should download file successfully with default filename', async () => {
    const mockBlob = new Blob(['test data'], { type: 'application/pdf' });
    mockApiService.request.mockResolvedValue(mockBlob);

    const { result } = renderHook(() => useFileDownload(), { wrapper });

    await waitFor(async () => {
      await result.current.downloadFile('/api/download');
    });

    expect(mockApiService.request).toHaveBeenCalledWith('/api/download', 'GET', {
      responseFormat: 'blob',
    });
    expect(mockCreateObjectURL).toHaveBeenCalledWith(mockBlob);
    expect(mockLink.href).toBe('blob:mock-url');
    expect(mockLink.setAttribute).toHaveBeenCalledWith('download', 'download.pdf');
    expect(mockDocumentFragment.appendChild).toHaveBeenCalledWith(mockLink);
    expect(mockLink.click).toHaveBeenCalled();
    expect(mockLink.remove).toHaveBeenCalled();
    expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('should download file with custom filename', async () => {
    const mockBlob = new Blob(['test data'], { type: 'application/pdf' });
    mockApiService.request.mockResolvedValue(mockBlob);

    const { result } = renderHook(() => useFileDownload(), { wrapper });

    await waitFor(async () => {
      await result.current.downloadFile('/api/download', { filename: 'custom-report.pdf' });
    });

    expect(mockLink.setAttribute).toHaveBeenCalledWith('download', 'custom-report.pdf');
  });

  it('should call onSuccess callback after successful download', async () => {
    const mockBlob = new Blob(['test data'], { type: 'application/pdf' });
    mockApiService.request.mockResolvedValue(mockBlob);
    const onSuccess = jest.fn();

    const { result } = renderHook(() => useFileDownload(), { wrapper });

    await waitFor(async () => {
      await result.current.downloadFile('/api/download', { onSuccess });
    });

    expect(onSuccess).toHaveBeenCalled();
  });

  it('should call onError callback when download fails', async () => {
    const error = new Error('Download failed');
    mockApiService.request.mockRejectedValue(error);
    const onError = jest.fn();

    const { result } = renderHook(() => useFileDownload(), { wrapper });

    await waitFor(async () => {
      await result.current.downloadFile('/api/download', { onError });
    });

    expect(onError).toHaveBeenCalledWith(error);
  });

  it('should throw error when download fails and no onError callback is provided', async () => {
    const error = new Error('Download failed');
    mockApiService.request.mockRejectedValue(error);

    const { result } = renderHook(() => useFileDownload(), { wrapper });

    await expect(result.current.downloadFile('/api/download')).rejects.toThrow('Download failed');
  });

  it('should cleanup resources even when download fails', async () => {
    const mockBlob = new Blob(['test data'], { type: 'application/pdf' });
    mockApiService.request.mockResolvedValue(mockBlob);
    const onError = jest.fn();
    mockLink.click.mockImplementation(() => {
      throw new Error('Click failed');
    });

    const { result } = renderHook(() => useFileDownload(), { wrapper });

    await waitFor(async () => {
      await result.current.downloadFile('/api/download', { onError });
    });

    expect(onError).toHaveBeenCalled();
  });
});
