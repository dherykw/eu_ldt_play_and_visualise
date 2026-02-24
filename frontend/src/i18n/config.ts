// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Elena Mengual Mesa
 */
import { InitOptions } from 'i18next';
import { DETECTION_OPTIONS, LANGUAGE_FALLBACKS, SUPPORTED_LANGUAGES } from './constants';

const i18nConfig: InitOptions = {
  supportedLngs: SUPPORTED_LANGUAGES,
  load: 'currentOnly',
  fallbackLng: LANGUAGE_FALLBACKS,
  debug: process.env.NODE_ENV === 'development',
  showSupportNotice: false,
  interpolation: {
    escapeValue: false,
  },
  backend: {
    loadPath: `/assets/locales/{{lng}}.json`,
    requestOptions: { Cache: 'no-cache' },
  },
  detection: {
    ...DETECTION_OPTIONS,
    lookupCookie: 'i18next',
  },
};

export default i18nConfig;
