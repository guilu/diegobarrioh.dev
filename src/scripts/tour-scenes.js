// The guided tour as data, in page order so the camera never goes back.
//
// `target` is the id of a real element of the home page. With `card`, a short
// version of that element leaves the page and comes to the foreground: title,
// one sentence and technologies. Without it, the camera frames the element.
// `opening` is the travel time when the tour starts: to the face and back.
// `corridor` cards wait one behind the other, with their dates in sight.
// `slowest` is the least time a trip takes, when something arrives during it.
// `chapter` groups scenes in the progress marks, and `caption` is the text
// below; both are keys of `home.tour` in i18n. `hold` is how long the tour
// stays there, in milliseconds: it has to be enough to read the card.
export const TOUR_SCENES = [
  { target: "home", chapter: "intro", caption: "intro", travel: 3600, opening: 5400, hold: 3200 },
  { target: "facts", chapter: "facts", caption: "facts", travel: 3200, hold: 3800 },
  { corridor: true, target: "experience-1", card: true, chapter: "experience", caption: "experience", hold: 4200 },
  { corridor: true, target: "experience-2", card: true, chapter: "experience", caption: "experience", hold: 3600 },
  { corridor: true, target: "experience-3", card: true, chapter: "experience", caption: "career", hold: 3600 },
  { corridor: true, target: "experience-4", card: true, chapter: "experience", caption: "career", hold: 3600 },
  { target: "project-1", card: true, chapter: "projects", caption: "projects", hold: 4000 },
  { target: "project-2", card: true, chapter: "projects", caption: "projects", hold: 3600 },
  { target: "project-3", card: true, chapter: "projects", caption: "projects", hold: 3600 },
  { target: "skills", chapter: "skills", caption: "skills", slowest: 3000, hold: 3400 },
  { target: "skills-ai", card: true, chapter: "skills", caption: "skills", hold: 2800 },
  { target: "lab-akademia", card: true, chapter: "lab", caption: "lab", hold: 3000 },
  { target: "lab-tokenmeter", card: true, chapter: "lab", caption: "lab", hold: 2600 },
  { target: "lab-forma", card: true, chapter: "lab", caption: "lab", hold: 2800 },
  { target: "lab-skynet", card: true, chapter: "lab", caption: "skynet", hold: 4200 },
  { target: "lab-local-ai-lab", card: true, chapter: "lab", caption: "local", hold: 2800 },
  { target: "contact", chapter: "contact", caption: "contact", hold: 5000 },
];

export const TOUR_CHAPTERS = [...new Set(TOUR_SCENES.map(({ chapter }) => chapter))];

// Time to cover a distance given in viewport heights: longer trips take longer,
// so skipping ahead never turns into a rush down the page. Between cards the
// page is only the background, so the trip can be shorter.
export function tourTravelTime(viewports, card = false) {
  const distance = Math.abs(viewports);
  return card ? Math.min(2600, 1100 + 300 * distance) : Math.min(7000, Math.max(1800, 1500 + 1400 * distance));
}
