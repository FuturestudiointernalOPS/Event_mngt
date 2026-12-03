/**
 * Approves registrations one after the other through the existing single-approval route.
 * One refusal (a full category, a concurrent decision) does not stop the others.
 */
export async function approveMany(
  ids: string[],
  approve: (id: string) => Promise<unknown>,
): Promise<{ approved: number; failed: string[] }> {
  const failed: string[] = [];
  for (const id of ids) {
    try {
      await approve(id);
    } catch {
      failed.push(id);
    }
  }
  return { approved: ids.length - failed.length, failed };
}
