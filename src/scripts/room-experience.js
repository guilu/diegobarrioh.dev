export function initRoomExperience() {
  const open = document.querySelector('[data-room-open]');
  const room = document.querySelector('[data-room]');
  const close = document.querySelector('[data-room-close]');
  const container = document.querySelector('[data-room-canvas]');
  const stage = document.querySelector('[data-room-stage]');
  const status = document.querySelector('[data-room-status]');
  const back = document.querySelector('[data-room-back]');
  const forward = document.querySelector('[data-room-forward]');
  const original = document.querySelector('[data-hero-depth]');
  if (!open || !room || !close || !container || !stage || !status || !back || !forward || !original) return;
  const es = document.documentElement.lang.startsWith('es');
  let cleanup = () => {};
  let generation = 0;
  let previousOverflow = '';

  function exit() {
    generation++;
    cleanup(); cleanup = () => {};
    stage.replaceChildren();
    room.hidden = true;
    document.body.style.overflow = previousOverflow;
    open.focus();
  }
  close.addEventListener('click', exit);
  document.addEventListener('keydown', (event) => {
    if (!room.hidden && event.key === 'Escape') exit();
  });
  open.addEventListener('click', async () => {
    const current = ++generation;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    room.hidden = false; room.scrollTop = 0;
    close.focus();
    status.textContent = es ? 'Desplázate para explorar' : 'Scroll to explore';
    const hero = original.cloneNode(true);
    hero.removeAttribute('id'); hero.removeAttribute('data-hero-depth'); hero.classList.remove('has-depth');
    hero.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    hero.querySelector('[data-room-open]')?.remove();
    stage.replaceChildren(hero);
    const photo = hero.querySelector('.hero-photo');
    const label = hero.querySelector('.hero-status');
    const title = hero.querySelector('h1');
    const lead = hero.querySelector('.hero-lead');
    const actions = hero.querySelector('.hero-actions');
    hero.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', exit));
    let renderer;
    try {
      const THREE = await import('three');
      if (current !== generation) return;
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x11131b);
      const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
      const geometries = [], materials = [];
      function panel(w, h, color, x, y, z, ry = 0, rx = 0) {
        const geometry = new THREE.PlaneGeometry(w, h);
        const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
        geometries.push(geometry); materials.push(material);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0); scene.add(mesh);
      }
      panel(8, 5, 0x343542, 0, 0, -8);
      panel(16, 5, 0x242631, -4, 0, 0, Math.PI / 2);
      panel(16, 5, 0x20232e, 4, 0, 0, Math.PI / 2);
      panel(8, 16, 0x191b22, 0, -2.5, 0, 0, Math.PI / 2);
      panel(8, 16, 0x252631, 0, 2.5, 0, 0, Math.PI / 2);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      function render() {
        const max = room.scrollHeight - room.clientHeight;
        const p = max > 0 ? Math.min(1, room.scrollTop / max) : 0;
        const motion = reduced.matches ? p * .2 : p;
        container.style.opacity = String(Math.min(1, p * 3));
        // Independent, readable HTML planes keep the original links functional.
        photo.style.transform = `translate3d(${motion * 18}%, 0, ${-motion * 350}px) rotateY(${-motion * 16}deg)`;
        label.style.transform = `translate3d(${-motion * 70}px, ${-motion * 45}px, ${-motion * 260}px) rotateY(${motion * 15}deg)`;
        title.style.transform = `translate3d(${-motion * 120}px, 0, ${-motion * 480}px) rotateY(${motion * 22}deg)`;
        lead.style.transform = `translate3d(${motion * 35}px, ${motion * 35}px, ${-motion * 210}px) rotateY(${-motion * 12}deg)`;
        actions.style.transform = `translate3d(${motion * 75}px, ${motion * 60}px, ${motion * 90}px) rotateY(${-motion * 10}deg)`;
        camera.position.set(motion * .55, 0, 5 - motion * 5);
        camera.lookAt(0, 0, -6);
        renderer.render(scene, camera);
      }
      function resize() {
        const width = container.clientWidth, height = container.clientHeight;
        if (!width || !height) return;
        camera.aspect = width / height; camera.updateProjectionMatrix();
        renderer.setSize(width, height, false); render();
      }
      const move = (direction) => room.scrollBy({ top: direction * room.clientHeight * .65, behavior: reduced.matches ? 'instant' : 'smooth' });
      const onBack = () => move(-1), onForward = () => move(1);
      room.addEventListener('scroll', render, { passive: true });
      window.addEventListener('resize', resize);
      back.addEventListener('click', onBack); forward.addEventListener('click', onForward);
      reduced.addEventListener?.('change', render);
      cleanup = () => {
        room.removeEventListener('scroll', render); window.removeEventListener('resize', resize);
        back.removeEventListener('click', onBack); forward.removeEventListener('click', onForward);
        reduced.removeEventListener?.('change', render);
        geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
        renderer.dispose(); renderer.domElement.remove();
      };
      resize();
    } catch (error) {
      renderer?.dispose(); renderer?.domElement.remove();
      console.error('Unable to start 3D experience', error);
      status.textContent = es ? 'No se ha podido iniciar la experiencia 3D. Puedes volver a la web.' : 'The 3D experience could not start. You can return to the website.';
    }
  });
}
