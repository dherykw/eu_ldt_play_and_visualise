const API_URL: string = 'http://localhost:3000/api';

export default API_URL;

export enum SourceType {
  EU_LDT_DATA_PLATFORM = 'EU_LDT_DATA_PLATFORM',
  EU_LDT_USE_CASES_SCENARIOS = 'EU_LDT_USE_CASES_&_SCENARIOS',
  EXTERNAL = 'EXTERNAL',
}

// Security types
export enum SecurityType {
  EU_LDT_IDENTITY_MANAGEMENT = 'EU_LDT_IDENTITY_MANAGEMENT',
  EXTERNAL_OAUTH2 = 'EXTERNAL_OAUTH2',
}
