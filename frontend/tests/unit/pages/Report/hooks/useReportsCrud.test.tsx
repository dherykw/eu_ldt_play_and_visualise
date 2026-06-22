// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Paez
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { generatePath, MemoryRouter, useNavigate } from 'react-router-dom';
import { IFilter, IFilterOperator } from '../../../../../src/config/interfaces';
import { ApiServiceContext } from '../../../../../src/context/ApiServiceContext';
import { CRUD_STATE as CS } from '../../../../../src/crud/crudReducer';
import useList from '../../../../../src/hooks/useList';
import useMutate from '../../../../../src/hooks/useMutate';
import { ReportsFormData, ReportsModel } from '../../../../../src/models/reports.model';
import useReportsCrud from '../../../../../src/pages/Report/hooks/useReportsCrud';
import useFileDownload from '../../../../../src/hooks/useFileDownload';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: jest.fn(),
  generatePath: jest.fn(),
}));

jest.mock('../../../../../src/hooks/useList');
jest.mock('../../../../../src/hooks/useMutate');
jest.mock('../../../../../src/hooks/useFileDownload');

const mockUseList = useList as jest.MockedFunction<typeof useList>;
const mockUseMutate = useMutate as jest.MockedFunction<typeof useMutate>;
const mockUseFileDownload = useFileDownload as jest.MockedFunction<typeof useFileDownload>;
const mockNavigate = jest.fn();
const mockGeneratePath = generatePath as jest.MockedFunction<typeof generatePath>;

const MOCK_LAYERS = ['layer-1', 'layer-2'];
const MOCK_PLOTS = ['plot-1'];

const MOCK_FREQUENCY_FORM = {
  freqType: 'ONE_TIME' as const,
  startDate: null,
  endDate: null,
  time: null,
  daysOfWeek: [],
  monthDay: '',
  monthlyStrategy: 'SKIP' as const,
};

const MOCK_FREQUENCY_RRULE = 'DTSTART:19700101T000000Z\nRRULE:FREQ=DAILY;COUNT=1';

const MOCK_BASIC_REPORT: ReportsModel = {
  id: '1',
  name: 'Report 1',
  description: 'Test Description',
  map_id: 'map1',
  owner_id: 'user1',
  scope: 'PRIVATE',
  layers: MOCK_LAYERS,
  plots: MOCK_PLOTS,
  frecuency: 'ONE_TIME',
};

const createFormData = (overrides: Partial<ReportsFormData> = {}): ReportsFormData => ({
  name: 'Test Report',
  description: 'Test Description',
  scope: 'PRIVATE',
  layers: MOCK_LAYERS,
  plots: MOCK_PLOTS,
  frecuency: MOCK_FREQUENCY_FORM,
  ...overrides,
});

const createExpectedPayload = (overrides: Partial<ReportsFormData> = {}) => {
  const formData = createFormData(overrides);
  return {
    name: formData.name,
    description: formData.description,
    scope: formData.scope,
    layers: formData.layers,
    plots: formData.plots,
    frecuency: MOCK_FREQUENCY_RRULE,
  };
};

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
  const mockDownloadFile = jest.fn();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>
      <ApiServiceContext.Provider value={mockApiService as never}>
        {children}
      </ApiServiceContext.Provider>
    </MemoryRouter>
  );

  beforeEach(() => {
    jest.clearAllMocks();

    (useNavigate as jest.Mock).mockReturnValue(mockNavigate);

    mockGeneratePath.mockImplementation(
      (path: string, params?: { [x: string]: string | null | undefined }) => {
        if (!params) return path;
        return Object.entries(params).reduce(
          (acc, [key, value]) => (value == null ? acc : acc.replace(`:${key}`, value)),
          path,
        );
      },
    );

    mockUseFileDownload.mockReturnValue({
      downloadFile: mockDownloadFile,
    });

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
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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

    const formData = createFormData({ name: 'Custom Report Name' });
    act(() => {
      result.current.handlers.onFormChange(formData);
    });

    await waitFor(() => {
      expect(result.current.state.form).toEqual(formData);
    });
  });

  it('should handle onClosePanel action', async () => {
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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
    const validMapId = '550e8400-e29b-41d4-a716-446655440001';
    renderHook(() => useReportsCrud({ mapId: validMapId, domainKey: 'domains.reports' }), {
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
            value: validMapId,
          }),
        ]),
      }),
      expect.anything(),
    );
  });

  it('should return all required handlers', () => {
    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      {
        wrapper,
      },
    );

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

    mockCreate.mockResolvedValue({ id: 'new-id', name: 'New Report' });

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

    const formData = createFormData();

    act(() => {
      result.current.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(createExpectedPayload());
    });
  });

  it('should handle onSave for existing report (edit)', async () => {
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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

    const formData = createFormData({ name: 'Updated Report', description: 'Updated Description' });

    act(() => {
      result.current.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith(
        '1',
        createExpectedPayload({ name: 'Updated Report', description: 'Updated Description' }),
      );
    });
  });

  it('should handle onConfirmRemove and call delete', async () => {
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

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

    const formData = createFormData();

    act(() => {
      result.current.handlers.onSave(formData);
    });

    loadingState = true;
    rerender();

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(createExpectedPayload());
    });

    loadingState = false;
    rerender();

    await waitFor(() => {
      expect(result.current.activeSnackbars.length).toBeGreaterThan(0);
    });
  });

  it('should handle mutation error and show error notification', async () => {
    const mutationError = {
      code: '500',
      message: 'Creation failed',
      name: 'CreationError',
      category: 'server' as const,
    };

    mockUseList.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    let errorState: typeof mutationError | null = null;
    mockUseMutate.mockReturnValue({
      create: mockCreate,
      update: mockUpdate,
      remove: mockRemove,
      loading: false,
      get error() {
        return errorState;
      },
      data: null,
    });

    const { result, rerender } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      { wrapper },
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

    const formData = createFormData();

    act(() => {
      result.current.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.state.isMutating).toBe(true);
    });

    errorState = mutationError;
    rerender();

    await waitFor(() => {
      expect(result.current.activeSnackbars.length).toBeGreaterThan(0);
    });
  });

  it('should export report using state.current.map_id when no mapId in URL (All Reports view)', async () => {
    const reportId = 'report-456';
    const reportMapId = '660e8400-e29b-41d4-a716-446655440000';

    const mockReport: ReportsModel = {
      id: reportId,
      name: 'Test Report',
      map_id: reportMapId,
    } as ReportsModel;

    mockUseList.mockReturnValue({
      data: [mockReport],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: undefined, domainKey: 'domains.reports' }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onDetails(mockReport);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_VIEW);
      expect(result.current.state.current).toEqual(mockReport);
    });

    await act(async () => {
      await result.current.handlers.onExport(reportId);
    });

    expect(mockDownloadFile).toHaveBeenCalledWith(`/maps/${reportMapId}/reports/${reportId}/file`, {
      filename: `report-${reportId}.pdf`,
    });
  });

  it('should use report map for update operations', async () => {
    const mockReport: ReportsModel = {
      id: 'report1',
      name: 'Report 1',
      map_id: 'other-map',
      owner_id: 'user1',
      description: 'Test',
      scope: 'PRIVATE',
      layers: [],
      plots: [],
      frecuency: 'ONE_TIME',
    };

    const mockCurrentMapUpdate = jest.fn().mockResolvedValue({ ...mockReport, name: 'Updated' });
    let currentMapLoading = false;

    mockUseList.mockReturnValue({
      data: [mockReport],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    mockUseMutate.mockImplementation((_api, endpoint) => {
      if (endpoint === 'maps/other-map/reports') {
        return {
          create: jest.fn(),
          update: mockCurrentMapUpdate,
          remove: jest.fn(),
          loading: currentMapLoading,
          error: null,
          data: null,
        };
      }
      return {
        create: mockCreate,
        update: mockUpdate,
        remove: mockRemove,
        loading: false,
        error: null,
        data: null,
      };
    });

    const { result, rerender } = renderHook(
      () => useReportsCrud({ mapId: 'current-map', domainKey: 'domains.reports' }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.state.status).toBe(CS.LIST_VIEW));

    act(() => {
      result.current.handlers.onEdit(mockReport);
    });

    await waitFor(() => expect(result.current.state.status).toBe(CS.FORM_EDIT));

    const formData = createFormData({ name: 'Updated', description: 'Test' });

    act(() => {
      result.current.handlers.onFormChange(formData);
    });

    currentMapLoading = true;
    rerender();

    act(() => {
      result.current.handlers.onSave(formData);
    });

    await waitFor(() => expect(result.current.state.status).toBe(CS.SAVING_EDIT));

    currentMapLoading = false;
    rerender();

    await waitFor(
      () => {
        expect(mockCurrentMapUpdate).toHaveBeenCalled();
      },
      { timeout: 3000 },
    );
  });

  it('should handle onSwitchToEdit action', async () => {
    const mockData: ReportsModel[] = [MOCK_BASIC_REPORT];

    mockUseList.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map1', domainKey: 'domains.reports' }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onDetails(mockData[0]);
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_VIEW);
    });

    act(() => {
      result.current.handlers.onSwitchToEdit();
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.FORM_EDIT);
      expect(result.current.state.current).toEqual(mockData[0]);
    });
  });

  it('should navigate to instance history with mapId', async () => {
    const validMapId = '550e8400-e29b-41d4-a716-446655440001';
    const validReportId = '550e8400-e29b-41d4-a716-446655440002';

    const mockReport: ReportsModel = {
      id: validReportId,
      name: 'Test Report',
      map_id: validMapId,
    } as ReportsModel;

    mockUseList.mockReturnValue({
      data: [mockReport],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: validMapId, domainKey: 'domains.reports' }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onInstanceHistory(mockReport);
    });

    expect(mockNavigate).toHaveBeenCalledWith(
      `/maps_visualisation/${validMapId}/reports/${validReportId}/instances`,
    );
  });

  it('should not navigate when reportId is invalid', async () => {
    const validMapId = '550e8400-e29b-41d4-a716-446655440001';

    const mockReport: ReportsModel = {
      id: '../../../malicious',
      name: 'Test Report',
      map_id: validMapId,
    } as ReportsModel;

    mockUseList.mockReturnValue({
      data: [mockReport],
      loading: false,
      error: null,
      setTrigger: mockSetTrigger,
      getAll: mockGetAll,
    });

    const { result } = renderHook(
      () => useReportsCrud({ mapId: 'map-456', domainKey: 'domains.reports' }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.state.status).toBe(CS.LIST_VIEW);
    });

    act(() => {
      result.current.handlers.onInstanceHistory(mockReport);
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  describe('Security - Open Redirect Prevention', () => {
    it('should sanitize mapId with valid UUID on initialization', () => {
      const validMapId = '550e8400-e29b-41d4-a716-446655440000';

      renderHook(() => useReportsCrud({ mapId: validMapId, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, `maps/${validMapId}/reports`);
    });

    it('should sanitize mapId and reject malicious URL in navigation', async () => {
      const maliciousMapId = 'https://malicious.com';

      const { result } = renderHook(
        () => useReportsCrud({ mapId: maliciousMapId, domainKey: 'domains.reports' }),
        { wrapper },
      );

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps/undefined/reports');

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

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps/undefined/reports');
    });

    it('should reject invalid alphanumeric mapId', () => {
      const invalidMapId = 'map-123_abc';

      renderHook(() => useReportsCrud({ mapId: invalidMapId, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps/undefined/reports');
    });

    it('should handle undefined mapId safely', () => {
      renderHook(() => useReportsCrud({ mapId: undefined, domainKey: 'domains.reports' }), {
        wrapper,
      });

      expect(mockUseMutate).toHaveBeenCalledWith(mockApiService, 'maps/undefined/reports');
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

    it('should throw error when generated path does not start with slash', async () => {
      const validMapId = '550e8400-e29b-41d4-a716-446655440000';
      const validReportId = '550e8400-e29b-41d4-a716-446655440001';

      const mockReport: ReportsModel = {
        id: validReportId,
        name: 'Test Report',
        map_id: validMapId,
      } as ReportsModel;

      mockUseList.mockReturnValue({
        data: [mockReport],
        loading: false,
        error: null,
        setTrigger: mockSetTrigger,
        getAll: mockGetAll,
      });

      const { result } = renderHook(
        () => useReportsCrud({ mapId: validMapId, domainKey: 'domains.reports' }),
        { wrapper },
      );

      await waitFor(() => {
        expect(result.current.state.status).toBe(CS.LIST_VIEW);
      });

      mockGeneratePath.mockReturnValueOnce('javascript:alert(1)');

      expect(() => {
        act(() => {
          result.current.handlers.onInstanceHistory(mockReport);
        });
      }).toThrow('Invalid navigation path');

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('should navigate using INSTANCES_ALL route when mapId is undefined', async () => {
      const validReportId = '550e8400-e29b-41d4-a716-446655440001';

      const mockReport: ReportsModel = {
        id: validReportId,
        name: 'Test Report',
        map_id: 'some-map-id',
      } as ReportsModel;

      mockUseList.mockReturnValue({
        data: [mockReport],
        loading: false,
        error: null,
        setTrigger: mockSetTrigger,
        getAll: mockGetAll,
      });

      const { result } = renderHook(
        () => useReportsCrud({ mapId: undefined, domainKey: 'domains.reports' }),
        { wrapper },
      );

      await waitFor(() => {
        expect(result.current.state.status).toBe(CS.LIST_VIEW);
      });

      act(() => {
        result.current.handlers.onInstanceHistory(mockReport);
      });

      expect(mockNavigate).toHaveBeenCalledWith(`/reports/${validReportId}/instances`);
    });

    it('should throw error when INSTANCES_ALL path does not start with slash', async () => {
      const validReportId = '550e8400-e29b-41d4-a716-446655440001';

      const mockReport: ReportsModel = {
        id: validReportId,
        name: 'Test Report',
        map_id: 'some-map-id',
      } as ReportsModel;

      mockUseList.mockReturnValue({
        data: [mockReport],
        loading: false,
        error: null,
        setTrigger: mockSetTrigger,
        getAll: mockGetAll,
      });

      const { result } = renderHook(
        () => useReportsCrud({ mapId: undefined, domainKey: 'domains.reports' }),
        { wrapper },
      );

      await waitFor(() => {
        expect(result.current.state.status).toBe(CS.LIST_VIEW);
      });

      mockGeneratePath.mockReturnValueOnce('https://malicious.com/path');

      expect(() => {
        act(() => {
          result.current.handlers.onInstanceHistory(mockReport);
        });
      }).toThrow('Invalid navigation path');

      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});
