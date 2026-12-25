// The reading line chooses a section. Focus stays at 100% throughout that
// section and is handed smoothly to the next only around their boundary.
const smoothstep = (value) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

export function sectionFocusWeights(sections, viewTop, viewportHeight) {
  const weights = sections.map(() => 0);
  if (viewportHeight <= 0) return weights;
  const valid = sections.map((section, index) => ({ ...section, index }))
    .filter((section) => section.sectionHeight > 0);
  if (!valid.length) return weights;

  const readingLine = viewTop + viewportHeight * .45;
  const first = valid[0];
  const entranceStart = first.sectionTop - viewportHeight * .25;
  const entranceEnd = first.sectionTop + viewportHeight * .05;
  if (readingLine < entranceEnd) {
    weights[first.index] = smoothstep((readingLine - entranceStart) / (entranceEnd - entranceStart));
    return weights;
  }

  const halfTransition = Math.max(1, viewportHeight * .12);
  for (let i = 0; i < valid.length - 1; i++) {
    const current = valid[i], next = valid[i + 1];
    const boundary = (current.sectionTop + current.sectionHeight + next.sectionTop) / 2;
    if (readingLine < boundary - halfTransition) {
      weights[current.index] = 1;
      return weights;
    }
    if (readingLine <= boundary + halfTransition) {
      const nextWeight = smoothstep((readingLine - boundary + halfTransition) / (2 * halfTransition));
      weights[current.index] = 1 - nextWeight;
      weights[next.index] = nextWeight;
      return weights;
    }
  }
  weights[valid.at(-1).index] = 1;
  return weights;
}
