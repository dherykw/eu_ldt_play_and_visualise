// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render } from '@testing-library/react';
import type { GridRenderCellParams } from '@mui/x-data-grid';
import { renderCellWithEllipsis, renderTextWithEllipsis } from '../../../src/utils/ellipsis.utils';

describe('ellipsis.utils', () => {
  describe('renderCellWithEllipsis', () => {
    it('should render cell with ellipsis styles and title attribute', () => {
      const mockParams: GridRenderCellParams = {
        value: 'Very long text that should be truncated',
        id: '1',
        field: 'name',
        row: { id: '1', name: 'Test' },
        rowNode: {} as never,
        colDef: {} as never,
        cellMode: 'view',
        hasFocus: false,
        tabIndex: 0,
        api: {} as never,
        isEditable: false,
      };

      const { container } = render(renderCellWithEllipsis(mockParams));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toBeInTheDocument();
      expect(boxElement).toHaveAttribute('title', 'Very long text that should be truncated');
      expect(boxElement).toHaveTextContent('Very long text that should be truncated');
    });

    it('should handle null or undefined values', () => {
      const mockParams: GridRenderCellParams = {
        value: null,
        id: '1',
        field: 'name',
        row: { id: '1', name: null },
        rowNode: {} as never,
        colDef: {} as never,
        cellMode: 'view',
        hasFocus: false,
        tabIndex: 0,
        api: {} as never,
        isEditable: false,
      };

      const { container } = render(renderCellWithEllipsis(mockParams));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toBeInTheDocument();
      expect(boxElement).toHaveTextContent('');
    });

    it('should handle empty string values', () => {
      const mockParams: GridRenderCellParams = {
        value: '',
        id: '1',
        field: 'name',
        row: { id: '1', name: '' },
        rowNode: {} as never,
        colDef: {} as never,
        cellMode: 'view',
        hasFocus: false,
        tabIndex: 0,
        api: {} as never,
        isEditable: false,
      };

      const { container } = render(renderCellWithEllipsis(mockParams));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toBeInTheDocument();
      expect(boxElement).toHaveAttribute('title', '');
      expect(boxElement).toHaveTextContent('');
    });

    it('should apply correct styles for ellipsis', () => {
      const mockParams: GridRenderCellParams = {
        value: 'Test Value',
        id: '1',
        field: 'name',
        row: { id: '1', name: 'Test Value' },
        rowNode: {} as never,
        colDef: {} as never,
        cellMode: 'view',
        hasFocus: false,
        tabIndex: 0,
        api: {} as never,
        isEditable: false,
      };

      const { container } = render(renderCellWithEllipsis(mockParams));

      const boxElement = container.firstChild as HTMLElement;

      expect(boxElement.className).toContain('MuiBox-root');
    });
  });

  describe('renderTextWithEllipsis', () => {
    it('should render text with ellipsis styles and title attribute', () => {
      const { container } = render(renderTextWithEllipsis('Long option text'));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toBeInTheDocument();
      expect(boxElement).toHaveAttribute('title', 'Long option text');
      expect(boxElement).toHaveTextContent('Long option text');
    });

    it('should handle empty string', () => {
      const { container } = render(renderTextWithEllipsis(''));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toBeInTheDocument();
      expect(boxElement).toHaveAttribute('title', '');
      expect(boxElement).toHaveTextContent('');
    });

    it('should apply correct styles for ellipsis', () => {
      const { container } = render(renderTextWithEllipsis('Test'));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement.className).toContain('MuiBox-root');
    });

    it('should merge additional styles when provided', () => {
      const additionalSx = { color: 'red', fontSize: '14px' };
      const { container } = render(renderTextWithEllipsis('Test', additionalSx));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement.className).toContain('MuiBox-root');
    });

    it('should handle special characters in text', () => {
      const specialText = 'Text with <>&" special chars';
      const { container } = render(renderTextWithEllipsis(specialText));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toHaveAttribute('title', specialText);
      expect(boxElement).toHaveTextContent(specialText);
    });

    it('should handle very long text', () => {
      const longText = 'A'.repeat(1000);
      const { container } = render(renderTextWithEllipsis(longText));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toHaveAttribute('title', longText);
      expect(boxElement).toHaveTextContent(longText);
    });

    it('should render text with unicode characters', () => {
      const unicodeText = 'Test 你好 🌟 ñáéíóú';
      const { container } = render(renderTextWithEllipsis(unicodeText));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toHaveAttribute('title', unicodeText);
      expect(boxElement).toHaveTextContent(unicodeText);
    });

    it('should render without additional styles when not provided', () => {
      const { container } = render(renderTextWithEllipsis('Test'));

      const boxElement = container.firstChild as HTMLElement;
      expect(boxElement).toBeInTheDocument();
      expect(boxElement).toHaveAttribute('title', 'Test');
    });
  });
});
