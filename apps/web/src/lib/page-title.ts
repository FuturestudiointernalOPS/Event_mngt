let brand = 'Event Platform';
let observer: MutationObserver | null = null;

/** "Page heading · Organisation": the browser tab then says where you are. */
export function composeTitle(heading: string | null | undefined, organisation: string): string {
  const page = heading?.replace(/\s+/g, ' ').trim();
  return page && page !== organisation ? `${page} · ${organisation}` : organisation;
}

function apply(): void {
  const title = composeTitle(document.querySelector('h1')?.textContent, brand);
  if (document.title !== title) document.title = title;
}

export function setBrandTitle(organisation: string): void {
  brand = organisation;
  apply();
}

/** Follows the visible main heading, so no screen has to declare its own title. */
export function watchPageTitle(): () => void {
  observer?.disconnect();
  observer = new MutationObserver(apply);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  apply();
  return () => observer?.disconnect();
}
