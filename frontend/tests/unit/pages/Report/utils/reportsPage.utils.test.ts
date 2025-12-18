// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import { CRUD_STATE as CS } from '../../../../../src/crud/crudReducer';
import {
  getReportsPageTitle,
  getReportsBreadcrumbLabel,
} from '../../../../../src/pages/Report/utils/reportsPage.utils';
import type { ReportsModel } from '../../../../../src/models/reports.model';
import FormViewButtons from '../../../../../src/components/Forms/FormViewButtons';

jest.mock('../../../../../src/components/Forms/FormViewButtons');

const createMockRecord = (): ReportsModel => ({
  id: 'report-1',
  name: 'Test Report',
  description: '',
  map_id: 'map-1',
  owner_id: 'owner-1',
  scope: 'PRIVATE',
  frecuency: '',
  layers: [],
  plots: [],
  instances: 0,
});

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

      expect(result.pageTitle).toBe('All Reports');
      expect(result.pageTitleActions).toBeNull();
    });

    it('should return create title for FORM_NEW status', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_NEW,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result.pageTitle).toBe('domains.reports.create');
      expect(result.pageTitleActions).toBeNull();
    });

    it('should return create title for NEW_ERROR status', () => {
      const result = getReportsPageTitle({
        status: CS.NEW_ERROR,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.create');
      expect(result.pageTitle).toBe('domains.reports.create');
      expect(result.pageTitleActions).toBeNull();
    });

    it('should return edit title for FORM_EDIT status', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_EDIT,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result.pageTitle).toBe('domains.reports.edit');
      expect(result.pageTitleActions).toBeNull();
    });

    it('should return edit title for EDIT_ERROR status', () => {
      const result = getReportsPageTitle({
        status: CS.EDIT_ERROR,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.edit');
      expect(result.pageTitle).toBe('domains.reports.edit');
      expect(result.pageTitleActions).toBeNull();
    });

    it('should return details title for FORM_VIEW status without actions when missing handlers', () => {
      const result = getReportsPageTitle({
        status: CS.FORM_VIEW,
        domainKey,
        t: mockT,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.report_details');
      expect(result.pageTitle).toBe('domains.reports.report_details');
      expect(result.pageTitleActions).toBeNull();
    });

    it('should return details title for FORM_VIEW status with actions when all handlers are provided', () => {
      const mockOnEdit = jest.fn();
      const mockOnDelete = jest.fn();
      const mockOnExport = jest.fn().mockResolvedValue(undefined);
      const mockRecord = createMockRecord();

      (React.createElement as jest.Mock) = jest.fn().mockReturnValue('mock-form-view-buttons');

      const result = getReportsPageTitle({
        status: CS.FORM_VIEW,
        domainKey,
        t: mockT,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onExport: mockOnExport,
        currentRecord: mockRecord,
      });

      expect(mockT).toHaveBeenCalledWith('domains.reports.report_details');
      expect(result.pageTitle).toBe('domains.reports.report_details');
      expect(result.pageTitleActions).toBe('mock-form-view-buttons');
      expect(React.createElement).toHaveBeenCalledWith(
        FormViewButtons,
        expect.objectContaining({
          onEdit: mockOnEdit,
          onDelete: mockOnDelete,
        }),
      );
    });

    it('should handle export action correctly in FORM_VIEW', async () => {
      const mockOnEdit = jest.fn();
      const mockOnDelete = jest.fn();
      const mockOnExport = jest.fn().mockResolvedValue(undefined);
      const mockRecord = createMockRecord();

      let capturedOnExport: (() => Promise<void>) | undefined;
      (React.createElement as jest.Mock) = jest.fn((_component, props) => {
        capturedOnExport = props.onExport;
        return 'mock-form-view-buttons';
      });

      getReportsPageTitle({
        status: CS.FORM_VIEW,
        domainKey,
        t: mockT,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onExport: mockOnExport,
        currentRecord: mockRecord,
      });

      expect(capturedOnExport).toBeDefined();
      if (capturedOnExport) {
        await capturedOnExport();
        expect(mockOnExport).toHaveBeenCalledWith('report-1');
      }
    });

    it('should not render actions when currentRecord is null in FORM_VIEW', () => {
      const mockOnEdit = jest.fn();
      const mockOnDelete = jest.fn();
      const mockOnExport = jest.fn().mockResolvedValue(undefined);

      const result = getReportsPageTitle({
        status: CS.FORM_VIEW,
        domainKey,
        t: mockT,
        onEdit: mockOnEdit,
        onDelete: mockOnDelete,
        onExport: mockOnExport,
        currentRecord: null,
      });

      expect(result.pageTitleActions).toBeNull();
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
