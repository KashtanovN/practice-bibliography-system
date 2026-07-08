export interface CitationField {
  name: string;
  type: string;
}

export function formatCitation(
  template: string,
  fields: CitationField[],
  values: Record<string, unknown>,
  formatDate: (value: string) => string = defaultDateFormatter
): string {
  let result = template;

  for (const field of fields) {
    const value = values[field.name];
    const formattedValue = field.type === 'date' && value ? formatDate(String(value)) : value || '';
    result = result.replace(`{${field.name}}`, String(formattedValue));
  }

  return result
    .replace(/\{[^}]+\}/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.:;])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .trim();
}

function defaultDateFormatter(value: string): string {
  return new Date(value).toLocaleDateString('ru-RU');
}
