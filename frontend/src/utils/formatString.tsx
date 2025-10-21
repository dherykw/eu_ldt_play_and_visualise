export default function formatString(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
