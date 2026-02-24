// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import i18n from 'i18next';
import i18nConfig from '../../../src/i18n/config';
import { i18n as setupI18n } from '../../../src/i18n';

jest.mock('i18next-http-backend', () => ({
  __esModule: true,
  default: {
    type: 'backend',
    read: jest.fn((_language, _namespace, callback) => callback(null, {})),
  },
}));

jest.mock('i18next-browser-languagedetector', () => ({
  __esModule: true,
  default: {
    type: 'languageDetector',
    detect: jest.fn(() => 'en'),
  },
}));

jest.mock('react-i18next', () => ({
  ...jest.requireActual('react-i18next'),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

describe('i18n setup', () => {
  it('should initialize i18n with expected configuration', async () => {
    await setupI18n;

    expect(i18n.options).toMatchObject(i18nConfig);
  });
});
