import { hasRoomDragStarted } from "./room-pointer.js";
import { framedViewTop, maxFocusedViewTop, sectionFocusWeights, sectionOverlapOpacities } from "./room-section-focus.js";
import { createTourDirector } from "./tour-director.js";
import { brake, buildTourCard, corridorPose, tourCardPose } from "./tour-cards.js";
import { TOUR_CHAPTERS, TOUR_SCENES, tourTravelTime } from "./tour-scenes.js";

// Height kept free at the bottom of the viewport for the guided tour bar.
// It is compact on narrow screens, at the same width as in the stylesheet.
const tourBarSpace = (width) => (width <= 900 ? 150 : 220);
// How visible the rest of the page stays while the tour shows one part of it.
const TOUR_DIMMED = .3;
// Where the face is in dbh-wall.jpg, as a share of its size.
const FACE = { x: .52, y: .45 };

export function initRoomExperience() {
  const open = document.querySelector('[data-room-open]');
  const room = document.querySelector('[data-room]');
  const close = document.querySelector('[data-room-close]');
  const container = document.querySelector('[data-room-canvas]');
  const stage = document.querySelector('[data-room-stage]');
  const status = document.querySelector('[data-room-status]');
  const cube = document.querySelector('[data-room-cube]');
  const cubeShape = document.querySelector('[data-room-cube-shape]');
  const reset = document.querySelector('[data-room-reset]');
  const zoomIn = document.querySelector('[data-room-zoom-in]');
  const zoomOut = document.querySelector('[data-room-zoom-out]');
  const main = document.querySelector('main#main');
  const nav = document.querySelector('[data-nav-root]');
  if (!open || !room || !close || !container || !stage || !status || !cube || !cubeShape || !reset || !zoomIn || !zoomOut || !main || !nav) return;
  const tourBar = document.querySelector('[data-tour-bar]');
  const tourCaption = document.querySelector('[data-tour-caption]');
  const tourStep = document.querySelector('[data-tour-step]');
  const tourPlay = document.querySelector('[data-tour-play]');
  const tourChapters = document.querySelector('[data-tour-chapters]');
  const tourPrevious = document.querySelector('[data-tour-previous]');
  const tourPlayLabel = document.querySelector('[data-tour-play-label]');
  const tourNext = document.querySelector('[data-tour-next]');
  const tourExit = document.querySelector('[data-tour-exit]');
  const tourInvite = document.querySelector('[data-tour-invite]');
  if (!tourBar || !tourCaption || !tourStep || !tourPlay || !tourPlayLabel || !tourNext || !tourPrevious || !tourChapters || !tourExit) return;
  const tourText = JSON.parse(tourBar.dataset.tourText);
  const es = document.documentElement.lang.startsWith('es');
  let cleanup = () => {}, generation = 0, previousOverflow = '', inerted = [];
  // Keep keyboard and screen readers out of the page behind the overlay. The
  // consent banner is painted above it, so that one stays usable.
  function lockBackground() {
    inerted = Array.from(document.body.children)
      .filter((el) => el !== room && !el.inert && !el.matches('[data-consent-banner], script'));
    inerted.forEach((el) => { el.inert = true; });
    document.documentElement.classList.add('room-open');
  }
  function unlockBackground() {
    document.documentElement.classList.remove('room-open');
    inerted.forEach((el) => { el.inert = false; }); inerted = []; }
  function exit() {
    generation++; cleanup(); cleanup = () => {};
    stage.replaceChildren(); container.replaceChildren(); room.hidden = true; tourBar.hidden = true; unlockBackground();
    document.body.style.overflow = previousOverflow; open.focus();
  }
  close.addEventListener('click', exit); tourExit.addEventListener('click', exit);
  document.addEventListener('keydown', (event) => { if (!room.hidden && event.key === 'Escape') exit(); });
  open.addEventListener('click', () => launch(false));
  tourInvite?.addEventListener('click', () => launch(true));
  async function launch(withTour) {
    // A second scene over the first would leave the page scroll locked on exit.
    if (!room.hidden) return;
    const current = ++generation;
    previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    room.hidden = false; room.scrollTop = 0; lockBackground(); close.focus({ preventScroll: true });
    status.classList.remove('room-error');
    status.textContent = es ? 'Scroll: recorrer · Arrastrar: rotar · Botón derecho: desplazar' : 'Scroll: explore · Drag: rotate · Right drag: pan';
    let renderer;
    try {
      const [THREE, css3d] = await Promise.all([import('three'), import('three/addons/renderers/CSS3DRenderer.js')]);
      if (current !== generation) return;
      const page = document.createElement('div'); page.className = 'room-page';
      const navCopy = nav.cloneNode(true), mainCopy = main.cloneNode(true);
      navCopy.inert = false; mainCopy.inert = false;
      // A local background lets the original lighten blend work in the CSS3D
      // layer, which cannot blend directly with the separate WebGL canvas.
      const portrait = mainCopy.querySelector('.hero-photo');
      if (portrait) {
        const surface = document.createElement('div');
        surface.className = 'hero-photo room-photo-surface';
        const photo = portrait.cloneNode(true);
        photo.className = 'room-photo-image room-photo-original';
        const lightPhoto = photo.cloneNode(true);
        lightPhoto.className = 'room-photo-image room-photo-light';
        lightPhoto.src = '/img/dbh-portrait-transparent.png';
        surface.append(photo, lightPhoto);
        portrait.after(surface);
      }
      mainCopy.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      const targets = new Map();
      [navCopy, mainCopy].forEach((copy) => {
        if (copy.id) { targets.set(copy.id, copy); copy.removeAttribute('id'); }
        copy.querySelectorAll('[id]').forEach((el) => { targets.set(el.id, el); el.removeAttribute('id'); });
      });
      page.append(navCopy, mainCopy);
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.appendChild(renderer.domElement);
      const cssRenderer = new css3d.CSS3DRenderer();
      stage.appendChild(cssRenderer.domElement);
      const scene = new THREE.Scene(), cssScene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 1, 100000);
      const pageObject = new css3d.CSS3DObject(page); cssScene.add(pageObject);
      const geometries = [], materials = [];
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let width = 0, height = 0, pageHeight = 0, maxViewTop = 0, distance = 0, intro = 0, lateral = 0, wallGroup;
      let yaw = 0, pitch = 0, zoom = 1, drag = null, suppressClick = false;
      const pan = new THREE.Vector3();
      // While the tour moves, this holds the exact position; scrollTop only
      // follows it, because browsers round it and the camera would shake.
      // `tourDim` is how much the tour darkens the rest of the page, `tourFloat`
      // how much a floating card has taken over from it, and `tourPush` how far
      // the camera has gone through the cover.
      let tourDim = 0, tourFloat = 0, tourPush = 0, tourZooming = false, closeUp = 0;
      // `tourDrift` is the slow approach while the tour rests on a scene.
      let tourDrift = 0, corridorTop = 0, corridorShift = 0;
      const cards = new Map(), corridor = [], arrivals = new Map();
      let tourScroll = null, tourFrom = null, tourFrame = 0, tourTime = 0;
      const viewScroll = () => tourScroll ?? room.scrollTop;
      const sections = Array.from(mainCopy.querySelectorAll(':scope > section'));
      const cover = mainCopy.querySelector(':scope > header');
      let sectionLayout = [];
      // offsetTop is unaffected by 3D transforms, so remeasuring does not make
      // the focus animation feed back into the scroll positions.
      function offsetFromPage(element) {
        let top = 0;
        for (let node = element; node && node !== page; node = node.offsetParent) top += node.offsetTop || 0;
        return top;
      }
      function measureSections() {
        sectionLayout = sections.map((element) => ({ element, sectionTop: offsetFromPage(element), sectionHeight: element.offsetHeight, contentWidth: element.querySelector('.container')?.offsetWidth || element.offsetWidth, ...blankEdges(element) }));
      }
      // Empty space above and below a section's content: how far a neighbour can
      // grow over it before the two texts touch.
      function blankEdges(element) {
        const content = element.querySelector('.container');
        if (!content) return { blankTop: 0, blankBottom: 0 };
        const { paddingTop, paddingBottom } = getComputedStyle(content);
        const top = offsetFromPage(content) - offsetFromPage(element);
        return {
          blankTop: top + parseFloat(paddingTop),
          blankBottom: Math.max(0, element.offsetHeight - top - content.offsetHeight) + parseFloat(paddingBottom),
        };
      }
      // Bring the content nearer while keeping its full width on screen.
      function focusForward(contentWidth, cameraZ) {
        const maxForward = Math.max(0, cameraZ - contentWidth * distance / (width * .94));
        return Math.max(0, Math.min(cameraZ * .42, distance * .65, maxForward));
      }
      // Faded through a variable that the texts read: opacity on the section
      // itself would flatten its 3D and make the titles jump.
      function setFade(element, value) {
        if (value > .995) element.style.removeProperty('--tour-fade');
        else element.style.setProperty('--tour-fade', value.toFixed(2));
      }
      function dimSections(weights) {
        // The dates down the corridor need a quieter page behind them.
        const dimmed = TOUR_DIMMED * (1 - .5 * Math.max(0, ...corridor.map(({ seen }) => seen)));
        sectionLayout.forEach(({ element }, index) => setFade(element, 1 - (1 - dimmed) * tourDim * (1 - weights[index] * (1 - tourFloat))));
        // The cover comes towards the camera and fades as it goes past.
        if (cover) {
          const fade = Math.max(0, 1 - tourPush * 1.5);
          setFade(cover, fade);
          cover.style.visibility = fade < .01 ? 'hidden' : '';
          // The header goes first: the photo passes in front of it and, once
          // transparent, would show it again. Near the face it would be cut off.
          const header = Math.max(0, 1 - tourPush * 8 - closeUp * 1.6);
          navCopy.style.opacity = header < 1 ? header.toFixed(2) : '';
          navCopy.style.visibility = header < .01 ? 'hidden' : '';
          cover.style.transform = tourPush ? `translateZ(${(tourPush * camera.position.z * .7).toFixed(1)}px)` : '';
        }
      }
      // Places the floating cards in front of the camera, whatever it is doing.
      function placeCards() {
        cards.forEach((card) => {
          const { object, source } = card;
          const inward = card.side ? card.seen : card.inward, outward = card.side ? Math.max(0, -card.ahead) : card.outward;
          const shown = inward > .001 && outward < .999;
          object.visible = shown;
          // The original leaves an empty place while its card is out.
          const away = shown ? inward * (1 - outward) : 0;
          if (away) source.style.setProperty('--tour-fade', (TOUR_DIMMED * (1 - Math.min(1, away * 2))).toFixed(2));
          else source.style.removeProperty('--tour-fade');
          if (!shown) return;
          const home = {
            x: card.left + card.width / 2 - width / 2, y: pageHeight / 2 - card.top - card.height / 2, z: 0,
            // Wide cards start smaller than their original, so they always grow.
            scale: Math.min(card.width / card.cardWidth, .8),
          };
          // Nearer than the page even when this is not pushed back, and scaled
          // down to match, so the text is seen at its natural size.
          const near = .8 * (1 - .05 * tourDrift), centre = frontCentre();
          const point = new THREE.Vector3(0, (centre - (card.side ? corridorShift : 0)) * near, -distance * near)
            .applyQuaternion(camera.quaternion).add(camera.position);
          const pose = tourCardPose(card.side ? { inward: 1, outward } : card, home, { x: point.x, y: point.y, z: point.z, scale: near, width }, camera.position.z);
          if (card.side) {
            pose.opacity *= inward;
            let ink = 1;
            if (card.ahead > 0) {
              const narrow = width <= 900;
              const place = corridorPose(card.ahead, card.side, card.cardHeight, { top: centre - corridorShift + corridorTop, peek: narrow ? 50 : 54, sway: narrow ? width * .05 : Math.min(200, width * .14) });
              // Farther away by as much as it has to look smaller.
              const away = near / place.scale;
              point.set(place.x * away, place.y * away, -distance * away).applyQuaternion(camera.quaternion).add(camera.position);
              Object.assign(pose, { x: point.x, y: point.y, z: point.z, scale: near, opacity: place.opacity * inward });
              ink = place.ink;
            }
            object.element.style.setProperty('--card-ink', ink.toFixed(2));
            // The nearest on top, also where the browser does not sort by depth.
            object.element.style.zIndex = String(Math.round(50 - card.ahead * 10));
          }
          object.position.set(pose.x, pose.y, pose.z);
          object.quaternion.copy(camera.quaternion);
          object.scale.setScalar(pose.scale);
          object.element.style.opacity = pose.opacity.toFixed(3);
        });
      }
      // Height of the centre of the free space above the bar, from that of the screen.
      function frontCentre() { return tourBarSpace(width) / 2 * (width <= 900 || height <= 700 ? 1 : .5); }
      // The figures come from the back and the technologies rise, one by one.
      function placeArrivals() {
        arrivals.forEach((items, target) => items.forEach((item) => {
          const { element, place, seen } = item, left = 1 - place;
          if (place === 1 && seen === 1) {
            if (item.moved) { element.style.transform = ''; element.style.removeProperty('--tour-fade'); item.moved = false; }
            return;
          }
          item.moved = true;
          element.style.transform = target === 'facts'
            ? `translateZ(${(-distance * left).toFixed(1)}px)`
            : `translate3d(0, ${(110 * left).toFixed(1)}px, ${(-240 * left).toFixed(1)}px) rotateX(${(-50 * left).toFixed(2)}deg)`;
          const section = parseFloat(element.closest('section').style.getPropertyValue('--tour-fade')) || 1;
          element.style.setProperty('--tour-fade', (seen * section).toFixed(2));
        }));
      }
      function focusSections(viewTop, reveal, viewYaw) {
        const weights = sectionFocusWeights(sectionLayout, viewTop, height);
        const angle = Math.max(-.7, Math.min(.7, viewYaw));
        const scales = [];
        dimSections(weights);
        sectionLayout.forEach(({ element, contentWidth }, index) => {
          const weight = reduced.matches ? 0 : reveal * weights[index] * (1 - tourFloat * .9);
          const forward = focusForward(contentWidth, camera.position.z);
          const centerX = Math.max(-width * .75, Math.min(width * .75, camera.position.x - Math.tan(angle) * (camera.position.z - forward)));
          scales[index] = weight < .001 ? 1 : camera.position.z / (camera.position.z - forward * weight);
          if (weight < .001) {
            element.style.transform = '';
            element.style.zIndex = '';
            element.style.willChange = '';
            return;
          }
          // Every section keeps its layout position; only the active one moves
          // toward the camera and turns to face it while the user scrolls.
          element.style.transform = `translate3d(${(centerX * weight).toFixed(2)}px, 0, ${(forward * weight).toFixed(2)}px) rotateY(${(angle * weight).toFixed(4)}rad)`;
          element.style.zIndex = '1';
          element.style.willChange = 'transform';
        });
        // The enlarged section can grow over its neighbour; fade that one out.
        sectionOverlapOpacities(sectionLayout, scales, viewTop, height).forEach((opacity, index) => {
          const { style } = sectionLayout[index].element;
          style.opacity = opacity < 1 ? opacity.toFixed(3) : '';
          style.visibility = opacity === 0 ? 'hidden' : '';
        });
      }
      function panel(w, h, color, x, y, z, ry = 0, rx = 0) {
        const geometry = new THREE.PlaneGeometry(w, h), material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
        geometries.push(geometry); materials.push(material);
        const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0); wallGroup.add(mesh);
      }
      function disposeWalls() {
        if (wallGroup) scene.remove(wallGroup);
        geometries.splice(0).forEach((g) => g.dispose()); materials.splice(0).forEach((m) => m.dispose());
      }
      function render() {
        const scroll = viewScroll();
        const entry = Math.min(1, scroll / Math.max(1, intro));
        // Ease into the reference view: pull back, then look slightly right so
        // the page sits at an angle on the left while the vertical tour begins.
        const reveal = reduced.matches ? 0 : entry * entry * (3 - 2 * entry);
        const down = Math.max(0, Math.min(maxViewTop, scroll - intro));
        const depth = reveal * distance * .40;
        const viewYaw = yaw - reveal * .13;
        // Orbit around the point currently being explored, rather than turning
        // the camera in place and losing the page when selecting a side.
        const radius = (distance + depth) / (zoom * (1 + .03 * tourDrift));
        camera.position.set(
          lateral + reveal * Math.max(0, width * .18 - 56) + Math.sin(viewYaw) * Math.cos(pitch) * radius,
          pageHeight / 2 - height / 2 - down - Math.sin(pitch) * radius,
          Math.cos(viewYaw) * Math.cos(pitch) * radius,
        ).add(pan);
        camera.rotation.set(pitch, viewYaw, 0, 'YXZ');
        cubeShape.style.transform = `rotateX(${(-20 - pitch * 180 / Math.PI).toFixed(2)}deg) rotateY(${(35 - viewYaw * 180 / Math.PI).toFixed(2)}deg)`;
        focusSections(down, reveal, viewYaw);
        const separation = reduced.matches ? 0 : Math.min(1, Math.hypot(viewYaw, pitch) / .35);
        // The tour starts close to the portrait, which needs its own background.
        page.classList.toggle('is-spatial', separation > .001 || (tourScroll !== null && !reduced.matches));
        page.style.setProperty('--room-text-depth', String(separation));
        placeCards(); placeArrivals();
        renderer.render(scene, camera); cssRenderer.render(cssScene, camera);
      }
      function resize() {
        width = stage.clientWidth; height = stage.clientHeight;
        if (!width || !height) return;
        page.style.width = `${width}px`;
        // CSS3DRenderer attaches objects during render. Measure only after the
        // cloned page is in the DOM, otherwise its height is zero on first entry.
        cssRenderer.setSize(width, height);
        cssRenderer.render(cssScene, camera);
        pageHeight = Math.max(height, page.offsetHeight);
        measureSections(); measureCards();
        maxViewTop = maxFocusedViewTop(sectionLayout, pageHeight, height);
        distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
        intro = height * .8;
        // The last scene has to clear the tour bar, so it may need more travel.
        maxViewTop = Math.max(maxViewTop, sceneScroll(TOUR_SCENES.at(-1)) - intro);
        room.style.setProperty('--room-travel', `${intro + maxViewTop}px`);
        camera.aspect = width / height; camera.far = Math.max(100000, pageHeight * 4); camera.updateProjectionMatrix();
        renderer.setSize(width, height, false); cssRenderer.setSize(width, height);
        const root = getComputedStyle(document.documentElement);
        const bg = root.getPropertyValue('--bg').trim();
        scene.background = new THREE.Color(bg); disposeWalls(); wallGroup = new THREE.Group(); scene.add(wallGroup);
        const roomWidth = width * 2.4, roomHeight = pageHeight + height, roomDepth = distance * 10;
        panel(roomDepth, roomHeight, bg, -roomWidth / 2, 0, distance / 2, Math.PI / 2);
        panel(roomDepth, roomHeight, bg, roomWidth / 2, 0, distance / 2, Math.PI / 2);
        panel(roomWidth, roomDepth, bg, 0, -roomHeight / 2, distance / 2, 0, Math.PI / 2);
        panel(roomWidth, roomDepth, bg, 0, roomHeight / 2, distance / 2, 0, Math.PI / 2);
        if (director.state === 'playing' || director.state === 'paused') placeTour(); else render();
      }
      // --- Guided tour -----------------------------------------------------
      const director = createTourDirector({ scenes: TOUR_SCENES, travelTime, manual: reduced.matches, onChange: onTourChange });
      let tourScene = -1;
      function travelTime(scene) { return (opening && scene.opening) ?? scene.travel ?? Math.max(scene.slowest ?? 0, tourTravelTime((sceneScroll(scene) - viewScroll()) / height, scene.card)); }
      TOUR_SCENES.filter(({ card }) => card).forEach(({ target, corridor: queued }) => {
        const source = targets.get(target);
        if (!source) return;
        const object = new css3d.CSS3DObject(buildTourCard(source));
        object.visible = false; cssScene.add(object);
        const card = { object, source, inward: 0, outward: 0, ahead: 0, seen: 0, side: 0 };
        if (queued) { object.element.classList.add('tour-card--dated'); card.side = corridor.length % 2 ? -1 : 1; corridor.push(card); }
        cards.set(target, card);
      });
      [['facts', '.metric, .hero-companies'], ['skills', '.stack-group']].forEach(([target, selector]) => {
        arrivals.set(target, Array.from(targets.get(target)?.querySelectorAll(selector) ?? [], (element) => ({ element, place: 1, seen: 1 })));
      });
      function measureCards() {
        cards.forEach((card) => {
          let left = 0;
          for (let node = card.source; node && node !== page; node = node.offsetParent) left += node.offsetLeft || 0;
          const cardWidth = Math.min(width * .88, 680);
          card.object.element.style.width = `${cardWidth}px`;
          card.object.visible = true;
          Object.assign(card, { left, cardWidth, top: offsetFromPage(card.source), width: card.source.offsetWidth, height: card.source.offsetHeight });
        });
        // A card only has a height once it has been drawn.
        cssRenderer.render(cssScene, camera);
        cards.forEach((card) => { card.cardHeight = card.object.element.offsetHeight; card.object.visible = false; });
      }
      function sceneScroll({ target, card }) {
        const element = targets.get(target);
        // Behind a floating card the page only has to show where it came from.
        if (card) return intro + Math.max(0, Math.min(maxViewTop, offsetFromPage(element) + element.offsetHeight / 2 - height / 2));
        const layout = sectionLayout.find((section) => section.element.contains(element));
        // The cover is a header, not one of the focused sections: a half-open
        // entrance keeps it large and already shows the depth of the room.
        if (!layout) return reduced.matches ? 0 : intro * .5;
        const content = element.querySelector('.container') || element;
        const { paddingTop, paddingBottom } = getComputedStyle(content);
        const top = offsetFromPage(content) + parseFloat(paddingTop);
        const contentHeight = content.offsetHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
        const cameraZ = distance * 1.4 * Math.cos(.13);
        const scale = reduced.matches ? 1 : distance / (cameraZ - focusForward(layout.contentWidth, cameraZ));
        const viewTop = framedViewTop({ top, height: contentHeight }, scale, height, { safeTop: height * .06, safeBottom: tourBarSpace(width) });
        return intro + Math.max(0, viewTop);
      }
      function placeTour() {
        const t = director.progress;
        let eased = brake(t);
        if (director.index > 0) opening = null;
        if (opening) eased = placeOpening(t); else closeUp = 0;
        const mix = (from, to) => from + (to - from) * eased;
        // Leaving the cover, the camera goes through it before it goes down.
        const late = Math.max(0, (t - .3) / .7), down = late * late * (3 - 2 * late);
        const through = director.index === 1 && tourFrom.push < 1;
        tourScroll = tourFrom.scroll + (sceneScroll(director.scene) - tourFrom.scroll) * (through ? down : eased);
        tourPush = through ? tourFrom.push + (1 - tourFrom.push) * Math.min(1, t * 1.5) ** 2 : mix(tourFrom.push, director.index > 0 ? 1 : 0);
        tourFloat = mix(tourFrom.float, director.scene.card ? 1 : 0);
        if (t === 1) tourZooming = false;
        // One leaves before the next arrives, or their texts would mix.
        const arriving = tourFrom.float ? Math.max(0, (eased - .22) / .78) : eased;
        placeCorridor(eased, arriving);
        placeStaged(t, eased);
        const rest = director.rest;
        // Starts from standstill, then goes on at a steady pace.
        tourDrift = t < 1 ? tourFrom.drift * (1 - eased) : rest * rest / (rest + .2) * 1.2;
        cards.forEach((card, target) => {
          if (card.side) return;
          const from = tourFrom.cards.get(target);
          const current = director.scene.card && director.scene.target === target;
          if (current) {
            // A card that was already on its way out starts again from the page.
            card.inward = from.outward || !from.inward ? arriving : mix(from.inward, 1); card.outward = 0;
          } else if (from.inward) {
            card.inward = from.inward; card.outward = from.outward + (1 - from.outward) * Math.min(1, eased * 1.8);
            if (eased === 1) card.inward = card.outward = 0;
          }
        });
        yaw = mix(tourFrom.yaw, 0); pitch = mix(tourFrom.pitch, 0);
        if (!opening) { zoom = mix(tourFrom.zoom, 1); pan.copy(tourFrom.pan).multiplyScalar(1 - eased); }
        // The cover introduces the whole page, so nothing is dimmed there.
        tourDim = mix(tourFrom.dim, director.index > 0 ? 1 : 0);
        room.scrollTop = tourScroll;
        // The text changes with the picture, not before the camera has moved.
        if (barIndex !== director.index && t > .4) syncTourBar();
        render();
      }
      function placeCorridor(eased, arriving) {
        const mix = (from, to, t) => from + (to - from) * t;
        const names = TOUR_SCENES.filter((scene) => scene.corridor).map(({ target }) => target);
        const now = names.indexOf(director.scene.target), passed = director.index > TOUR_SCENES.findIndex((scene) => scene.corridor);
        if (now >= 0) {
          const active = corridor[now], free = height - 2 * frontCentre();
          const shift = Math.min(25 * Math.min(2, corridor.length - 1 - now), Math.max(0, (free - active.cardHeight) / 2 - 14));
          // Nobody in sight yet: nothing to carry over from the last scene.
          const fresh = !corridor.some((card) => tourFrom.cards.get(card).seen);
          corridorTop = mix(fresh ? active.cardHeight / 2 : tourFrom.top, active.cardHeight / 2, arriving);
          corridorShift = mix(fresh ? shift : tourFrom.shift, shift, arriving);
        }
        corridor.forEach((card, place) => {
          const from = tourFrom.cards.get(card);
          if (now < 0) {
            if (!from.seen) return;
            if (passed && from.ahead < .5) card.ahead = mix(from.ahead, -1, Math.min(1, eased * 1.8));
            else { card.ahead = from.ahead + 2 * eased; card.seen = from.seen * (1 - Math.min(1, eased * 1.8)); }
            if (eased === 1) card.ahead = card.seen = 0;
            return;
          }
          const ahead = Math.max(-1, place - now);
          // Out of sight, a card waits behind the camera or down the corridor.
          const start = from.seen ? from.ahead : ahead < 0 ? -1 : tourFrom.index > director.index ? place - now - 1 : place - now + 2.5;
          card.ahead = mix(start, ahead, ahead < 0 ? Math.min(1, eased * 1.8) : arriving);
          card.seen = mix(from.seen, reduced.matches && ahead > 0 ? 0 : 1, Math.min(1, arriving * 2.5));
          if (ahead < 0 && !from.seen) card.seen = 0;
        });
      }
      function placeStaged(t, eased) {
        arrivals.forEach((items, target) => items.forEach((item, i) => {
          const from = tourFrom.staged.get(item);
          if (director.scene.target !== target) {
            const back = Math.min(1, eased * 2);
            item.place = from.place + (1 - from.place) * back; item.seen = from.seen + (1 - from.seen) * back;
            return;
          }
          // Out of the way first, and back one by one.
          const delay = .24 / Math.max(1, items.length - 1) * i;
          const arrived = Math.max(0, Math.min(1, (t - .42 - delay) / .34));
          if (t < .2) { item.place = from.place; item.seen = from.seen * (1 - t / .2); }
          else { item.place = 1 - (1 - arrived) ** 3; item.seen = Math.max(0, Math.min(1, arrived * 1.6 - .3)); }
        }));
      }
      function tourLoop(now) {
        // A hidden tab delivers no frames: cap the gap so the tour goes on from
        // where it was instead of jumping ahead.
        const frame = tourFrame;
        director.tick(Math.min(100, now - tourTime)); tourTime = now;
        // Reaching the next scene has already scheduled its own loop.
        if (tourFrame !== frame || director.state !== 'playing') return;
        placeTour();
        tourFrame = requestAnimationFrame(tourLoop);
      }
      // Give the page its full contrast back once the tour lets go of it.
      function releaseDim(now) {
        const step = reduced.matches ? 1 : Math.min(100, now - tourTime) / 400; tourTime = now;
        tourDim = Math.max(0, tourDim - step); tourFloat = Math.max(0, tourFloat - step); tourPush = Math.max(0, tourPush - step); tourDrift = Math.max(0, tourDrift - step);
        arrivals.forEach((items) => items.forEach((item) => { item.place = Math.min(1, item.place + step); item.seen = Math.min(1, item.seen + step); }));
        cards.forEach((card) => {
          if (card.side) { card.seen = Math.max(0, card.seen - step); if (!card.seen) card.ahead = 0; return; }
          if (card.outward) card.outward = Math.min(1, card.outward + step);
          else card.inward = Math.max(0, card.inward - step);
          if (card.outward === 1) card.inward = card.outward = 0;
        });
        if (tourZooming) {
          zoom += (1 - zoom) * step; pan.multiplyScalar(1 - step);
          closeUp *= 1 - step;
          if (Math.abs(zoom - 1) < .01) { zoom = 1; closeUp = 0; pan.set(0, 0, 0); tourZooming = false; }
        }
        render();
        if (tourDim || tourFloat || tourPush || tourDrift || tourZooming || Array.from(cards.values()).some(({ inward, seen }) => inward || seen)
          || Array.from(arrivals.values()).flat().some(({ place, seen }) => place < 1 || seen < 1)) tourFrame = requestAnimationFrame(releaseDim);
      }
      function onTourChange() {
        cancelAnimationFrame(tourFrame);
        const { state } = director;
        if (state === 'free' || state === 'finished') {
          tourScroll = null; tourScene = -1; opening = null;
          tourTime = performance.now(); tourFrame = requestAnimationFrame(releaseDim);
        }
        else {
          syncTourBar();
          if (tourScene !== director.index) {
            tourScene = director.index;
            tourFrom = { scroll: viewScroll(), yaw, pitch, zoom, pan: pan.clone(), dim: tourDim, float: tourFloat, push: tourPush,
              index: lastScene, drift: tourDrift, top: corridorTop, shift: corridorShift,
              staged: new Map(Array.from(arrivals.values()).flat().map((item) => [item, { place: item.place, seen: item.seen }])),
              cards: new Map(Array.from(cards).flatMap(([target, card]) => [[target, { ...card }], [card, { ...card }]])) };
            lastScene = director.index;
          }
          placeTour();
          if (state === 'playing') { tourTime = performance.now(); tourFrame = requestAnimationFrame(tourLoop); }
        }
        syncTourBar();
      }
      let lastScene = -1, barIndex = 0, opening = null;
      function syncTourBar() {
        const { state, index, manual } = director;
        if (director.progress > .4 || index === 0) barIndex = index;
        const { chapter, caption: captionKey } = TOUR_SCENES[barIndex], chapterIndex = TOUR_CHAPTERS.indexOf(chapter);
        const active = state === 'playing' || state === 'paused';
        const shown = active || state === 'finished';
        const label = { ready: tourText.start, playing: tourText.pause, paused: tourText.resume, free: tourText.resumeTour, finished: tourText.replay }[state];
        const caption = shown ? tourText.captions[captionKey] : '';
        room.classList.toggle('is-touring', shown);
        // Rewriting the same text would make screen readers repeat it.
        if (tourCaption.textContent !== caption) tourCaption.textContent = caption;
        tourCaption.hidden = !shown; tourStep.hidden = !shown; tourExit.hidden = !shown;
        tourStep.textContent = `${chapterIndex + 1} / ${TOUR_CHAPTERS.length} · ${tourText.chapters[chapter]}`;
        tourChapters.hidden = !shown;
        Array.from(tourChapters.children).forEach((mark, i) => mark.classList.toggle('is-done', i <= chapterIndex));
        tourPrevious.hidden = !shown;
        tourPrevious.setAttribute('aria-disabled', String(index === 0));
        tourPlayLabel.textContent = label; tourPlay.classList.toggle('is-playing', state === 'playing'); tourPlay.hidden = manual && active;
        tourNext.hidden = !active;
        // Do not drop the keyboard when the focused button goes away.
        if (tourPlay.hidden && document.activeElement === tourPlay) tourNext.focus({ preventScroll: true });
        else if (tourNext.hidden && document.activeElement === tourNext) tourPlay.focus({ preventScroll: true });
        else if (tourPrevious.hidden && document.activeElement === tourPrevious) tourPlay.focus({ preventScroll: true });
        else if (tourExit.hidden && document.activeElement === tourExit) tourPlay.focus({ preventScroll: true });
      }
      // Begin on the cover exactly as the page shows it, approach the face and
      // then pull back into the room; see placeOpening().
      function prepareOpening() {
        const photo = Array.from(cover?.querySelectorAll('.hero-photo') ?? []).find((element) => element.offsetWidth);
        const moved = viewScroll() > 1 || zoom !== 1 || yaw || pitch;
        tourDim = tourFloat = tourPush = tourDrift = 0;
        onReset();
        // Only a jump from elsewhere in the room needs softening.
        stage.classList.remove('is-arriving');
        if (moved) { void stage.offsetWidth; stage.classList.add('is-arriving'); }
        if (!photo) return;
        const face = facePosition(photo);
        opening = { x: face.x - width / 2, y: height / 2 - face.y, zoom: width <= 720 ? 1.9 : 1.7 };
      }
      // Returns how far the pull back has gone, 0..1.
      function placeOpening(t) {
        const ease = (value) => { const v = Math.max(0, Math.min(1, value)); return v * v * v * (v * (6 * v - 15) + 10); };
        // A short rest on the face separates the way in from the way out.
        const back = ease((t - .5) / .5), close = ease(t / .44) * (1 - back);
        zoom = opening.zoom ** close;
        // Keeps the face on a straight line to the centre while it grows.
        const reach = 1 - (1 - close) / zoom;
        pan.set(opening.x * reach, opening.y * reach, 0);
        tourZooming = close > 0; closeUp = close;
        return back;
      }
      // The same framing as `object-fit: cover`, for the face in the photo.
      function facePosition(photo) {
        const image = { width: 1920, height: 1080, x: FACE.x, y: FACE.y };
        const [px, py] = getComputedStyle(cover.querySelector('.hero-photo--dark')).objectPosition.split(' ').map((part) => parseFloat(part) / 100);
        const scale = Math.max(photo.offsetWidth / image.width, photo.offsetHeight / image.height);
        let left = 0;
        for (let node = photo; node && node !== page; node = node.offsetParent) left += node.offsetLeft || 0;
        return {
          x: left + (photo.offsetWidth - image.width * scale) * px + image.width * scale * image.x,
          y: offsetFromPage(photo) + (photo.offsetHeight - image.height * scale) * py + image.height * scale * image.y,
        };
      }
      function startTour() {
        // Replaying starts over from the cover instead of rewinding the page.
        if (director.state === 'finished') onReset();
        if (!reduced.matches) prepareOpening();
        tourScene = -1; director.start();
      }
      const onTourPlay = () => {
        if (director.state === 'ready' || director.state === 'finished') startTour();
        else if (director.state === 'playing') director.pause();
        else director.resume();
      };
      const onTourNext = () => director.next();
      const onTourPrevious = () => director.previous();
      // Coming back to the tab must not set the page moving by surprise.
      const onHidden = () => { if (document.hidden) director.pause(); };
      const inTourBar = (event) => event.target instanceof Element && Boolean(event.target.closest('[data-tour-bar]'));
      const takeOver = (event) => { if (!inTourBar(event)) director.interrupt(); };
      const takeOverKey = (event) => {
        if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) director.interrupt();
        else if (event.key.startsWith('Arrow')) takeOver(event);
      };
      const onScroll = () => {
        // Anything that is not the tour's own scrolling is the visitor's:
        // scrollbar, keyboard, or the browser revealing a focused link.
        if (tourScroll !== null) {
          if (Math.abs(room.scrollTop - tourScroll) <= 2) return;
          director.interrupt();
        }
        render();
      };
      const onReducedChange = () => { director.setManual(reduced.matches); render(); };
      const tourListeners = [
        [tourPlay, 'click', onTourPlay], [tourNext, 'click', onTourNext], [tourPrevious, 'click', onTourPrevious],
        [document, 'visibilitychange', onHidden],
        [room, 'wheel', () => director.interrupt(), { passive: true }],
        [room, 'pointerdown', takeOver, true], [room, 'click', takeOver, true],
        [room, 'keydown', takeOverKey, true], [stage, 'focusin', takeOver],
      ];
      tourListeners.forEach(([target, ...listener]) => target.addEventListener(...listener));
      const onZoomIn = () => { zoom = Math.min(5, zoom * 1.3); render(); };
      const onZoomOut = () => { zoom = Math.max(.25, zoom / 1.3); render(); };
      const onReset = () => {
        yaw = 0; pitch = 0; zoom = 1; lateral = 0; pan.set(0, 0, 0);
        room.scrollTo({ top: 0, behavior: 'instant' });
        render();
      };
      let cubeDrag = null, suppressCubeClick = false;
      const cubeDown = (event) => {
        if (event.button !== 0) return;
        cubeDrag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, active: false };
      };
      const cubeMove = (event) => {
        if (!cubeDrag || cubeDrag.id !== event.pointerId) return;
        if (!cubeDrag.active && Math.hypot(event.clientX - cubeDrag.startX, event.clientY - cubeDrag.startY) < 5) return;
        if (!cubeDrag.active) { cubeDrag.active = true; cube.setPointerCapture(event.pointerId); }
        event.preventDefault();
        yaw -= (event.clientX - cubeDrag.x) * .008;
        pitch = Math.max(-Math.PI * .48, Math.min(Math.PI * .48, pitch - (event.clientY - cubeDrag.y) * .008));
        cubeDrag.x = event.clientX; cubeDrag.y = event.clientY;
        render();
      };
      const cubeEnd = (event) => {
        if (cubeDrag?.id !== event.pointerId) return;
        if (cubeDrag.active) { suppressCubeClick = true; setTimeout(() => { suppressCubeClick = false; }, 0); }
        cubeDrag = null;
      };
      const cubeClick = (event) => {
        if (suppressCubeClick) { event.preventDefault(); event.stopPropagation(); suppressCubeClick = false; return; }
        const face = event.target.closest('[data-cube-face]')?.dataset.cubeFace;
        const entry = Math.min(1, room.scrollTop / Math.max(1, intro));
        const reveal = reduced.matches ? 0 : entry * entry * (3 - 2 * entry);
        const angles = { front: [0, 0], right: [Math.PI / 2, 0], back: [Math.PI, 0], left: [-Math.PI / 2, 0], top: [0, -Math.PI * .48], bottom: [0, Math.PI * .48] };
        if (!angles[face]) return;
        [yaw, pitch] = angles[face]; yaw += reveal * .13;
        render();
      };
      const cubeKey = (event) => {
        const step = .12;
        if (event.key === 'ArrowLeft') yaw += step;
        else if (event.key === 'ArrowRight') yaw -= step;
        else if (event.key === 'ArrowUp') pitch = Math.min(Math.PI * .48, pitch + step);
        else if (event.key === 'ArrowDown') pitch = Math.max(-Math.PI * .48, pitch - step);
        else return;
        event.preventDefault(); render();
      };
      cube.addEventListener('pointerdown', cubeDown); cube.addEventListener('pointermove', cubeMove);
      cube.addEventListener('pointerup', cubeEnd); cube.addEventListener('pointercancel', cubeEnd);
      cube.addEventListener('click', cubeClick); cube.addEventListener('keydown', cubeKey);
      reset.addEventListener('click', onReset); zoomIn.addEventListener('click', onZoomIn); zoomOut.addEventListener('click', onZoomOut);
      // Capture only after a real drag, so a normal click still reaches links.
      const pointerDown = (event) => {
        if (event.pointerType !== 'mouse' || (event.button !== 0 && event.button !== 2)) return;
        const interactive = event.target instanceof Element && Boolean(event.target.closest('a[href], button, input, select, textarea, summary, [role=button]'));
        // A primary press on an interactive element must never become a camera drag.
        if (event.button === 0 && interactive) return;
        drag = { id: event.pointerId, button: event.button, interactive, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, active: false };
      };
      const pointerMove = (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        if (!drag.active && !hasRoomDragStarted(Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY), drag)) return;
        if (!drag.active) {
          drag.active = true;
          stage.setPointerCapture(event.pointerId);
          stage.classList.add('is-dragging');
        }
        event.preventDefault();
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        drag.x = event.clientX; drag.y = event.clientY;
        if (drag.button === 0) {
          yaw -= dx * .004;
          pitch = Math.max(-Math.PI * .48, Math.min(Math.PI * .48, pitch - dy * .004));
        } else {
          // Pan along the camera's own right and up axes, including its rotation.
          const entry = Math.min(1, room.scrollTop / Math.max(1, intro));
          const reveal = reduced.matches ? 0 : entry * entry * (3 - 2 * entry);
          const unitsPerPixel = 2 * Math.max(camera.near, distance * (1 + reveal * .40) / zoom) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / height;
          pan.add(new THREE.Vector3(-dx * unitsPerPixel, dy * unitsPerPixel, 0).applyQuaternion(camera.quaternion));
        }
        render();
      };
      const pointerEnd = (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        if (drag.active && drag.button === 0) {
          suppressClick = true;
          setTimeout(() => { suppressClick = false; }, 0);
        }
        if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
        stage.classList.remove('is-dragging'); drag = null;
      };
      const preventDragClick = (event) => {
        if (!suppressClick) return;
        suppressClick = false; event.preventDefault(); event.stopImmediatePropagation();
      };
      const contextMenu = (event) => event.preventDefault();
      stage.addEventListener('pointerdown', pointerDown);
      window.addEventListener('pointermove', pointerMove);
      window.addEventListener('pointerup', pointerEnd);
      window.addEventListener('pointercancel', pointerEnd);
      stage.addEventListener('click', preventDragClick, true);
      stage.addEventListener('contextmenu', contextMenu);
      const click = (event) => {
        const target = event.target;
        if (target.closest('[data-room-open]')) { onReset(); return; }
        const menu = target.closest('[data-menu-toggle]');
        if (menu) { const expanded = navCopy.classList.toggle('is-open'); menu.setAttribute('aria-expanded', String(expanded)); return; }
        const theme = target.closest('[data-theme-option]');
        if (theme) {
          document.querySelector(`[data-theme-option][data-value="${theme.dataset.value}"]`)?.click();
          const selected = document.documentElement.getAttribute('data-theme');
          navCopy.querySelectorAll('[data-theme-option]').forEach((option) => {
            option.setAttribute('aria-pressed', String(option.dataset.value === selected));
          });
          resize();
          return;
        }
        if (target.closest('[data-consent-settings]')) { exit(); document.querySelector('[data-consent-settings]')?.click(); return; }
        const link = target.closest('a');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank') return;
        const url = new URL(link.href, location.href);
        if (url.pathname !== location.pathname || !url.hash) return;
        const destination = targets.get(decodeURIComponent(url.hash.slice(1)));
        if (!destination) return;
        event.preventDefault();
        let top = 0, el = destination;
        while (el && el !== page) { top += el.offsetTop || 0; el = el.offsetParent; }
        room.scrollTo({ top: intro + top, behavior: reduced.matches ? 'instant' : 'smooth' });
        navCopy.classList.remove('is-open');
        navCopy.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false');
      };
      page.addEventListener('click', click); room.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', resize); reduced.addEventListener?.('change', onReducedChange);
      cleanup = () => {
        cancelAnimationFrame(tourFrame); room.classList.remove('is-touring'); stage.classList.remove('is-arriving');
        tourListeners.forEach(([target, ...listener]) => target.removeEventListener(...listener));
        cube.removeEventListener('pointerdown', cubeDown); cube.removeEventListener('pointermove', cubeMove);
        cube.removeEventListener('pointerup', cubeEnd); cube.removeEventListener('pointercancel', cubeEnd);
        cube.removeEventListener('click', cubeClick); cube.removeEventListener('keydown', cubeKey);
        reset.removeEventListener('click', onReset); zoomIn.removeEventListener('click', onZoomIn); zoomOut.removeEventListener('click', onZoomOut);
        page.removeEventListener('click', click); room.removeEventListener('scroll', onScroll); window.removeEventListener('resize', resize);
        reduced.removeEventListener?.('change', onReducedChange);
        stage.removeEventListener('pointerdown', pointerDown); window.removeEventListener('pointermove', pointerMove);
        window.removeEventListener('pointerup', pointerEnd); window.removeEventListener('pointercancel', pointerEnd);
        stage.removeEventListener('click', preventDragClick, true); stage.removeEventListener('contextmenu', contextMenu);
        stage.classList.remove('is-dragging');
        disposeWalls(); renderer.dispose(); renderer.domElement.remove(); cssRenderer.domElement.remove();
      };
      resize();
      syncTourBar(); tourBar.hidden = false;
      if (withTour) { startTour(); (tourPlay.hidden ? tourNext : tourPlay).focus({ preventScroll: true }); }
    } catch (error) {
      renderer?.dispose(); renderer?.domElement.remove();
      console.error('Unable to start 3D experience', error);
      status.classList.add('room-error');
      status.textContent = es ? 'No se ha podido iniciar la experiencia 3D. Puedes volver a la web.' : 'The 3D experience could not start. You can return to the website.';
    }
  }
}
