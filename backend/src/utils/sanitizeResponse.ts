import sanitizeHtml from 'sanitize-html';

export function sanitizeResponse(dataToSanitize: any): any {
  if (typeof dataToSanitize === 'string') {
    return sanitizeHtml(dataToSanitize, {
      allowedTags: [],
      allowedAttributes: {},
    });
  }
  if (Array.isArray(dataToSanitize)) {
    return dataToSanitize.map((item) => sanitizeResponse(item));
  }
  if (dataToSanitize instanceof Date) {
    return dataToSanitize.toISOString();
  }
  if (typeof dataToSanitize === 'object' && dataToSanitize !== null) {
    const sanitizedObject: { [key: string]: any } = {};
    Object.keys(dataToSanitize).forEach((key) => {
      sanitizedObject[key] = sanitizeResponse(dataToSanitize[key]);
    });
    return sanitizedObject;
  }
  return dataToSanitize;
}
