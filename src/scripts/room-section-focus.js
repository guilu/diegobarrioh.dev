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

// Leave enough travel for the reading line to complete the last transition,
// including when the final section is shorter than the visible viewport.
export function maxFocusedViewTop(sections, pageHeight, viewportHeight) {
  const naturalEnd = Math.max(0, pageHeight - viewportHeight);
  if (viewportHeight <= 0) return naturalEnd;
  const valid = sections.filter((section) => section.sectionHeight > 0);
  if (!valid.length) return naturalEnd;
  const last = valid.at(-1);
  const previous = valid.at(-2);
  const focusEnd = previous
    ? (previous.sectionTop + previous.sectionHeight + last.sectionTop) / 2 + Math.max(1, viewportHeight * .12)
    : last.sectionTop + viewportHeight * .05;
  return Math.max(naturalEnd, focusEnd - viewportHeight * .45);
}

// Focused sections are drawn larger, scaled from the middle of the viewport, so
// they can spill over a neighbour. A neighbour starts to fade when the spill has
// used most of the blank space between both contents (which is enlarged with its
// section), and is gone by the time the texts would touch.
export function sectionOverlapOpacities(sections, scales, viewTop, viewportHeight) {
  const opacities = sections.map(() => 1);
  for (let i = 0; i < sections.length - 1; i++) {
    const current = sections[i], next = sections[i + 1];
    // Positive when the shared boundary sits above the middle of the viewport.
    const above = viewTop + viewportHeight / 2 - next.sectionTop;
    const spill = above * (scales[i + 1] - scales[i]);
    if (spill <= 0) continue;
    const blank = Math.max(1, (current.blankBottom || 0) * scales[i] + (next.blankTop || 0) * scales[i + 1]);
    const covered = above > 0 ? i : i + 1;
    opacities[covered] = Math.min(opacities[covered], 1 - smoothstep((spill / blank - .75) / .25));
  }
  return opacities;
}

// Scroll position that shows a block at the given scale (measured from the
// middle of the viewport) inside the area left free by the controls: centred
// when it fits, otherwise from its beginning.
export function framedViewTop({ top, height }, scale, viewportHeight, { safeTop, safeBottom }) {
  const free = viewportHeight - safeTop - safeBottom;
  const start = safeTop + Math.max(0, (free - height * scale) / 2);
  return top - viewportHeight / 2 - (start - viewportHeight / 2) / scale;
}
