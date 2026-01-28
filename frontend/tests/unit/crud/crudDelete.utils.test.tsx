// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { render } from '@testing-library/react';
import { TFunction } from 'i18next';
import { getDeleteConfirmationContent } from '../../../src/crud/crudDelete.utils';

describe('crudDelete.utils', () => {
  describe('getDeleteConfirmationContent', () => {
    const mockTFn = jest.fn((key: string) => key);
    const mockT = mockTFn as unknown as TFunction<'translation', undefined>;

    beforeEach(() => {
      mockTFn.mockClear();
    });

    it('should return JSX with delete_body and delete_body_warning', () => {
      const domainKey = 'domains.dataLayers';
      const result = getDeleteConfirmationContent(mockT, domainKey);

      const { container } = render(result);

      expect(mockTFn).toHaveBeenCalledWith('domains.dataLayers.delete_body');
      expect(mockTFn).toHaveBeenCalledWith('domains.dataLayers.delete_body_warning');
      expect(container.textContent).toContain('domains.dataLayers.delete_body');
      expect(container.textContent).toContain('domains.dataLayers.delete_body_warning');
    });

    it('should render with br element between texts', () => {
      const domainKey = 'domains.municipalities';
      const result = getDeleteConfirmationContent(mockT, domainKey);

      const { container } = render(result);
      const br = container.querySelector('br');

      expect(br).toBeInTheDocument();
    });

    it('should work with different domain keys', () => {
      const testCases = [
        'domains.dataLayers',
        'domains.municipalities',
        'domains.plots',
        'domains.datasources',
      ];

      testCases.forEach((domainKey) => {
        mockTFn.mockClear();
        const result = getDeleteConfirmationContent(mockT, domainKey);

        const { container } = render(result);

        expect(mockTFn).toHaveBeenCalledWith(`${domainKey}.delete_body`);
        expect(mockTFn).toHaveBeenCalledWith(`${domainKey}.delete_body_warning`);
        expect(container.textContent).toContain(`${domainKey}.delete_body`);
        expect(container.textContent).toContain(`${domainKey}.delete_body_warning`);
      });
    });

    it('should return a React element', () => {
      const domainKey = 'domains.plots';
      const result = getDeleteConfirmationContent(mockT, domainKey);

      expect(result).toBeDefined();
      expect(result.type).toBeDefined();
    });

    it('should call translation function exactly twice', () => {
      const domainKey = 'domains.test';
      getDeleteConfirmationContent(mockT, domainKey);

      expect(mockTFn).toHaveBeenCalledTimes(2);
    });
  });
});
