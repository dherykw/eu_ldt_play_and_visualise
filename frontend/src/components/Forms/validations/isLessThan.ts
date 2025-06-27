const isLessThan = (valAInput: string | number, valBInput: string | number): boolean => {
  const sValA = String(valAInput);
  const sValB = String(valBInput);

  if (sValA === '' || sValB === '') {
    return true;
  }

  const numA = parseFloat(sValA);
  const numB = parseFloat(sValB);

  if (Number.isNaN(numA) || Number.isNaN(numB)) {
    return true;
  }

  return numA < numB;
};

export default isLessThan;
