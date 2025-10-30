// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
const isLessThan = (valAInput: string | number, valBInput: string | number): boolean => {
  const sValA = String(valAInput);
  const sValB = String(valBInput);

  if (sValA === '' || sValB === '') {
    return true;
  }

  const numA = Number.parseFloat(sValA);
  const numB = Number.parseFloat(sValB);

  if (Number.isNaN(numA) || Number.isNaN(numB)) {
    return true;
  }

  return numA < numB;
};

export default isLessThan;
