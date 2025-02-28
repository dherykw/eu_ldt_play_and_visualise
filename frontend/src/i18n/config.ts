import { InitOptions } from 'i18next';
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  LANGUAGE_FALLBACKS,
  DETECTION_OPTIONS,
} from './constants';

const i18nConfig: InitOptions = {
  supportedLngs: SUPPORTED_LANGUAGES,
  lng: DEFAULT_LANGUAGE,
  load: 'currentOnly',
  fallbackLng: LANGUAGE_FALLBACKS,
  debug: process.env.NODE_ENV === 'development',
  interpolation: {
    escapeValue: false,
  },
  backend: {
    loadPath: './assets/locales/{{lng}}.json',
  },
  detection: DETECTION_OPTIONS,
};

export default i18nConfig;
