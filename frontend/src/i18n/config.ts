import { InitOptions } from 'i18next';
import {
  DEFAULT_LANGUAGE,
  DETECTION_OPTIONS,
  LANGUAGE_FALLBACKS,
  SUPPORTED_LANGUAGES,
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
    loadPath: `${import.meta.env.BASE_URL}assets/locales/{{lng}}.json`,
  },
  detection: DETECTION_OPTIONS,
};

export default i18nConfig;
