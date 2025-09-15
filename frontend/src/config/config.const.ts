export enum SourceType {
  EU_LDT_DATA_PLATFORM = 'EU_LDT_DATA_PLATFORM',
  EU_LDT_USE_CASES_SCENARIOS = 'EU_LDT_USE_CASES_&_SCENARIOS',
  EXTERNAL = 'EXTERNAL',
}

export enum SecurityType {
  EU_LDT_IDENTITY_MANAGEMENT = 'EU_LDT_IDENTITY_MANAGEMENT',
  EXTERNAL_OAUTH2 = 'EXTERNAL_OAUTH2',
  OTHER = 'OTHER',
}

export const MAX_LENGTH_FIELDS = {
  MEDIUM: 50,
  LONG: 160,
};

export const MAP_MODES = {
  SUMMARY: 'summary',
  COMPARE: 'compare',
  LAYERS: 'layers',
  LANGUAGE: 'language',
  MAP_SETTINGS: 'mapSettings',
  TWO_D_VIEW: '2Dview',
  THREE_D_VIEW: '3Dview',
  FIRST_PERSON_VIEW: '1stPersonView',
};
