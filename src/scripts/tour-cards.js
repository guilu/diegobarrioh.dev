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
