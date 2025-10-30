import { describe, expect, it } from 'vitest';
import { toReportResponse } from '../../../src/utils/report.mapper.js';
import { ReportInstance } from '../../../src/types/report.types.js';

describe('toReportResponse', () => {
  it('should map report with dataValues correctly', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        recurrence: 'weekly',
        template: 'template-123',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      map: 'map-123',
      recurrence: 'weekly',
      template: 'template-123',
      instances: [],
    });
  });

  it('should map report without dataValues correctly', () => {
    const mockReport = {
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner_id: 'user-123',
      map_id: 'map-123',
      recurrence: 'weekly',
      template: 'template-123',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      map: 'map-123',
      recurrence: 'weekly',
      template: 'template-123',
      instances: [],
    });
  });

  it('should include instances when provided in options', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        recurrence: 'weekly',
        template: 'template-123',
      },
    };

    const mockInstances: ReportInstance[] = [
      {
        id: 'instance-1',
        timestamp: '2023-01-01T00:00:00Z',
        file: 'https://example.com/report1.pdf',
      },
      {
        id: 'instance-2',
        timestamp: '2023-01-08T00:00:00Z',
        file: 'https://example.com/report2.pdf',
      },
    ];

    const result = toReportResponse(mockReport, { instances: mockInstances });

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      map: 'map-123',
      recurrence: 'weekly',
      template: 'template-123',
      instances: mockInstances,
    });
  });

  it('should handle report with mixed dataValues and direct properties', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
      },
      owner_id: 'user-123',
      map_id: 'map-123',
      recurrence: 'weekly',
      template: 'template-123',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: 'Test Description',
      owner: 'user-123',
      map: 'map-123',
      recurrence: 'weekly',
      template: 'template-123',
      instances: [],
    });
  });

  it('should handle null or undefined report gracefully', () => {
    const result1 = toReportResponse(null);
    const result2 = toReportResponse(undefined);

    expect(result1).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      map: undefined,
      recurrence: undefined,
      template: undefined,
      instances: [],
    });

    expect(result2).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      map: undefined,
      recurrence: undefined,
      template: undefined,
      instances: [],
    });
  });

  it('should handle report with null or undefined values', () => {
    const mockReport = {
      dataValues: {
        id: null,
        name: null,
        description: null,
        owner_id: null,
        map_id: null,
        recurrence: null,
        template: null,
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      map: undefined,
      recurrence: undefined,
      template: undefined,
      instances: [],
    });
  });

  it('should prioritize dataValues over direct properties', () => {
    const mockReport = {
      dataValues: {
        id: 'dataValues-id',
        name: 'dataValues-name',
        description: 'dataValues-description',
        owner_id: 'dataValues-owner',
        map_id: 'dataValues-map',
        recurrence: 'dataValues-recurrence',
        template: 'dataValues-template',
      },
      id: 'direct-id',
      name: 'direct-name',
      description: 'direct-description',
      owner_id: 'direct-owner',
      map_id: 'direct-map',
      recurrence: 'direct-recurrence',
      template: 'direct-template',
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'dataValues-id',
      name: 'dataValues-name',
      description: 'dataValues-description',
      owner: 'dataValues-owner',
      map: 'dataValues-map',
      recurrence: 'dataValues-recurrence',
      template: 'dataValues-template',
      instances: [],
    });
  });

  it('should handle empty instances array when not provided', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: 'map-123',
        recurrence: 'weekly',
        template: 'template-123',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result.instances).toEqual([]);
    expect(Array.isArray(result.instances)).toBe(true);
    expect(result.instances).toHaveLength(0);
  });

  it('should handle report with only some properties defined', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: 'Test Report',
        owner_id: 'user-123',
        recurrence: 'weekly',
        template: 'template-123',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: 'Test Report',
      description: undefined,
      owner: 'user-123',
      map: undefined,
      recurrence: 'weekly',
      template: 'template-123',
      instances: [],
    });
  });

  it('should handle report with undefined dataValues properties', () => {
    const mockReport = {
      dataValues: {
        id: 'report-123',
        name: undefined,
        description: 'Test Description',
        owner_id: 'user-123',
        map_id: undefined,
        recurrence: 'weekly',
        template: 'template-123',
      },
    };

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: 'report-123',
      name: undefined,
      description: 'Test Description',
      owner: 'user-123',
      map: undefined,
      recurrence: 'weekly',
      template: 'template-123',
      instances: [],
    });
  });

  it('should handle empty report object', () => {
    const mockReport = {};

    const result = toReportResponse(mockReport);

    expect(result).toEqual({
      id: undefined,
      name: undefined,
      description: undefined,
      owner: undefined,
      map: undefined,
      recurrence: undefined,
      template: undefined,
      instances: [],
    });
  });
});
