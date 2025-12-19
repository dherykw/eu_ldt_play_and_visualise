// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { detailsTableStyles } from '../../../../../src/pages/Report/ReportsForm/reportsFormDetails.styles';

describe('reportsFormDetails.styles', () => {
  describe('detailsTableStyles', () => {
    it('should export an object with all required style properties', () => {
      expect(detailsTableStyles).toBeDefined();
      expect(typeof detailsTableStyles).toBe('object');
    });

    it('should have container styles', () => {
      expect(detailsTableStyles.container).toBeDefined();
      expect(detailsTableStyles.container.border).toBe('1px solid #D2D7DB');
      expect(detailsTableStyles.container.borderRadius).toBe('8px');
      expect(detailsTableStyles.container.backgroundColor).toBe('#F6F8FA');
      expect(detailsTableStyles.container.padding).toBe('16px');
    });

    it('should have title styles', () => {
      expect(detailsTableStyles.title).toBeDefined();
      expect(detailsTableStyles.title.fontWeight).toBe(600);
      expect(detailsTableStyles.title.fontSize).toBe('14px');
      expect(detailsTableStyles.title.color).toBe('#3C4245');
      expect(detailsTableStyles.title.marginBottom).toBe('12px');
    });

    it('should have headerCell styles', () => {
      expect(detailsTableStyles.headerCell).toBeDefined();
      expect(detailsTableStyles.headerCell.fontWeight).toBe(700);
      expect(detailsTableStyles.headerCell.fontSize).toBe('14px');
      expect(detailsTableStyles.headerCell.color).toBe('#3C4245');
      expect(detailsTableStyles.headerCell.backgroundColor).toBe('#F0F2F5');
      expect(detailsTableStyles.headerCell.padding).toBe('8px');
      expect(detailsTableStyles.headerCell.borderBottom).toBe('1px solid #D2D7DB');
    });

    it('should have dataCell styles', () => {
      expect(detailsTableStyles.dataCell).toBeDefined();
      expect(detailsTableStyles.dataCell.fontWeight).toBe(400);
      expect(detailsTableStyles.dataCell.fontSize).toBe('14px');
      expect(detailsTableStyles.dataCell.color).toBe('#696F72');
      expect(detailsTableStyles.dataCell.padding).toBe('8px');
      expect(detailsTableStyles.dataCell.overflow).toBe('hidden');
      expect(detailsTableStyles.dataCell.textOverflow).toBe('ellipsis');
      expect(detailsTableStyles.dataCell.whiteSpace).toBe('nowrap');
    });

    it('should have tableContainer styles', () => {
      expect(detailsTableStyles.tableContainer).toBeDefined();
      expect(detailsTableStyles.tableContainer.border).toBe('1px solid #D2D7DB');
      expect(detailsTableStyles.tableContainer.borderRadius).toBe('8px');
      expect(detailsTableStyles.tableContainer.backgroundColor).toBe('#FFFFFF');
    });

    it('should contain all expected style keys', () => {
      const expectedKeys = ['container', 'title', 'headerCell', 'dataCell', 'tableContainer'];
      const actualKeys = Object.keys(detailsTableStyles);

      const sortedActual = [...actualKeys].sort((a, b) => a.localeCompare(b));
      const sortedExpected = [...expectedKeys].sort((a, b) => a.localeCompare(b));
      expect(sortedActual).toEqual(sortedExpected);
    });
  });
});
