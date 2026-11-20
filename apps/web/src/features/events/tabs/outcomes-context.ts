/** The slice of the event outlet context the outcomes tab reads. */
export interface EventOutcomeOutletContext {
  slug: string;
  eventId: string;
  can: (capability: string) => boolean;
}
