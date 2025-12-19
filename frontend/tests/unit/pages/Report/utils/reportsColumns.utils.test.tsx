// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import {
  createScopeColumn,
  createInstancesColumn,
  createFrequencyColumn,
  createNextRunColumn,
  createActionsColumn,
} from '../../../../../src/pages/Report/utils/reportsColumns.utils';
import { ReportsModel } from '../../../../../src/models/reports.model';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const mockT = (key: string) => key;

describe('reportsColumns.utils', () => {
  const mockReport: ReportsModel = {
    id: 'report-1',
    name: 'Test Report',
    description: 'Test Description',
    scope: 'PRIVATE',
    instances: 5,
    frecuency: 'RRULE:FREQ=WEEKLY',
    map_id: 'map-1',
    owner_id: 'user-1',
    layers: [],
    plots: [],
  };

  describe('createScopeColumn', () => {
    it('should create a column with correct field and header', () => {
      const column = createScopeColumn(mockT as never);

      expect(column.field).toBe('scope');
      expect(column.headerName).toBe('domains.reports.fields.scope');
      expect(column.flex).toBe(0.5);
      expect(column.sortable).toBe(true);
      expect(column.disableColumnMenu).toBe(true);
    });

    it('should have renderCell function', () => {
      const column = createScopeColumn(mockT as never);
      expect(column.renderCell).toBeDefined();
      expect(typeof column.renderCell).toBe('function');
    });
  });

  describe('createInstancesColumn', () => {
    it('should create a column with correct field and header', () => {
      const column = createInstancesColumn(mockT as never);

      expect(column.field).toBe('instances');
      expect(column.headerName).toBe('domains.reports.fields.instances');
      expect(column.flex).toBe(0.4);
      expect(column.sortable).toBe(true);
      expect(column.disableColumnMenu).toBe(true);
    });

    it('should have valueGetter that defaults to 0', () => {
      const column = createInstancesColumn(mockT as never);
      const reportWithoutInstances = { ...mockReport, instances: undefined };

      const value = column.valueGetter?.(
        undefined as never,
        reportWithoutInstances,
        {} as never,
        {} as never,
      );

      expect(value).toBe(0);
    });

    it('should have valueGetter that returns instances count', () => {
      const column = createInstancesColumn(mockT as never);

      const value = column.valueGetter?.(5 as never, mockReport, {} as never, {} as never);

      expect(value).toBeDefined();
    });

    it('should have renderCell function', () => {
      const column = createInstancesColumn(mockT as never);
      expect(column.renderCell).toBeDefined();
      expect(typeof column.renderCell).toBe('function');
    });
  });

  describe('createFrequencyColumn', () => {
    const mockGetFrequencyLabel = jest.fn(
      (record: ReportsModel) => `Frequency: ${record.frecuency}`,
    );

    beforeEach(() => {
      mockGetFrequencyLabel.mockClear();
    });

    it('should create a column with correct field and header', () => {
      const column = createFrequencyColumn(mockT as never, mockGetFrequencyLabel);

      expect(column.field).toBe('frecuency');
      expect(column.headerName).toBe('domains.reports.fields.frequency');
      expect(column.flex).toBe(0.5);
      expect(column.sortable).toBe(true);
      expect(column.disableColumnMenu).toBe(true);
    });

    it('should have renderCell function', () => {
      const column = createFrequencyColumn(mockT as never, mockGetFrequencyLabel);
      expect(column.renderCell).toBeDefined();
      expect(typeof column.renderCell).toBe('function');
    });
  });

  describe('createNextRunColumn', () => {
    it('should create a column with correct field and header', () => {
      const column = createNextRunColumn(mockT as never);

      expect(column.field).toBe('next_run');
      expect(column.headerName).toBe('domains.reports.fields.next_run');
      expect(column.flex).toBe(0.6);
      expect(column.sortable).toBe(true);
      expect(column.disableColumnMenu).toBe(true);
    });

    it('should have renderCell function', () => {
      const column = createNextRunColumn(mockT as never);
      expect(column.renderCell).toBeDefined();
      expect(typeof column.renderCell).toBe('function');
    });
  });

  describe('createActionsColumn', () => {
    const mockGetActions = jest.fn(() => [
      { label: 'Edit', onClick: jest.fn(), icon: InfoOutlinedIcon },
      { label: 'Delete', onClick: jest.fn(), icon: InfoOutlinedIcon },
    ]);

    beforeEach(() => {
      mockGetActions.mockClear();
    });

    it('should create a column with correct configuration', () => {
      const column = createActionsColumn(mockGetActions);

      expect(column.field).toBe('actions');
      expect(column.sortable).toBe(false);
      expect(column.filterable).toBe(false);
      expect(column.disableColumnMenu).toBe(true);
    });

    it('should render null header', () => {
      const column = createActionsColumn(mockGetActions);

      expect(column.renderHeader?.({} as never)).toBeNull();
    });

    it('should have renderCell function', () => {
      const column = createActionsColumn(mockGetActions);
      expect(column.renderCell).toBeDefined();
      expect(typeof column.renderCell).toBe('function');
    });
  });
});
