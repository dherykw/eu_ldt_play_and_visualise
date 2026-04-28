// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import ReportsFormDetailsGeneral from '../../../../../src/pages/Report/ReportsForm/ReportsFormDetailsGeneral';
import { ReportsFormData, ReportSchedule } from '../../../../../src/models/reports.model';
import * as dateUtils from '../../../../../src/utils/dateUtils';

describe('ReportsFormDetailsGeneral', () => {
  const formatDateTimeSpy = jest.spyOn(dateUtils, 'formatDateTime');
  const formatDateSpy = jest.spyOn(dateUtils, 'formatDate');

  beforeEach(() => {
    formatDateTimeSpy.mockReturnValue('2025-01-15 10:30:00');
    formatDateSpy.mockImplementation((date) => `Formatted: ${date}`);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const TestWrapper = ({
    defaultValues,
    mapImage = null,
    isLoadingMap = false,
    updatedAt,
  }: {
    readonly defaultValues: Partial<ReportsFormData>;
    readonly mapImage?: string | null;
    readonly isLoadingMap?: boolean;
    readonly updatedAt?: Date;
  }) => {
    const { control } = useForm<ReportsFormData>({
      defaultValues: defaultValues as ReportsFormData,
    });

    return (
      <ReportsFormDetailsGeneral
        control={control}
        mapImage={mapImage}
        isLoadingMap={isLoadingMap}
        updatedAt={updatedAt}
      />
    );
  };

  describe('Rendering', () => {
    it('should render the component with title', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.sections.information')).toBeInTheDocument();
    });

    it('should render all field labels', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('common.date')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.fields.name')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.fields.description')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.fields.scope')).toBeInTheDocument();
      expect(screen.getByText('domains.reports.fields.frequency')).toBeInTheDocument();
    });

    it('should render table structure', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByRole('table')).toBeInTheDocument();
    });
  });

  describe('Date formatting', () => {
    it('should display formatted date when updatedAt is provided', () => {
      const testDate = new Date('2025-01-15T10:30:00Z');

      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
          updatedAt={testDate}
        />,
      );

      expect(formatDateTimeSpy).toHaveBeenCalledWith(testDate);
      expect(screen.getByText('2025-01-15 10:30:00')).toBeInTheDocument();
    });

    it('should display current date when updatedAt is not provided', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(formatDateTimeSpy).toHaveBeenCalled();
      expect(screen.getByText('2025-01-15 10:30:00')).toBeInTheDocument();
    });
  });

  describe('Field values', () => {
    it('should display report name', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'My Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('My Test Report')).toBeInTheDocument();
    });

    it('should display dash when name is empty', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: '',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      const cells = screen.getAllByText('-');
      expect(cells.length).toBeGreaterThan(0);
    });

    it('should display description', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'This is a detailed description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('This is a detailed description')).toBeInTheDocument();
    });

    it('should display dash when description is empty', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: '',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      const cells = screen.getAllByText('-');
      expect(cells.length).toBeGreaterThan(0);
    });
  });

  describe('Scope labels', () => {
    it('should display Private scope label', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.scope.private')).toBeInTheDocument();
    });

    it('should display Restricted scope label', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'RESTRICTED',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.scope.restricted')).toBeInTheDocument();
    });

    it('should display Public scope label', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PUBLIC',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.scope.public')).toBeInTheDocument();
    });

    it('should display original value for unknown scope', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'UNKNOWN' as never,
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    });
  });

  describe('Frequency labels', () => {
    it('should display One Time frequency', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'ONE_TIME' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.frequency.oneTime')).toBeInTheDocument();
    });

    it('should display Weekly frequency', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.frequency.weekly')).toBeInTheDocument();
    });

    it('should display Monthly frequency', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'MONTHLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.frequency.monthly')).toBeInTheDocument();
    });

    it('should display Custom frequency', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'CUSTOM' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('domains.reports.frequency.custom')).toBeInTheDocument();
    });

    it('should display dash when frequency is undefined', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: undefined as never,
          }}
        />,
      );

      const cells = screen.getAllByText('-');
      expect(cells.length).toBeGreaterThan(0);
    });

    it('should display dash when freqType is missing', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: {} as ReportSchedule,
          }}
        />,
      );

      const cells = screen.getAllByText('-');
      expect(cells.length).toBeGreaterThan(0);
    });

    it('should display original value for unknown frequency type', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'UNKNOWN' } as unknown as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    });

    it('should display frequency with start date', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: {
              freqType: 'WEEKLY',
              startDate: '2025-01-01',
            } as ReportSchedule,
          }}
        />,
      );

      expect(formatDateSpy).toHaveBeenCalledWith('2025-01-01');
      expect(
        screen.getByText(
          /domains\.reports\.frequency\.weekly.*common\.from.*Formatted: 2025-01-01/,
        ),
      ).toBeInTheDocument();
    });

    it('should display frequency with end date', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: {
              freqType: 'WEEKLY',
              endDate: '2025-12-31',
            } as ReportSchedule,
          }}
        />,
      );

      expect(formatDateSpy).toHaveBeenCalledWith('2025-12-31');
      expect(
        screen.getByText(/domains\.reports\.frequency\.weekly.*common\.to.*Formatted: 2025-12-31/),
      ).toBeInTheDocument();
    });

    it('should display frequency with both start and end dates', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: {
              freqType: 'MONTHLY',
              startDate: '2025-01-01',
              endDate: '2025-12-31',
            } as ReportSchedule,
          }}
        />,
      );

      expect(formatDateSpy).toHaveBeenCalledWith('2025-01-01');
      expect(formatDateSpy).toHaveBeenCalledWith('2025-12-31');
      expect(
        screen.getByText(
          /domains\.reports\.frequency\.monthly.*common\.from.*Formatted: 2025-01-01.*common\.to.*Formatted: 2025-12-31/,
        ),
      ).toBeInTheDocument();
    });
  });

  describe('Map image', () => {
    it('should display map image when provided and not loading', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
          mapImage="https://example.com/map.png"
          isLoadingMap={false}
        />,
      );

      const image = screen.getByAltText('Map');
      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', 'https://example.com/map.png');
    });

    it('should not display map image when loading', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
          mapImage="https://example.com/map.png"
          isLoadingMap={true}
        />,
      );

      expect(screen.queryByAltText('Map')).not.toBeInTheDocument();
    });

    it('should not display map image when mapImage is null', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
          mapImage={null}
          isLoadingMap={false}
        />,
      );

      expect(screen.queryByAltText('Map')).not.toBeInTheDocument();
    });

    it('should apply correct styles to map image', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
          mapImage="https://example.com/map.png"
          isLoadingMap={false}
        />,
      );

      const image = screen.getByAltText('Map');
      expect(image).toHaveStyle({
        width: '100%',
        borderRadius: '8px',
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle very long name', () => {
      const longName = 'A'.repeat(200);
      render(
        <TestWrapper
          defaultValues={{
            name: longName,
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText(longName)).toBeInTheDocument();
    });

    it('should handle very long description with word break', () => {
      const longDescription = 'B'.repeat(500);
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: longDescription,
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText(longDescription)).toBeInTheDocument();
    });

    it('should handle special characters in name', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Report @#$% & (test)',
            description: 'Test Description',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(screen.getByText('Report @#$% & (test)')).toBeInTheDocument();
    });

    it('should handle special characters in description', () => {
      render(
        <TestWrapper
          defaultValues={{
            name: 'Test Report',
            description: 'Description with <script>alert("test")</script>',
            scope: 'PRIVATE',
            layers: [],
            plots: [],
            frecuency: { freqType: 'WEEKLY' } as ReportSchedule,
          }}
        />,
      );

      expect(
        screen.getByText('Description with <script>alert("test")</script>'),
      ).toBeInTheDocument();
    });
  });
});
