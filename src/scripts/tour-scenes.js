// The guided tour as data, in page order so the camera never goes back.
// `target` is the id of a real element of the home page: a section, or a card
// inside a long one. The text lives in i18n under the same scene id.
// `hold` is how long the tour stays there, in milliseconds.
export const TOUR_SCENES = [
  { id: "intro", target: "home", hold: 5000 },
  { id: "experience", target: "experience", hold: 5500 },
  { id: "projects", target: "projects", hold: 5000 },
  { id: "skills", target: "skills", hold: 4500 },
  { id: "lab", target: "lab", hold: 5000 },
  { id: "skynet", target: "lab-skynet", hold: 5500 },
  { id: "contact", target: "contact", hold: 5000 },
];

// Time to cover a distance given in viewport heights: longer trips take longer,
// so skipping ahead never turns into a rush down the page.
export function tourTravelTime(viewports) {
  return Math.min(7000, Math.max(1800, 1500 + 1400 * Math.abs(viewports)));
}
