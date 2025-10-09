const localeMap: { [key: string]: string } = {
  en: 'en-GB',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
};

export function getLocaleFromAccessToken(accessToken: string): string {
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split('.')[1], 'base64').toString()
    );
    const langCode = payload?.locale?.substring(0, 2);
    return localeMap[langCode] ?? 'en-GB';
  } catch {
    return 'en-GB';
  }
}
