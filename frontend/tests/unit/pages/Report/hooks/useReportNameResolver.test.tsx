// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { useReportNameResolver } from '../../../../../src/pages/Report/hooks/useReportNameResolver';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import useList from '../../../../../src/hooks/useList';

jest.mock('../../../../../src/hooks/useList');

const mockUseList = useList as jest.MockedFunction<typeof useList>;

describe('useReportNameResolver', () => {
  const mockApiService = {
    request: jest.fn(),
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    getAll: jest.fn(),
  };

  const mockSetTrigger = jest.fn();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <ApiServiceContext.Provider value={mockApiService as never}>
      {children}
    </ApiServiceContext.Provider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });
  });

  it('should return empty report name when mapId is undefined', async () => {
    const { result } = renderHook(() => useReportNameResolver(undefined, 'report1'), { wrapper });

    await waitFor(() => {
      expect(result.current.reportName).toBe('');
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockSetTrigger).not.toHaveBeenCalled();
  });

  it('should return empty report name when reportId is undefined', async () => {
    mockUseList.mockReturnValue({
      data: [
        { id: 'report1', name: 'Report 1' },
        { id: 'report2', name: 'Report 2' },
      ] as never[],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });

    const { result } = renderHook(() => useReportNameResolver('map1', undefined), { wrapper });

    await waitFor(() => {
      expect(result.current.reportName).toBe('');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should set trigger when mapId is provided', async () => {
    renderHook(() => useReportNameResolver('map1', 'report1'), { wrapper });

    await waitFor(() => {
      expect(mockSetTrigger).toHaveBeenCalled();
    });
  });

  it('should resolve report name successfully', async () => {
    const mockReportsData = [
      { id: 'report1', name: 'Report 1' },
      { id: 'report2', name: 'Report 2' },
    ];

    mockUseList.mockReturnValue({
      data: mockReportsData as never[],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });

    const { result } = renderHook(() => useReportNameResolver('map1', 'report1'), { wrapper });

    await waitFor(() => {
      expect(result.current.reportName).toBe('Report 1');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should return empty string when report not found', async () => {
    const mockReportsData = [
      { id: 'report1', name: 'Report 1' },
      { id: 'report2', name: 'Report 2' },
    ];

    mockUseList.mockReturnValue({
      data: mockReportsData as never[],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });

    const { result } = renderHook(() => useReportNameResolver('map1', 'report3'), { wrapper });

    await waitFor(() => {
      expect(result.current.reportName).toBe('');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should show loading state while data is being fetched', () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: true,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });

    const { result } = renderHook(() => useReportNameResolver('map1', 'report1'), { wrapper });

    expect(result.current.isLoading).toBe(true);
  });

  it('should return empty string when reportsData is empty', async () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });

    const { result } = renderHook(() => useReportNameResolver('map1', 'report1'), { wrapper });

    await waitFor(() => {
      expect(result.current.reportName).toBe('');
      expect(result.current.isLoading).toBe(false);
    });
  });

  it('should update report name when reportId changes', async () => {
    const mockReportsData = [
      { id: 'report1', name: 'Report 1' },
      { id: 'report2', name: 'Report 2' },
    ];

    mockUseList.mockReturnValue({
      data: mockReportsData as never[],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: jest.fn(),
    });

    const { result, rerender } = renderHook(
      ({ mapId, reportId }) => useReportNameResolver(mapId, reportId),
      {
        wrapper,
        initialProps: { mapId: 'map1', reportId: 'report1' },
      },
    );

    await waitFor(() => {
      expect(result.current.reportName).toBe('Report 1');
    });

    rerender({ mapId: 'map1', reportId: 'report2' });

    await waitFor(() => {
      expect(result.current.reportName).toBe('Report 2');
    });
  });
});
