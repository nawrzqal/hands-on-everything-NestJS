export const USERNAME_PATTERN = /^[\p{L}\p{N}._\-\s]+$/u;

export function normalizeUsername(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ar-SY');
}

export function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}
