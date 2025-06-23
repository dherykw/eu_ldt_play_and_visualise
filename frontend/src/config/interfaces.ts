export interface Crumb {
  label: string;
  path?: string;
}

export enum IFilterOperator {
  LK = 'lk', // Like (for string partial matches)
  EQ = 'eq', // Equals (for exact matches)
}

export interface IFilter {
  field: string;
  op: IFilterOperator;
  value: string | number | boolean | (string | number | boolean)[];
}
