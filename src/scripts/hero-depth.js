// Hero depth: the photo and each line of the hero copy sit on their own layer
// and drift by different amounts, so the band reads as a scene with depth, like
// the iPhone's spatial wallpapers. Nothing here moves layout: the script only
// writes three numbers to CSS custom properties on the hero, and the stylesheet
// turns each layer's depth into a transform.
//
//   --hx, --hy  pointer position over the viewport, -1..1, eased
//   --hs        how far the hero has scrolled out of view, 0..1
//
// With prefers-reduced-motion the variables stay at 0 and every layer at rest.

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Share of the hero that has scrolled above the top of the viewport.
export const scrollProgress = ({ top, height }) =>
  height > 0 ? clamp(-top / height, 0, 1) : 0;

// Pointer position mapped to -1..1 around the centre of the viewport.
export const pointerOffset = ({ x, y, width, height }) => ({
  x: width > 0 ? clamp((x / width) * 2 - 1, -1, 1) : 0,
  y: height > 0 ? clamp((y / height) * 2 - 1, -1, 1) : 0,
});

// One easing step towards the target; snaps once it is close enough to stop.
export const ease = (current, target, factor = 0.08) => {
  const next = current + (target - current) * factor;
  return Math.abs(target - next) < 0.001 ? target : next;
};

export const initHeroDepth = ({ window, document }) => {
  const hero = document.querySelector("[data-hero-depth]");
  if (!hero) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Only a mouse or trackpad follows the pointer; on touch, scroll alone.
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const target = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };
  let scroll = 0;
  let visible = true;
  let frame = 0;

  const write = () => {
    hero.style.setProperty("--hx", current.x.toFixed(4));
    hero.style.setProperty("--hy", current.y.toFixed(4));
    hero.style.setProperty("--hs", scroll.toFixed(4));
  };

  const tick = () => {
    frame = 0;
    current.x = ease(current.x, target.x);
    current.y = ease(current.y, target.y);
    write();
    if (current.x !== target.x || current.y !== target.y) schedule();
  };

  const schedule = () => {
    if (!frame && visible && !reduceMotion.matches) frame = window.requestAnimationFrame(tick);
  };

  const onScroll = () => {
    scroll = scrollProgress(hero.getBoundingClientRect());
    schedule();
  };

  const onPointerMove = (event) => {
    if (!finePointer.matches || event.pointerType === "touch") return;
    const offset = pointerOffset({
      x: event.clientX,
      y: event.clientY,
      width: window.innerWidth,
      height: window.innerHeight,
    });
    target.x = offset.x;
    target.y = offset.y;
    schedule();
  };

  // The pointer leaving the window lets the scene settle back to centre.
  const onPointerLeave = () => {
    target.x = 0;
    target.y = 0;
    schedule();
  };

  const reset = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    target.x = target.y = current.x = current.y = scroll = 0;
    write();
  };

  const onMotionChange = () => {
    if (reduceMotion.matches) reset();
    else onScroll();
  };

  // Off screen there is nothing to paint, so the loop stops.
  let observer = null;
  if ("IntersectionObserver" in window) {
    observer = new window.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) onScroll();
    });
    observer.observe(hero);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);
  reduceMotion.addEventListener?.("change", onMotionChange);

  hero.classList.add("has-depth");
  onScroll();

  return () => {
    reset();
    observer?.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    reduceMotion.removeEventListener?.("change", onMotionChange);
    hero.classList.remove("has-depth");
  };
};
