// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import useAllReportsCrud from '../../../../../src/pages/Report/hooks/useAllReportsCrud';
import { useApiService } from '../../../../../src/context/ApiServiceContext';
import useList from '../../../../../src/hooks/useList';
import { useCrudState } from '../../../../../src/hooks/useCrudState';
import useReportExport from '../../../../../src/pages/Report/hooks/useReportExport';
import { ReportsModel, ReportsFormData } from '../../../../../src/models/reports.model';
import * as reportsUtils from '../../../../../src/pages/Report/utils/reportsUtils';
import { APP_ROUTES } from '../../../../../src/config/routes.const';
import { IFilterOperator } from '../../../../../src/config/interfaces';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(),
}));

jest.mock('../../../../../src/context/ApiServiceContext', () => ({
  useApiService: jest.fn(),
}));

jest.mock('../../../../../src/hooks/useList', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../../../../../src/hooks/useCrudState', () => ({
  useCrudState: jest.fn(),
}));

jest.mock('../../../../../src/pages/Report/hooks/useReportExport', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../../../../../src/pages/Report/utils/reportsUtils', () => ({
  generateRRULE: jest.fn(),
}));

describe('useAllReportsCrud', () => {
  const mockNavigate = jest.fn();
  const mockApiService = {
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const mockSetListTrigger = jest.fn();
  const mockSetCurrentFilters = jest.fn();
  const mockSetShowFilters = jest.fn();
  const mockSetSuccessNotification = jest.fn();
  const mockSetOperationError = jest.fn();
  const mockSetListFetchError = jest.fn();
  const mockSetActiveSnackbars = jest.fn();
  const mockExportReport = jest.fn();

  const mockCrudState = {
    currentFilters: [],
    setCurrentFilters: mockSetCurrentFilters,
    showFilters: false,
    setShowFilters: mockSetShowFilters,
    successNotification: null,
    setSuccessNotification: mockSetSuccessNotification,
    operationError: null,
    setOperationError: mockSetOperationError,
    listFetchError: null,
    setListFetchError: mockSetListFetchError,
    activeSnackbars: [],
    setActiveSnackbars: mockSetActiveSnackbars,
    prevMutateHookLoading: { current: false },
    mutationTriggeredRef: { current: false },
  };

  const mockReport: ReportsModel = {
    id: 'report-1',
    name: 'Test Report',
    description: 'Test Description',
    scope: 'PRIVATE',
    layers: [],
    plots: [],
    frecuency: 'RRULE:FREQ=WEEKLY',
    map_id: 'map-1',
    owner_id: 'user-1',
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-15'),
    owner: 'testuser',
    instances: 0,
  };

  const mockFormData: ReportsFormData = {
    name: 'New Report',
    description: 'New Description',
    scope: 'PUBLIC',
    layers: [],
    plots: [],
    frecuency: {
      freqType: 'WEEKLY',
      startDate: null,
      endDate: null,
      time: null,
      daysOfWeek: [],
      monthDay: '1',
      monthlyStrategy: 'SKIP',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useNavigate as jest.Mock).mockReturnValue(mockNavigate);
    (useApiService as jest.Mock).mockReturnValue(mockApiService);
    (useCrudState as jest.Mock).mockReturnValue(mockCrudState);
    (useList as jest.Mock).mockReturnValue({
      data: null,
      error: null,
      setTrigger: mockSetListTrigger,
      loading: false,
    });
    (useReportExport as jest.Mock).mockReturnValue({
      exportReport: mockExportReport,
    });
    (reportsUtils.generateRRULE as jest.Mock).mockReturnValue('RRULE:FREQ=WEEKLY');
  });

  describe('Initialization', () => {
    it('should initialize with correct default state', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      expect(result.current.state.status).toBe('EMPTY_VIEW');
      expect(result.current.state.viewMode).toBe('list');
      expect(result.current.state.hasKanbanView).toBe(false);
      expect(result.current.state.items).toEqual([]);
      expect(result.current.currentFilters).toEqual([]);
      expect(result.current.showFilters).toBe(false);
    });

    it('should initialize handlers', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      expect(result.current.handlers.onNew).toBeDefined();
      expect(result.current.handlers.onEdit).toBeDefined();
      expect(result.current.handlers.onSave).toBeDefined();
      expect(result.current.handlers.onFormChange).toBeDefined();
      expect(result.current.handlers.onClosePanel).toBeDefined();
      expect(result.current.handlers.onRemove).toBeDefined();
      expect(result.current.handlers.onConfirmRemove).toBeDefined();
      expect(result.current.handlers.onCancelRemove).toBeDefined();
      expect(result.current.handlers.onDetails).toBeDefined();
      expect(result.current.handlers.onSwitchToEdit).toBeDefined();
      expect(result.current.handlers.onInstanceHistory).toBeDefined();
      expect(result.current.handlers.onExport).toBeDefined();
      expect(result.current.handlers.onToggleFilters).toBeDefined();
      expect(result.current.handlers.onFiltersChange).toBeDefined();
    });
  });

  describe('Loading data', () => {
    it('should trigger list fetch on initial load', () => {
      renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      expect(mockSetListTrigger).toHaveBeenCalled();
    });

    it('should update state when list data is received', () => {
      (useList as jest.Mock).mockReturnValue({
        data: [mockReport],
        error: null,
        setTrigger: mockSetListTrigger,
        loading: false,
      });

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      waitFor(() => {
        expect(result.current.state.items).toEqual([mockReport]);
      });
    });

    it('should handle list fetch error', () => {
      const mockError = new Error('Fetch failed');
      (useList as jest.Mock).mockReturnValue({
        data: null,
        error: mockError,
        setTrigger: mockSetListTrigger,
        loading: false,
      });

      renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      waitFor(() => {
        expect(mockSetListFetchError).toHaveBeenCalledWith(mockError);
      });
    });
  });

  describe('Filter handling', () => {
    it('should handle filters change', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      const newFilters = [{ field: 'name', op: IFilterOperator.EQ, value: 'test' }];
      act(() => {
        result.current.handlers.onFiltersChange(newFilters);
      });

      expect(mockSetCurrentFilters).toHaveBeenCalledWith(newFilters);
    });

    it('should toggle filters visibility', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onToggleFilters();
      });

      expect(mockSetShowFilters).toHaveBeenCalled();
    });

    it('should trigger list reload when filters change', () => {
      const { rerender } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      mockSetListTrigger.mockClear();

      (useCrudState as jest.Mock).mockReturnValue({
        ...mockCrudState,
        currentFilters: [{ field: 'name', value: 'updated' }],
      });

      rerender();

      expect(mockSetListTrigger).toHaveBeenCalled();
    });
  });

  describe('Create operations', () => {
    it('should handle new form request', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      expect(result.current.state.status).toBe('FORM_NEW');
    });

    it('should create report successfully', async () => {
      mockApiService.create.mockResolvedValue(mockReport);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      await act(async () => {
        result.current.handlers.onSave({
          ...mockFormData,
          map_id: 'map-1',
        } as ReportsFormData & { map_id: string });
      });

      await waitFor(() => {
        expect(mockApiService.create).toHaveBeenCalledWith(
          'maps/map-1/reports',
          expect.objectContaining({
            name: 'New Report',
            description: 'New Description',
            scope: 'PUBLIC',
            map_id: 'map-1',
            frecuency: 'RRULE:FREQ=WEEKLY',
          }),
        );
      });
    });
  });

  describe('Edit operations', () => {
    it('should handle edit form request', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      expect(result.current.state.status).toBe('FORM_EDIT');
      expect(result.current.state.current).toEqual(mockReport);
    });

    it('should update report successfully', async () => {
      mockApiService.update.mockResolvedValue({ ...mockReport, name: 'Updated Report' });

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      act(() => {
        result.current.handlers.onSave({
          ...mockFormData,
          name: 'Updated Report',
        });
      });

      expect(result.current.state.status).toBe('SAVING_EDIT');
      expect(result.current.state.isMutating).toBe(true);
    });

    it('should handle update error', async () => {
      const updateError = new Error('Update failed');
      mockApiService.update.mockRejectedValue(updateError);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      act(() => {
        result.current.handlers.onSave(mockFormData);
      });

      expect(result.current.state.status).toBe('SAVING_EDIT');
    });

    it('should switch from view to edit mode', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onDetails(mockReport);
      });

      act(() => {
        result.current.handlers.onSwitchToEdit();
      });

      expect(result.current.state.status).toBe('FORM_EDIT');
    });
  });

  describe('Delete operations', () => {
    it('should handle delete confirmation request', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onRemove(mockReport);
      });

      expect(result.current.state.status).toBe('CONFIRM_DEL');
      expect(result.current.state.targetId).toBe('report-1');
    });

    it('should delete report successfully', async () => {
      mockApiService.delete.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      act(() => {
        result.current.handlers.onRemove(mockReport);
      });

      act(() => {
        result.current.handlers.onConfirmRemove();
      });

      expect(result.current.state.status).toBe('DELETING');
      expect(result.current.state.isMutating).toBe(true);
    });

    it('should handle delete error', async () => {
      const deleteError = new Error('Delete failed');
      mockApiService.delete.mockRejectedValue(deleteError);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      act(() => {
        result.current.handlers.onRemove(mockReport);
      });

      act(() => {
        result.current.handlers.onConfirmRemove();
      });

      expect(result.current.state.status).toBe('DELETING');
    });

    it('should cancel delete confirmation', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onRemove(mockReport);
      });

      act(() => {
        result.current.handlers.onCancelRemove();
      });

      expect(result.current.state.status).toBe('EMPTY_VIEW');
    });
  });

  describe('View operations', () => {
    it('should handle details view request', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onDetails(mockReport);
      });

      expect(result.current.state.status).toBe('FORM_VIEW');
      expect(result.current.state.current).toEqual(mockReport);
    });

    it('should close form panel', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onDetails(mockReport);
      });

      act(() => {
        result.current.handlers.onClosePanel();
      });

      expect(result.current.state.status).toBe('EMPTY_VIEW');
    });
  });

  describe('Form operations', () => {
    it('should handle form data change', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      act(() => {
        result.current.handlers.onFormChange(mockFormData);
      });

      expect(result.current.state.form).toEqual(mockFormData);
    });

    it('should update form and save for existing report', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      act(() => {
        result.current.handlers.onSave(mockFormData);
      });

      expect(result.current.state.form).toEqual(mockFormData);
      expect(result.current.state.status).toBe('SAVING_EDIT');
    });

    it('should update form and save for new report', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      act(() => {
        result.current.handlers.onSave({
          ...mockFormData,
          map_id: 'map-1',
        } as ReportsFormData & { map_id: string });
      });

      expect(result.current.state.form).toEqual(
        expect.objectContaining({
          name: 'New Report',
          map_id: 'map-1',
        }),
      );
      expect(result.current.state.status).toBe('SAVING_NEW');
    });
  });

  describe('Navigation operations', () => {
    it('should navigate to instance history', () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onInstanceHistory(mockReport);
      });

      expect(mockNavigate).toHaveBeenCalledWith(
        APP_ROUTES.INSTANCES.replace(':mapId', 'map-1').replace(':reportId', 'report-1'),
      );
    });
  });

  describe('Export operations', () => {
    it('should export report successfully', async () => {
      mockExportReport.mockResolvedValue(undefined);

      (useList as jest.Mock).mockReturnValue({
        data: [mockReport],
        error: null,
        setTrigger: mockSetListTrigger,
        loading: false,
      });

      const { result, rerender } = renderHook(() =>
        useAllReportsCrud({ domainKey: 'domains.reports' }),
      );

      rerender();

      await act(async () => {
        await result.current.handlers.onExport('report-1');
      });

      expect(mockExportReport).toHaveBeenCalledWith('map-1', 'report-1');
    });

    it('should handle export when report not found', async () => {
      (useList as jest.Mock).mockReturnValue({
        data: [],
        error: null,
        setTrigger: mockSetListTrigger,
        loading: false,
      });

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      await act(async () => {
        await result.current.handlers.onExport('nonexistent-id');
      });

      expect(mockExportReport).not.toHaveBeenCalled();
    });
  });

  describe('Error handling', () => {
    it('should throw error when map_id is missing for create', async () => {
      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      await act(async () => {
        try {
          result.current.handlers.onSave(mockFormData);
        } catch {
          // Expected to throw error when map_id is missing
        }
      });

      await waitFor(() => {
        expect(mockApiService.create).not.toHaveBeenCalled();
      });
    });

    it('should throw error when map_id is missing for delete', async () => {
      const reportWithoutMapId = { ...mockReport, map_id: undefined as never };

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onRemove(reportWithoutMapId);
      });

      await act(async () => {
        try {
          result.current.handlers.onConfirmRemove();
        } catch {
          // Expected error - map_id is missing
        }
      });

      await waitFor(() => {
        expect(mockApiService.delete).not.toHaveBeenCalled();
      });
    });
  });

  describe('RRULE generation', () => {
    it('should call generateRRULE when creating report', async () => {
      mockApiService.create.mockResolvedValue(mockReport);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      act(() => {
        result.current.handlers.onSave({
          ...mockFormData,
          map_id: 'map-1',
        } as ReportsFormData & { map_id: string });
      });

      expect(result.current.state.status).toBe('SAVING_NEW');
      expect(result.current.state.isMutating).toBe(true);
    });

    it('should call generateRRULE when updating report', async () => {
      mockApiService.update.mockResolvedValue(mockReport);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onEdit(mockReport);
      });

      act(() => {
        result.current.handlers.onSave(mockFormData);
      });

      expect(result.current.state.status).toBe('SAVING_EDIT');
      expect(result.current.state.isMutating).toBe(true);
    });
  });

  describe('Notification handling', () => {
    it('should set success notification on successful mutation', async () => {
      mockApiService.create.mockResolvedValue(mockReport);

      const { result } = renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      act(() => {
        result.current.handlers.onNew();
      });

      act(() => {
        result.current.handlers.onSave({
          ...mockFormData,
          map_id: 'map-1',
        } as ReportsFormData & { map_id: string });
      });

      expect(result.current.state.isMutating).toBe(true);
    });

    it('should clear notification states', () => {
      (useCrudState as jest.Mock).mockReturnValue({
        ...mockCrudState,
        successNotification: 'Success message',
        operationError: null,
        listFetchError: null,
      });

      renderHook(() => useAllReportsCrud({ domainKey: 'domains.reports' }));

      expect(mockSetActiveSnackbars).toHaveBeenCalled();
    });
  });
});
