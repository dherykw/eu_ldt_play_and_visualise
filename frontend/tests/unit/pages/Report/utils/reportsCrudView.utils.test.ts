// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import {
  getReportsCrudViewHandlers,
  getReportsCrudViewText,
  getReportsDeleteContent,
  shouldHidePageTitle,
} from '../../../../../src/pages/Report/utils/reportsCrudView.utils.tsx';
import { ReportsModel } from '../../../../../src/models/reports.model';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const mockT = (key: string) => key;

describe('reportsCrudView.utils', () => {
  describe('getReportsCrudViewHandlers', () => {
    it('should map all handlers correctly', () => {
      const mockHandlers = {
        onToggleFilters: jest.fn(),
        onFiltersChange: jest.fn(),
        onNew: jest.fn(),
        onSave: jest.fn(),
        onFormChange: jest.fn(),
        onClosePanel: jest.fn(),
        onConfirmRemove: jest.fn(),
        onCancelRemove: jest.fn(),
        onEdit: jest.fn(),
        onRemove: jest.fn(),
        onDetails: jest.fn(),
        onInstanceHistory: jest.fn(),
      };

      const result = getReportsCrudViewHandlers(mockHandlers);

      expect(result.onToggleFilters).toBe(mockHandlers.onToggleFilters);
      expect(result.onFiltersChange).toBe(mockHandlers.onFiltersChange);
      expect(result.onNew).toBe(mockHandlers.onNew);
      expect(result.onSave).toBe(mockHandlers.onSave);
      expect(result.onFormChange).toBe(mockHandlers.onFormChange);
      expect(result.onClosePanel).toBe(mockHandlers.onClosePanel);
      expect(result.onConfirmRemove).toBe(mockHandlers.onConfirmRemove);
      expect(result.onCancelRemove).toBe(mockHandlers.onCancelRemove);
      expect(result.listActions?.onEdit).toBe(mockHandlers.onEdit);
      expect(result.listActions?.onRemove).toBe(mockHandlers.onRemove);
      expect(result.listActions?.onDetails).toBe(mockHandlers.onDetails);
      expect(result.listActions?.onInstanceHistory).toBe(mockHandlers.onInstanceHistory);
    });

    it('should create listActions object', () => {
      const mockHandlers = {
        onToggleFilters: jest.fn(),
        onFiltersChange: jest.fn(),
        onNew: jest.fn(),
        onSave: jest.fn(),
        onFormChange: jest.fn(),
        onClosePanel: jest.fn(),
        onConfirmRemove: jest.fn(),
        onCancelRemove: jest.fn(),
        onEdit: jest.fn(),
        onRemove: jest.fn(),
        onDetails: jest.fn(),
        onInstanceHistory: jest.fn(),
      };

      const result = getReportsCrudViewHandlers(mockHandlers);

      expect(result.listActions).toBeDefined();
      expect(typeof result.listActions).toBe('object');
    });

    it('should call handlers when invoked', () => {
      const mockHandlers = {
        onToggleFilters: jest.fn(),
        onFiltersChange: jest.fn(),
        onNew: jest.fn(),
        onSave: jest.fn(),
        onFormChange: jest.fn(),
        onClosePanel: jest.fn(),
        onConfirmRemove: jest.fn(),
        onCancelRemove: jest.fn(),
        onEdit: jest.fn(),
        onRemove: jest.fn(),
        onDetails: jest.fn(),
        onInstanceHistory: jest.fn(),
      };

      const result = getReportsCrudViewHandlers(mockHandlers);

      result.onToggleFilters();
      expect(mockHandlers.onToggleFilters).toHaveBeenCalled();

      result.onNew();
      expect(mockHandlers.onNew).toHaveBeenCalled();

      const mockRecord = { id: 'test-1' } as ReportsModel;
      result.listActions?.onEdit?.(mockRecord);
      expect(mockHandlers.onEdit).toHaveBeenCalledWith(mockRecord);
    });
  });

  describe('getReportsCrudViewText', () => {
    it('should extract domain from domainKey', () => {
      const result = getReportsCrudViewText('domains.reports', mockT as never);

      expect(result.domain).toBe('reports');
    });

    it('should use t function for deleteTitle', () => {
      const result = getReportsCrudViewText('domains.reports', mockT as never);

      expect(result.deleteTitle).toBe('domains.reports.delete_title');
    });

    it('should render deleteBody as ReactNode with two lines', () => {
      const result = getReportsCrudViewText('domains.reports', mockT as never);

      expect(result.deleteBody).toBeDefined();
      expect(typeof result.deleteBody).toBe('object');
      expect(result.deleteBody).toHaveProperty('$$typeof');
    });

    it('should work with different domainKey formats', () => {
      const result1 = getReportsCrudViewText('domains.maps', mockT as never);
      expect(result1.domain).toBe('maps');

      const result2 = getReportsCrudViewText('domains.datasources', mockT as never);
      expect(result2.domain).toBe('datasources');
    });

    it('should return correct structure', () => {
      const result = getReportsCrudViewText('domains.reports', mockT as never);

      expect(result).toHaveProperty('domain');
      expect(result).toHaveProperty('deleteTitle');
      expect(result).toHaveProperty('deleteBody');
    });

    it('should use includeInstancesWarning parameter when true', () => {
      const result = getReportsCrudViewText('domains.reports', mockT as never, true);
      expect(result.deleteBody).toBeDefined();
    });

    it('should use includeInstancesWarning parameter when false', () => {
      const result = getReportsCrudViewText('domains.reports', mockT as never, false);
      expect(result.deleteBody).toBeDefined();
    });
  });

  describe('getReportsDeleteContent', () => {
    it('should render delete body with warning when includeInstancesWarning is false', () => {
      const result = getReportsDeleteContent(mockT as never, false);

      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
      expect(result).toHaveProperty('$$typeof');
    });

    it('should render delete body with instances warning when includeInstancesWarning is true', () => {
      const result = getReportsDeleteContent(mockT as never, true);

      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
      expect(result).toHaveProperty('$$typeof');
    });

    it('should use default value false for includeInstancesWarning', () => {
      const result = getReportsDeleteContent(mockT as never);

      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
    });
  });

  describe('shouldHidePageTitle', () => {
    it('should return true for FORM_VIEW status', () => {
      expect(shouldHidePageTitle('FORM_VIEW')).toBe(true);
    });

    it('should return false for LIST_VIEW status', () => {
      expect(shouldHidePageTitle('LIST_VIEW')).toBe(false);
    });

    it('should return false for FORM_NEW status', () => {
      expect(shouldHidePageTitle('FORM_NEW')).toBe(false);
    });

    it('should return false for FORM_EDIT status', () => {
      expect(shouldHidePageTitle('FORM_EDIT')).toBe(false);
    });

    it('should return false for EMPTY_VIEW status', () => {
      expect(shouldHidePageTitle('EMPTY_VIEW')).toBe(false);
    });

    it('should return false for any other status', () => {
      expect(shouldHidePageTitle('LOADING')).toBe(false);
      expect(shouldHidePageTitle('SAVING')).toBe(false);
      expect(shouldHidePageTitle('DELETING')).toBe(false);
    });
  });
});
