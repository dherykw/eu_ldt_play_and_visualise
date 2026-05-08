// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Elena Mengual Mesa
 *   Victor J. Ruiperez
 */
export const SUPPORTED_LANGUAGES = ['en-GB', 'es-ES', 'fr-FR', 'de-DE'];
export const DEFAULT_LANGUAGE = 'en-GB';

export const LANGUAGE_FALLBACKS = {
  en: ['en-GB'],
  es: ['es-ES'],
  fr: ['fr-FR'],
  de: ['de-DE'],
  default: ['en-GB'],
};

const LANGUAGE_MAP: Record<string, string> = {
  en: 'en-GB',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
};

export const DETECTION_OPTIONS = {
  order: ['querystring', 'cookie', 'navigator'],
  caches: [],
  convertDetectedLanguage: (lng: string) => LANGUAGE_MAP[lng.substring(0, 2)] ?? lng,
};
