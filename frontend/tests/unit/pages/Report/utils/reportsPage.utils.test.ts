// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { CRUD_STATE as CS } from '../../../../../src/crud/crudReducer';
import {
  getReportsPageTitle,
  getReportsBreadcrumbLabel,
} from '../../../../../src/pages/Report/utils/reportsPage.utils';

describe('reportsPage.utils', () => {
  const mockT = jest.fn((key: string) => key);
  const domainKey = 'domains.reports';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getReportsPageTitle', () => {
    it('should return default title for LIST_VIEW status', () => {
      const result = getReportsPageTitle({
        status: CS.LIST_VIEW,
        domainKey,
        t: mockT,
        defaultTitle: 'All Reports',
      });

      expect(result).toBe('All Reports');
    });

    it('should return create title for FORM_NEW status', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_NEW,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result).toBe('domains.reports.create');
    });

    it('should return create title for NEW_ERROR status', () => {
      const result = getReportsPageTitle({
        status: CS.NEW_ERROR,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result).toBe('domains.reports.create');
    });

    it('should return create title for SAVING_NEW status', () => {
      const result = getReportsPageTitle({
        status: CS.SAVING_NEW,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result).toBe('domains.reports.create');
    });

    it('should return edit title for FORM_EDIT status', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_EDIT,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result).toBe('domains.reports.edit');
    });

    it('should return edit title for EDIT_ERROR status', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_EDIT,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result).toBe('domains.reports.edit');
    });

    it('should return edit title for SAVING_EDIT status', () => {
      const result = getReportsPageTitle({
        status: CS.SAVING_EDIT,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result).toBe('domains.reports.edit');
    });

    it('should return details title for FORM_VIEW status', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_VIEW,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.report_details');
      expect(result).toBe('domains.reports.report_details');
    });

    it('should return default title for IDLE status', () => {
      const result = getReportsPageTitle({
        status: CS.IDLE,
        domainKey,
        t: mockT,
        defaultTitle: 'All Reports',
      });

      expect(result).toBe('All Reports');
    });

    it('should return default title for LOADING status', () => {
      const result = getReportsPageTitle({
        status: CS.LOADING,
        domainKey,
        t: mockT,
        defaultTitle: 'All Reports',
      });

      expect(result).toBe('All Reports');
    });

    it('should return default title for EMPTY_VIEW status', () => {
      const result = getReportsPageTitle({
        status: CS.EMPTY_VIEW,
        domainKey,
        t: mockT,
        defaultTitle: 'All Reports',
      });

      expect(result).toBe('All Reports');
    });

    it('should return default title for LOAD_ERROR status', () => {
      const result = getReportsPageTitle({
        status: CS.LOAD_ERROR,
        domainKey,
        t: mockT,
        defaultTitle: 'All Reports',
      });

      expect(result).toBe('All Reports');
    });
  });

  describe('getReportsBreadcrumbLabel', () => {
    it('should return create label for FORM_NEW status', () => {
      const result = getReportsBreadcrumbLabel(CS.FORM_NEW, domainKey, undefined, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result).toBe('domains.reports.create');
    });

    it('should return create label for NEW_ERROR status', () => {
      const result = getReportsBreadcrumbLabel(CS.NEW_ERROR, domainKey, undefined, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result).toBe('domains.reports.create');
    });

    it('should return edit label for FORM_EDIT status', () => {
      const result = getReportsBreadcrumbLabel(CS.FORM_EDIT, domainKey, undefined, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result).toBe('domains.reports.edit');
    });

    it('should return edit label for EDIT_ERROR status', () => {
      const result = getReportsBreadcrumbLabel(CS.EDIT_ERROR, domainKey, undefined, mockT);

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result).toBe('domains.reports.edit');
    });

    it('should return report name for FORM_VIEW status when name is provided', () => {
      const result = getReportsBreadcrumbLabel(CS.FORM_VIEW, domainKey, 'My Report', mockT);

      expect(result).toBe('My Report');
    });

    it('should return details label for FORM_VIEW status when name is not provided', () => {
      const result = getReportsBreadcrumbLabel(CS.FORM_VIEW, domainKey, undefined, mockT);

      expect(mockT).toHaveBeenCalledWith('common.details');
      expect(result).toBe('common.details');
    });

    it('should return empty string for other statuses', () => {
      const result = getReportsBreadcrumbLabel(CS.LIST_VIEW, domainKey, 'My Report', mockT);

      expect(result).toBe('');
    });

    it('should return empty string for IDLE status', () => {
      const result = getReportsBreadcrumbLabel(CS.IDLE, domainKey, undefined, mockT);

      expect(result).toBe('');
    });
  });
});
