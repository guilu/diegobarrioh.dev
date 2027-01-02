// A short version of each page card, floating in the 3D room. The card lifts off
// its place on the page, stops in front of the camera and leaves past it.
// `inward` goes 0..1 from the page to the foreground; `outward` 0..1 from the
// foreground to behind the camera.
const SENTENCE = ".tl-impact, .proj-sub, .proj-body > p";

export function buildTourCard(source) {
  const card = document.createElement("article");
  card.className = "tour-card";
  const parts = [".tl-period", "h3", SENTENCE, ".taglist"]
    .map((selector) => source.querySelector(selector)).filter(Boolean);
  card.append(...parts.map((part) => part.cloneNode(true)));
  // The page behind already has this text and its links for the keyboard.
  card.setAttribute("aria-hidden", "true");
  card.querySelectorAll("a").forEach((link) => { link.tabIndex = -1; });
  card.querySelectorAll("[style]").forEach((part) => part.removeAttribute("style"));
  return card;
}

const clamp = (value) => Math.max(0, Math.min(1, value));
const mix = (from, to, t) => from + (to - from) * t;

// Where a card is, from its place on the page (`home`) and the point in front of
// the camera (`front`), both { x, y, z, scale } in room units.
export function tourCardPose({ inward, outward }, home, front, cameraZ) {
  // Lift off first and then travel, so that it clears the rest of the page.
  const lift = 1 - (1 - inward) * (1 - inward);
  return {
    x: mix(home.x, front.x, inward) - outward * outward * front.width * .55,
    y: mix(home.y, front.y, inward),
    z: mix(mix(home.z, front.z, lift), cameraZ, outward * .8),
    scale: mix(home.scale, front.scale, inward),
    opacity: clamp(inward * 4) * clamp(1 - outward * 1.7),
  };
}

// A corridor of cards, one behind the other. `ahead` is how many places a card
// still has in front of it: 0 is the foreground, and towards -1 it goes past the
// camera. Returns where it is seen, in pixels from the centre of the screen and
// with `scale` 1 at the foreground; `top` is the upper edge of the front card.
export function corridorPose(ahead, side, height, { top, peek, sway }) {
  const scale = 1 / (1 + .22 * ahead);
  return {
    scale,
    x: side * sway * Math.min(1, ahead),
    y: top + peek * ahead * (1 - .08 * Math.min(ahead, 3)) - height * scale / 2,
    ink: 1 - .45 * clamp(ahead),
    opacity: clamp((3.4 - ahead) / .8),
  };
}

// Travel curve: sets off quickly and brakes softly.
export function brake(t) {
  const v = 1 - (1 - t) ** 1.6;
  return v * v * v * (v * (6 * v - 15) + 10);
}
