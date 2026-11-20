/** Words of a door search: every word must match somewhere on the person. */
export function searchTerms(query: string): string[] {
  return query
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 0)
    .slice(0, 5);
}
