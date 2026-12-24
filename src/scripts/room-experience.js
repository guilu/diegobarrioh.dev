export function initRoomExperience() {
  const open = document.querySelector('[data-room-open]');
  const room = document.querySelector('[data-room]');
  const close = document.querySelector('[data-room-close]');
  const container = document.querySelector('[data-room-canvas]');
  const status = document.querySelector('[data-room-status]');
  if (!open || !room || !close || !container || !status) return;
  const es = document.documentElement.lang.startsWith('es');
  let cleanup = () => {};
  let generation = 0;
  let previousOverflow = '';

  function exit() {
    generation++;
    cleanup(); cleanup = () => {};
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
    room.hidden = false;
    room.scrollTop = 0;
    close.focus();
    status.textContent = es ? 'Desplázate para entrar' : 'Scroll to enter';
    try {
      const THREE = await import('three');
      if (current !== generation) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x11131b);
      const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
      const materials = [];
      const geometries = [];
      function panel(w, h, color, x, y, z, rotation = 0) {
        const geometry = new THREE.PlaneGeometry(w, h);
        const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
        geometries.push(geometry); materials.push(material);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z); mesh.rotation.y = rotation; scene.add(mesh); return mesh;
      }
      panel(8, 5, 0x343542, 0, 0, -8);
      panel(12, 5, 0x242631, -4, 0, -2, Math.PI / 2);
      panel(12, 5, 0x20232e, 4, 0, -2, Math.PI / 2);
      const floor = panel(8, 12, 0x191b22, 0, -2.5, -2); floor.rotation.x = Math.PI / 2;
      const ceiling = panel(8, 12, 0x252631, 0, 2.5, -2); ceiling.rotation.x = Math.PI / 2;
      const texture = new THREE.TextureLoader().load('/img/dbh-wall.jpg', () => render(), undefined, () => { status.textContent = es ? 'No se ha podido cargar la imagen.' : 'The image could not be loaded.'; });
      texture.colorSpace = THREE.SRGBColorSpace;
      const photo = panel(6.6, 3.7125, 0xffffff, 0, 0, -7.95);
      photo.material.map = texture; photo.material.needsUpdate = true;
      const left = panel(4, 5, 0x393042, -2, 0, 0);
      const right = panel(4, 5, 0x393042, 2, 0, 0);
      for (let i = 0; i < 8; i++) {
        const stripeL = panel(.035, 5, 0x625364, -3.75 + i * .5, 0, .015);
        const stripeR = panel(.035, 5, 0x625364, .25 + i * .5, 0, .015);
        left.add(stripeL); stripeL.position.set(.25 + i * .5 - 2, 0, .015);
        right.add(stripeR); stripeR.position.set(.25 + i * .5 - 2, 0, .015);
      }
      function render() {
        const max = room.scrollHeight - room.clientHeight;
        const progress = max > 0 ? Math.min(1, room.scrollTop / max) : 0;
        const curtain = Math.min(1, progress * 2.5);
        left.position.x = -2 - 3.5 * curtain;
        right.position.x = 2 + 3.5 * curtain;
        camera.position.set(0, 0, 5 - progress * 7);
        renderer.render(scene, camera);
      }
      function resize() {
        const width = container.clientWidth, height = container.clientHeight;
        if (!width || !height) return;
        camera.aspect = width / height; camera.updateProjectionMatrix();
        renderer.setSize(width, height, false); render();
      }
      room.addEventListener('scroll', render, { passive: true });
      window.addEventListener('resize', resize);
      cleanup = () => {
        room.removeEventListener('scroll', render); window.removeEventListener('resize', resize);
        geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
        texture.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
      resize();
    } catch (error) {
      console.error('Unable to start 3D experience', error);
      status.textContent = es ? 'No se ha podido iniciar la experiencia 3D. Puedes volver a la web.' : 'The 3D experience could not start. You can return to the website.';
    }
  });
}
