/** Picks the singular string for 1, otherwise interpolates {count} into the plural template. */
export function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : t(many, { count });
}

/** Replaces {placeholders} in a dictionary string. */
export function t(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
