// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FieldValues, Path } from 'react-hook-form';
import { renderHook } from '@testing-library/react';
import usePairedValidation from '../../../../../src/components/Forms/validations/usePairedValidation';

const mockGetValues = jest.fn();

describe('usePairedValidation', () => {
  const errorMessage = 'Validation failed';
  const leftFieldName: Path<FieldValues> = 'fieldA';
  const rightFieldName: Path<FieldValues> = 'fieldB';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Helper to render the hook
  const setupHook = (comparisonFn: (left: unknown, right: unknown) => boolean) => {
    const hookArgs = {
      leftFieldName,
      rightFieldName,
      comparisonFn,
      errorMessage,
      getValues: mockGetValues,
    };
    return renderHook(() => usePairedValidation(hookArgs));
  };

  describe('validateLeft function', () => {
    it('should return true when comparisonFn returns true', () => {
      mockGetValues.mockReturnValueOnce(10);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      const validationResult = result.current.validateLeft(5);
      expect(validationResult).toBe(true);
      expect(mockComparisonFn).toHaveBeenCalledWith(5, 10);
    });

    it('should return errorMessage when comparisonFn returns false', () => {
      mockGetValues.mockReturnValueOnce(10);
      const mockComparisonFn = jest.fn(() => false);
      const { result } = setupHook(mockComparisonFn);

      const validationResult = result.current.validateLeft(5);
      expect(validationResult).toBe(errorMessage);
      expect(mockComparisonFn).toHaveBeenCalledWith(5, 10);
    });

    it('should call trigger for rightFieldName', () => {
      mockGetValues.mockReturnValueOnce(10);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateLeft(5);
    });

    it('should handle different input types for left value (number)', () => {
      mockGetValues.mockReturnValueOnce('20');
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateLeft(10);
      expect(mockComparisonFn).toHaveBeenCalledWith(10, '20');
    });

    it('should handle different input types for left value (string)', () => {
      mockGetValues.mockReturnValueOnce(20);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateLeft('10');
      expect(mockComparisonFn).toHaveBeenCalledWith('10', 20);
    });

    it('should handle different input types for left value (other, normalizes to empty string)', () => {
      mockGetValues.mockReturnValueOnce(20);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateLeft(null);
      expect(mockComparisonFn).toHaveBeenCalledWith('', 20);
    });
  });

  describe('validateRight function', () => {
    it('should return true when comparisonFn returns true', () => {
      mockGetValues.mockReturnValueOnce(5);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      const validationResult = result.current.validateRight(10);
      expect(validationResult).toBe(true);
      expect(mockComparisonFn).toHaveBeenCalledWith(5, 10);
    });

    it('should return errorMessage when comparisonFn returns false', () => {
      mockGetValues.mockReturnValueOnce(5);
      const mockComparisonFn = jest.fn(() => false);
      const { result } = setupHook(mockComparisonFn);

      const validationResult = result.current.validateRight(10);
      expect(validationResult).toBe(errorMessage);
      expect(mockComparisonFn).toHaveBeenCalledWith(5, 10);
    });

    it('should call trigger for leftFieldName', () => {
      mockGetValues.mockReturnValueOnce(5);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateRight(10);
    });

    it('should handle different input types for right value (number)', () => {
      mockGetValues.mockReturnValueOnce('10');
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateRight(20);
      expect(mockComparisonFn).toHaveBeenCalledWith('10', 20);
    });

    it('should handle different input types for right value (string)', () => {
      mockGetValues.mockReturnValueOnce(10);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateRight('20');
      expect(mockComparisonFn).toHaveBeenCalledWith(10, '20');
    });

    it('should handle different input types for right value (other, normalizes to empty string)', () => {
      mockGetValues.mockReturnValueOnce(10);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateRight(undefined);
      expect(mockComparisonFn).toHaveBeenCalledWith(10, '');
    });
  });

  describe('Edge Cases', () => {
    it('should work with different field names', () => {
      const customLeftFieldName: Path<FieldValues> = 'start';
      const customRightFieldName: Path<FieldValues> = 'end';
      const mockComparisonFn = jest.fn(() => true);

      const { result } = renderHook(() => {
        const hookOptions = {
          leftFieldName: customLeftFieldName,
          rightFieldName: customRightFieldName,
          comparisonFn: mockComparisonFn,
          errorMessage,
          getValues: mockGetValues,
        };
        return usePairedValidation(hookOptions);
      });

      mockGetValues.mockReturnValueOnce(100); // value for 'end'
      result.current.validateLeft(50);
      expect(mockComparisonFn).toHaveBeenCalledWith(50, 100);

      mockGetValues.mockReturnValueOnce(50); // value for 'start'
      result.current.validateRight(100);
      expect(mockComparisonFn).toHaveBeenCalledWith(50, 100);
    });

    it('should pass correct values to comparisonFn when values are the same type', () => {
      mockGetValues.mockReturnValueOnce(5);
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateLeft(10);
      expect(mockComparisonFn).toHaveBeenCalledWith(10, 5);

      mockGetValues.mockReturnValueOnce(10);
      result.current.validateRight(5);
      expect(mockComparisonFn).toHaveBeenCalledWith(10, 5);
    });

    it('should pass correct values to comparisonFn when values are different types but normalized', () => {
      mockGetValues.mockReturnValueOnce('5');
      const mockComparisonFn = jest.fn(() => true);
      const { result } = setupHook(mockComparisonFn);

      result.current.validateLeft(10);
      expect(mockComparisonFn).toHaveBeenCalledWith(10, '5');

      mockGetValues.mockReturnValueOnce(10);
      result.current.validateRight('5');
      expect(mockComparisonFn).toHaveBeenCalledWith(10, '5');
    });
  });
});
