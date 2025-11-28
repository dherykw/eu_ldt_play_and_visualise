// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { getFileReportName } from '../../../src/utils/report.utils';

describe('report.utils', () => {
  it('should return the correct file name for a given timestamp', () => {
    const timestamp = 1678886400000;
    const expectedFileName = 'report_1678886400000.pdf';
    const result = getFileReportName(timestamp);
    expect(result).toBe(expectedFileName);
  });

  it('should handle different timestamps correctly', () => {
    const timestamp1 = 12345;
    const expectedFileName1 = 'report_12345.pdf';
    expect(getFileReportName(timestamp1)).toBe(expectedFileName1);

    const timestamp2 = 9876543210;
    const expectedFileName2 = 'report_9876543210.pdf';
    expect(getFileReportName(timestamp2)).toBe(expectedFileName2);
  });

  it('should return a string ending with .pdf', () => {
    const timestamp = Date.now();
    const result = getFileReportName(timestamp);
    expect(result).toMatch(/\.pdf$/);
  });

  it('should return a string starting with report_', () => {
    const timestamp = Date.now();
    const result = getFileReportName(timestamp);
    expect(result).toMatch(/^report_/);
  });
});
