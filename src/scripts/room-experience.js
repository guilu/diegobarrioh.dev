export function initRoomExperience() {
  const open = document.querySelector('[data-room-open]');
  const room = document.querySelector('[data-room]');
  const close = document.querySelector('[data-room-close]');
  const container = document.querySelector('[data-room-canvas]');
  const stage = document.querySelector('[data-room-stage]');
  const status = document.querySelector('[data-room-status]');
  const main = document.querySelector('main#main');
  const nav = document.querySelector('[data-nav-root]');
  const controls = {
    back: document.querySelector('[data-room-back]'), forward: document.querySelector('[data-room-forward]'),
    left: document.querySelector('[data-room-left]'), right: document.querySelector('[data-room-right]'),
  };
  if (!open || !room || !close || !container || !stage || !status || !main || !nav || Object.values(controls).some((item) => !item)) return;
  const es = document.documentElement.lang.startsWith('es');
  let cleanup = () => {}, generation = 0, previousOverflow = '';
  function exit() {
    generation++; cleanup(); cleanup = () => {};
    stage.replaceChildren(); container.replaceChildren(); room.hidden = true;
    document.body.style.overflow = previousOverflow; open.focus();
  }
  close.addEventListener('click', exit);
  document.addEventListener('keydown', (event) => { if (!room.hidden && event.key === 'Escape') exit(); });
  open.addEventListener('click', async () => {
    const current = ++generation;
    previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    room.hidden = false; room.scrollTop = 0; close.focus();
    status.textContent = es ? 'Desplázate para entrar y recorrer la web' : 'Scroll to enter and explore the site';
    let renderer;
    try {
      const [THREE, css3d] = await Promise.all([import('three'), import('three/addons/renderers/CSS3DRenderer.js')]);
      if (current !== generation) return;
      const page = document.createElement('div'); page.className = 'room-page';
      const navCopy = nav.cloneNode(true), mainCopy = main.cloneNode(true);
      mainCopy.querySelector('[data-room-open]')?.remove();
      mainCopy.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      mainCopy.querySelector('[data-hero-depth]')?.classList.remove('has-depth');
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
      let width = 0, height = 0, pageHeight = 0, distance = 0, intro = 0, lateral = 0, wallGroup;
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
        const scroll = room.scrollTop;
        const entry = Math.min(1, scroll / Math.max(1, intro));
        const down = Math.max(0, Math.min(pageHeight - height, scroll - intro));
        const depth = reduced.matches ? 0 : entry * distance * .28;
        camera.position.set(lateral, pageHeight / 2 - height / 2 - down, distance - depth);
        camera.rotation.set(0, 0, 0);
        renderer.render(scene, camera); cssRenderer.render(cssScene, camera);
      }
      function resize() {
        width = stage.clientWidth; height = stage.clientHeight;
        if (!width || !height) return;
        page.style.width = `${width}px`; pageHeight = Math.max(height, page.offsetHeight);
        distance = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
        intro = height * .8;
        room.style.setProperty('--room-travel', `${intro + Math.max(0, pageHeight - height)}px`);
        camera.aspect = width / height; camera.far = Math.max(100000, pageHeight * 4); camera.updateProjectionMatrix();
        renderer.setSize(width, height, false); cssRenderer.setSize(width, height);
        const root = getComputedStyle(document.documentElement);
        const bg = root.getPropertyValue('--bg').trim(), soft = root.getPropertyValue('--soft').trim(), line = root.getPropertyValue('--line').trim();
        scene.background = new THREE.Color(bg); disposeWalls(); wallGroup = new THREE.Group(); scene.add(wallGroup);
        const roomWidth = width * 2.4, roomHeight = pageHeight + height, roomDepth = distance * 3;
        panel(roomDepth, roomHeight, soft, -roomWidth / 2, 0, distance / 2, Math.PI / 2);
        panel(roomDepth, roomHeight, soft, roomWidth / 2, 0, distance / 2, Math.PI / 2);
        panel(roomWidth, roomDepth, line, 0, -roomHeight / 2, distance / 2, 0, Math.PI / 2);
        panel(roomWidth, roomDepth, soft, 0, roomHeight / 2, distance / 2, 0, Math.PI / 2);
        render();
      }
      const scrollBy = (n) => room.scrollBy({ top: n * height * .65, behavior: reduced.matches ? 'instant' : 'smooth' });
      const onBack = () => scrollBy(-1), onForward = () => scrollBy(1);
      const onLeft = () => { lateral = Math.max(-width * .5, lateral - width * .15); render(); };
      const onRight = () => { lateral = Math.min(width * .5, lateral + width * .15); render(); };
      const click = (event) => {
        const target = event.target;
        const menu = target.closest('[data-menu-toggle]');
        if (menu) { const expanded = navCopy.classList.toggle('is-open'); menu.setAttribute('aria-expanded', String(expanded)); return; }
        const theme = target.closest('[data-theme-option]');
        if (theme) { document.querySelector(`[data-theme-option][data-value="${theme.dataset.value}"]`)?.click(); resize(); return; }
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
      };
      page.addEventListener('click', click); room.addEventListener('scroll', render, { passive: true });
      window.addEventListener('resize', resize); reduced.addEventListener?.('change', render);
      controls.back.addEventListener('click', onBack); controls.forward.addEventListener('click', onForward);
      controls.left.addEventListener('click', onLeft); controls.right.addEventListener('click', onRight);
      cleanup = () => {
        page.removeEventListener('click', click); room.removeEventListener('scroll', render); window.removeEventListener('resize', resize);
        reduced.removeEventListener?.('change', render); controls.back.removeEventListener('click', onBack); controls.forward.removeEventListener('click', onForward);
        controls.left.removeEventListener('click', onLeft); controls.right.removeEventListener('click', onRight);
        disposeWalls(); renderer.dispose(); renderer.domElement.remove(); cssRenderer.domElement.remove();
      };
      resize();
    } catch (error) {
      renderer?.dispose(); renderer?.domElement.remove();
      console.error('Unable to start 3D experience', error);
      status.textContent = es ? 'No se ha podido iniciar la experiencia 3D. Puedes volver a la web.' : 'The 3D experience could not start. You can return to the website.';
    }
  });
}
