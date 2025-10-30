// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { UseFormGetValues, FieldValues, Path, PathValue } from 'react-hook-form';

type InputValue = string | number;

interface UsePairedValidationProps<TFieldValues extends FieldValues> {
  leftFieldName: Path<TFieldValues>;
  rightFieldName: Path<TFieldValues>;
  comparisonFn: (leftValue: InputValue, rightValue: InputValue) => boolean;
  errorMessage: string;
  getValues: UseFormGetValues<TFieldValues>;
}

interface PairedValidationApi<TFieldValues extends FieldValues> {
  validateLeft: (value: PathValue<TFieldValues, Path<TFieldValues>>) => string | boolean;
  validateRight: (value: PathValue<TFieldValues, Path<TFieldValues>>) => string | boolean;
}

const usePairedValidation = <TFieldValues extends FieldValues>({
  leftFieldName,
  rightFieldName,
  comparisonFn,
  errorMessage,
  getValues,
}: UsePairedValidationProps<TFieldValues>): PairedValidationApi<TFieldValues> => {
  const normalize = (value: unknown): InputValue => {
    if (typeof value === 'number' || typeof value === 'string') {
      return value;
    }
    return '';
  };

  const validateLeft = (
    currentLeftValueInput: PathValue<TFieldValues, Path<TFieldValues>>,
  ): string | boolean => {
    const currentLeftValue = normalize(currentLeftValueInput);
    const currentRightValue = normalize(getValues(rightFieldName));

    if (!comparisonFn(currentLeftValue, currentRightValue)) {
      return errorMessage;
    }
    return true;
  };

  const validateRight = (
    currentRightValueInput: PathValue<TFieldValues, Path<TFieldValues>>,
  ): string | boolean => {
    const currentRightValue = normalize(currentRightValueInput);
    const currentLeftValue = normalize(getValues(leftFieldName));

    if (!comparisonFn(currentLeftValue, currentRightValue)) {
      return errorMessage;
    }
    return true;
  };

  return {
    validateLeft,
    validateRight,
  };
};

export default usePairedValidation;
