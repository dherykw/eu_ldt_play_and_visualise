export default function formatString(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .replaceAll('_', ' ')
    .toLowerCase()
    .replaceAll(/\b\w/g, (char) => char.toUpperCase());
}
