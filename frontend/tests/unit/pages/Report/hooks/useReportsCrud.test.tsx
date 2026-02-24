// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import { renderHook, waitFor, act } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import useReportsCrud from '../../../../../src/pages/Report/hooks/useReportsCrud';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import useList from '../../../../../src/hooks/useList';
import useMutate from '../../../../../src/hooks/useMutate';
import { CRUD_STATE as CS } from '../../../../../src/crud/crudReducer';
import { ReportsModel, ReportsFormData } from '../../../../../src/models/reports.model';
import { IFilter, IFilterOperator } from '../../../../../src/config/interfaces';

jest.mock('../../../../../src/hooks/useList');
jest.mock('../../../../../src/hooks/useMutate');

const mockUseList = useList as jest.MockedFunction<typeof useList>;
const mockUseMutate = useMutate as jest.MockedFunction<typeof useMutate>;

describe('useReportsCrud', () => {
  const mockApiService = {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    getAll: jest.fn(),
  };

  const mockSetTrigger = jest.fn();
  const mockGetAll = jest.fn();
  const mockCreate = jest.fn();
  const mockUpdate = jest.fn();
  const mockRemove = jest.fn();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>
      <ApiServiceContext.Provider value={mockApiService as never}>
        {children}
      </ApiServiceContext.Provider>
    </MemoryRouter>
  );

  beforeEach(() => {
    jest.clearAllMocks();

    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    mockUseMutate.mockReturnValue({
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      loading: false,
      error: null,
      data: null,
    });
  });

  it('should initialize with correct default values', async () => {
    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.items).toEqual([]);
    });
    expect(result.current.currentFilters).toEqual([]);
    expect(result.current.showFilters).toBe(false);
  });

  it('should call setTrigger on mount', () => {
    renderHook(() => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }), { wrapper });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should update state to LIST_VIEW when data is loaded', async () => {
    const mockData: ReportsModel[] = [
      { id: '1', name: 'Report 1' } as ReportsModel,
      { id: '2', name: 'Report 2' } as ReportsModel,
    ];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    expect(result.current.state.items).toEqual(mockData);
  });

  it('should update state to EMPTY_VIEW when no data is loaded', async () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.EMPTY_VIEW);
    });
  });

  it('should handle onNew action', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onNew();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_NEW);
    });
  });

  it('should handle onEdit action', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onEdit(mockData[0]);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_EDIT);
      expect(result.current.state.current).toEqual(mockData[0]);
    });
  });

  it('should handle onFormChange action', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onNew();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_NEW);
    });

    const formData = { name: 'New Report' } as ReportsFormData;
    act(() => {
      result.current.handlers.onFormChange(formData);
    });

    await waitFor(() => {
      expect(result.current.state.form).toEqual(formData);
    });
  });

  it('should handle onClosePanel action', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onNew();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_NEW);
    });

    act(() => {
      result.current.handlers.onClosePanel();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });
  });

  it('should handle onRemove action', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onRemove(mockData[0]);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.CONFIRM_DEL);
      expect(result.current.state.targetId).toBe('1');
    });
  });

  it('should handle onCancelRemove action', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onRemove(mockData[0]);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.CONFIRM_DEL);
    });

    act(() => {
      result.current.handlers.onCancelRemove();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });
  });

  it('should handle onToggleFilters action', async () => {
    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    expect(result.current.showFilters).toBe(false);

    act(() => {
      result.current.handlers.onToggleFilters();
    });

    await waitFor(() => {
      expect(result.current.showFilters).toBe(true);
    });

    act(() => {
      result.current.handlers.onToggleFilters();
    });

    await waitFor(() => {
      expect(result.current.showFilters).toBe(false);
    });
  });

  it('should handle onFiltersChange action', async () => {
    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    const filters: IFilter[] = [{ field: 'name', op: IFilterOperator.LK, value: 'test' }];

    act(() => {
      result.current.handlers.onFiltersChange(filters);
    });

    await waitFor(() => {
      expect(result.current.currentFilters).toEqual(filters);
    });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should handle LOAD_ERROR state', async () => {
    const mockError = {
      code: '500',
      message: 'Server Error',
      name: 'ServerError',
      category: 'server' as const,
    };

    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: mockError,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LOAD_ERROR);
    });

    expect(result.current.listHookError).toEqual(mockError);
  });

  it('should include mapId filter in useList call', () => {
    renderHook(() => useReportsCrud({ mapId: 'map123', domainKey: 'domains.reports' }), {
      wrapper,
    });

    expect(mockUseList).toHaveBeenCalledWith(
      mockApiService,
      'reports',
      expect.objectContaining({
        filters: expect.arrayContaining([
          expect.objectContaining({
            field: 'map_id',
            op: 'eq',
            value: 'map123',
          }),
        ]),
      }),
    );
  });

  it('should return all required handlers', () => {
    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    expect(result.current.handlers).toHaveProperty('onToggleFilters');
    expect(result.current.handlers).toHaveProperty('onFiltersChange');
    expect(result.current.handlers).toHaveProperty('onNew');
    expect(result.current.handlers).toHaveProperty('onEdit');
    expect(result.current.handlers).toHaveProperty('onSave');
    expect(result.current.handlers).toHaveProperty('onFormChange');
    expect(result.current.handlers).toHaveProperty('onClosePanel');
    expect(result.current.handlers).toHaveProperty('onRemove');
    expect(result.current.handlers).toHaveProperty('onConfirmRemove');
    expect(result.current.handlers).toHaveProperty('onCancelRemove');
  });

  it('should handle onSave for new report (create)', async () => {
    const mockData: ReportsModel[] = [];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    mockUseMutate.mockReturnValue({
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      loading: false,
      error: null,
      data: null,
    });

    mockCreate.mockResolvedValue({ id: 'new-id', name: 'New Report' } as ReportsModel);

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.handlers.onNew();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_NEW);
    });

    const formData: ReportsFormData = {
      name: 'New Report',
      description: 'Description',
      scope: 'PRIVATE',
      layers: [],
      plots: [],
      frecuency: {
        freqType: 'ONE_TIME' as const,
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    };

    act(() => {
      result.current.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        name: 'New Report',
        description: 'Description',
        scope: 'PRIVATE',
        layers: [],
        plots: [],
        frecuency: 'DTSTART:19700101T000000Z\nRRULE:FREQ=DAILY;COUNT=1',
      });
    });
  });

  it('should handle onSave for existing report (edit)', async () => {
    const mockData: ReportsModel[] = [
      {
        id: '1',
        name: 'Report 1',
        description: 'Description',
        map_id: 'map1',
        owner_id: 'user1',
        scope: 'PRIVATE',
        layers: [],
        plots: [],
        frecuency: 'ONE_TIME',
      } as ReportsModel,
    ];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    mockUseMutate.mockReturnValue({
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      loading: false,
      error: null,
      data: null,
    });

    mockUpdate.mockResolvedValue({ ...mockData[0], name: 'Updated Report' });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onEdit(mockData[0]);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_EDIT);
    });

    const formData: ReportsFormData = {
      name: 'Updated Report',
      description: 'Updated Description',
      scope: 'PRIVATE',
      layers: [],
      plots: [],
      frecuency: {
        freqType: 'ONE_TIME' as const,
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    };

    act(() => {
      result.current.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('1', {
        name: 'Updated Report',
        description: 'Updated Description',
        scope: 'PRIVATE',
        layers: [],
        plots: [],
        frecuency: 'DTSTART:19700101T000000Z\nRRULE:FREQ=DAILY;COUNT=1',
      });
    });
  });

  it('should handle onConfirmRemove and call delete', async () => {
    const mockData: ReportsModel[] = [{ id: '1', name: 'Report 1' } as ReportsModel];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    mockUseMutate.mockReturnValue({
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      loading: false,
      error: null,
      data: null,
    });

    mockRemove.mockResolvedValue(undefined);

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onRemove(mockData[0]);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.CONFIRM_DEL);
    });

    act(() => {
      result.current.handlers.onConfirmRemove();
    });

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith('1');
    });
  });

  it('should handle successful create and show notification', async () => {
    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    let loadingState = true;
    mockUseMutate.mockReturnValue({
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      get loading() {
        return loadingState;
      },
      error: null,
      data: null,
    });

    mockCreate.mockImplementation(async () => {
      loadingState = false;
      return { id: 'new-id', name: 'New Report' } as ReportsModel;
    });

    const { result, rerender } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.handlers.onNew();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_NEW);
    });

    const formData: ReportsFormData = {
      name: 'New Report',
      description: 'Description',
      scope: 'PRIVATE',
      layers: [],
      plots: [],
      frecuency: {
        freqType: 'ONE_TIME' as const,
        startDate: null,
        endDate: null,
        time: null,
        daysOfWeek: [],
        monthDay: '',
        monthlyStrategy: 'SKIP',
      },
    };

    act(() => {
      result.current.handlers.onSave(formData);
    });

    loadingState = true;
    rerender();

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith({
        name: 'New Report',
        description: 'Description',
        scope: 'PRIVATE',
        layers: [],
        plots: [],
        frecuency: 'DTSTART:19700101T000000Z\nRRULE:FREQ=DAILY;COUNT=1',
      });
    });

    loadingState = false;
    rerender();

    await waitFor(() => {
      expect(result.current.activeSnackbars.length).toBeGreaterThan(0);
    });
  });

  describe('Security - Open Redirect Prevention (Snyk CWE-601)', () => {
    it('should sanitize mapId with valid UUID on initialization', () => {
      const validMapId = '550e8400-e29b-41d4-a716-446655440000';

      renderHook(() => useReportsCrud({ mapId: validMapId, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, `maps/${validMapId}/reports`);
    });

    it('should sanitize mapId and reject malicious URL in navigation', async () => {
      const maliciousMapId = 'http://malicious.com';

      const { result } = renderHook(
        () => useReportsCrud({ mapId: maliciousMapId, domainKey: 'domains.reports' }),
        { wrapper },
      );

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps//reports');

      const mockRecord = { id: 'valid-report-id' } as ReportsModel;

      await act(async () => {
        result.current.handlers.onInstanceHistory(mockRecord);
      });
    });

    it('should sanitize mapId and reject path traversal attempts', () => {
      const traversalMapId = '../../../etc/passwd';

      renderHook(() => useReportsCrud({ mapId: traversalMapId, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps//reports');
    });

    it('should allow valid alphanumeric mapId', () => {
      const validMapId = 'map-123_abc';

      renderHook(() => useReportsCrud({ mapId: validMapId, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, `maps/${validMapId}/reports`);
    });

    it('should handle undefined mapId safely', () => {
      renderHook(() => useReportsCrud({ mapId: undefined, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps//reports');
    });

    it('should prevent export with malicious mapId', async () => {
      const maliciousMapId = 'javascript://alert(1)';

      const { result } = renderHook(
        () => useReportsCrud({ mapId: maliciousMapId, domainKey: 'domains.reports' }),
        { wrapper },
      );

      await act(async () => {
        await result.current.handlers.onExport('report-123');
      });
    });
  });
});
