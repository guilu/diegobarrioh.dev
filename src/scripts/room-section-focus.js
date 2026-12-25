// A section eases in near the viewport and stays emphasized while its main
// content is being read, then eases out before the next section takes over.
export function sectionFocusWeight({ sectionTop, sectionHeight, viewTop, viewportHeight }) {
  if (sectionHeight <= 0 || viewportHeight <= 0) return 0;
  const sectionCenter = sectionTop + sectionHeight / 2;
  const viewCenter = viewTop + viewportHeight / 2;
  const readingArea = Math.max(0, (sectionHeight - viewportHeight * .45) / 2);
  const transition = Math.max(1, viewportHeight * .4);
  const distance = Math.max(0, Math.abs(viewCenter - sectionCenter) - readingArea);
  const amount = Math.max(0, Math.min(1, 1 - distance / transition));
  return amount * amount * (3 - 2 * amount);
}
