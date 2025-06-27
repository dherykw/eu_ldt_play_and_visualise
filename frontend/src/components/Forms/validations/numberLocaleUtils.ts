const localeConfig: Record<string, { decimal: string; group: string }> = {
  'es-ES': { decimal: ',', group: '.' },
  'de-DE': { decimal: ',', group: '.' },
  'en-GB': { decimal: '.', group: ',' },
  'fr-FR': { decimal: ',', group: '\u202F' },
};

const defaultConfig = { decimal: '.', group: ',' };

export function parseLocalizedNumber(value: string | null | undefined, locale: string): number {
  if (value === null || value === undefined || value.trim() === '') {
    return NaN;
  }

  const config = localeConfig[locale] || defaultConfig;
  const { decimal: decimalSeparator, group: groupSeparator } = config;

  const escapedGroupSeparator = groupSeparator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const groupSeparatorRegex = new RegExp(escapedGroupSeparator, 'g');

  const normalizedValue = value.replace(groupSeparatorRegex, '').replace(decimalSeparator, '.');

  if (!/^-?\d*\.?\d+$/.test(normalizedValue) && !/^-?\d+\.?\d*$/.test(normalizedValue)) {
    return NaN;
  }

  return Number(normalizedValue);
}

export function formatLocalizedNumber(
  value: number | null | undefined,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '';
  }

  return new Intl.NumberFormat(locale, { useGrouping: true, ...options }).format(value);
}
