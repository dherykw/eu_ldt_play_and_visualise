export const SUPPORTED_LANGUAGES = ['en-GB', 'es-ES', 'fr-FR', 'de-DE'];
export const DEFAULT_LANGUAGE = SUPPORTED_LANGUAGES.includes(
  import.meta.env.VITE_APP_DEFAULT_LANGUAGE,
)
  ? import.meta.env.VITE_APP_DEFAULT_LANGUAGE
  : 'en-GB';

export const LANGUAGE_FALLBACKS = {
  en: ['en-GB'],
  es: ['es-ES'],
  fr: ['fr-FR'],
  de: ['de-DE'],
  default: ['en-GB'],
};

export const DETECTION_OPTIONS = {
  order: ['querystring', 'cookie', 'localStorage', 'navigator'],
  caches: ['cookie', 'localStorage'],
};
