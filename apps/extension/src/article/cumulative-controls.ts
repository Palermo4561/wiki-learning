export function insertCumulativeControls(document: Document, controls: HTMLElement): boolean {
  const heading = document.querySelector<HTMLElement>('#firstHeading');
  const header = heading?.closest('header') ?? heading;
  if (!header?.parentElement) return false;
  header.insertAdjacentElement('afterend', controls);
  return true;
}
