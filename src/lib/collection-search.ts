export function matchesSearch(
  query: string,
  ...values: Array<string | undefined>
): boolean {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/);
  const content = values.filter(Boolean).join(' ').toLocaleLowerCase();
  return terms.every((term) => content.includes(term));
}
