// Portada 3D: cinta metálica que cambia de forma y acabado, rodeada de partículas.
const canvas = document.getElementById("scene");
const calm = document.documentElement.classList.contains("calm");

try {
  const THREE = await import("three");
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  camera.position.z = 9;

  /* ---------- Cinta ---------- */
  const U = 320, V = 80;
  // Todas las formas usan un número impar de medios giros, así comparten la misma costura.
  const SHAPES = [
    { twists: 3, wide: 0.62, thin: 0.16, wave: 0, lobes: 0 },
    { twists: 7, wide: 0.55, thin: 0.12, wave: 0.28, lobes: 3 },
    { twists: 1, wide: 0.9, thin: 0.07, wave: 0.65, lobes: 2 },
    { twists: 5, wide: 0.42, thin: 0.42, wave: 0.2, lobes: 5 }
  ];

  function points({ twists, wide, thin, wave, lobes }) {
    const out = new Float32Array(U * V * 3);
    const soft = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.6);
    let k = 0;
    for (let i = 0; i < U; i++) {
      const u = (i / U) * Math.PI * 2, turn = (u * twists) / 2;
      for (let j = 0; j < V; j++) {
        const v = (j / V) * Math.PI * 2;
        const a = soft(Math.cos(v)) * wide, b = soft(Math.sin(v)) * thin;
        const r = 1.7 + a * Math.cos(turn) - b * Math.sin(turn);
        out[k++] = r * Math.cos(u);
        out[k++] = r * Math.sin(u);
        out[k++] = a * Math.sin(turn) + b * Math.cos(turn) + wave * Math.sin(u * lobes);
      }
    }
    return out;
  }

  const index = [];
  for (let i = 0; i < U; i++) {
    const last = i === U - 1, next = last ? 0 : i + 1, shift = last ? V / 2 : 0;
    for (let j = 0; j < V; j++) {
      const j1 = (j + 1) % V;
      const a = i * V + j, b = next * V + ((j + shift) % V);
      const c = next * V + ((j1 + shift) % V), d = i * V + j1;
      index.push(a, b, d, b, c, d);
    }
  }

  const forms = SHAPES.map(points);
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(forms[0].slice(), 3);
  geometry.setAttribute("position", position);
  geometry.setIndex(index);
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({ metalness: 1, clearcoat: 1, clearcoatRoughness: 0.15 });
  const sculpture = new THREE.Mesh(geometry, material);
  sculpture.frustumCulled = false;
  const group = new THREE.Group();
  group.add(sculpture);
  scene.add(group);

  const key = new THREE.DirectionalLight(0xd8ff55, 3.2);
  key.position.set(-4, 3, 4);
  const rim = new THREE.DirectionalLight(0x7fffd4, 2);
  rim.position.set(4, -3, 1);
  const cursorLight = new THREE.PointLight(0xffffff, 12, 14);
  scene.add(key, rim, cursorLight);

  /* ---------- Partículas ---------- */
  const COUNT = innerWidth <= 800 ? 700 : 1800;
  const dust = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const p = new THREE.Vector3().randomDirection().multiplyScalar(2.8 + Math.pow(Math.random(), 1.6) * 5);
    dust.set([p.x, p.y * 0.7, p.z * 0.6], i * 3);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dot = document.createElement("canvas");
  dot.width = dot.height = 64;
  const ctx = dot.getContext("2d");
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, "#fff");
  glow.addColorStop(0.35, "rgba(255,255,255,.7)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const dustMaterial = new THREE.PointsMaterial({
    size: 0.055, map: new THREE.CanvasTexture(dot), transparent: true, opacity: 0.75,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  const cloud = new THREE.Points(dustGeometry, dustMaterial);
  scene.add(cloud);

  /* ---------- Acabados ---------- */
  const FINISHES = {
    lima:  { color: 0xaebf86, roughness: 0.24, iridescence: 0, wireframe: false, key: 0xd8ff55, rim: 0x7fffd4, dust: 0xd8ff55, env: 0.55 },
    cromo: { color: 0xf2f4f5, roughness: 0.06, iridescence: 0, wireframe: false, key: 0xffffff, rim: 0x88a8ff, dust: 0xffffff, env: 0.9 },
    holo:  { color: 0xb9a8ff, roughness: 0.16, iridescence: 1, wireframe: false, key: 0xff6fd8, rim: 0x3fe8ff, dust: 0xc7a8ff, env: 0.8 },
    malla: { color: 0xd8ff55, roughness: 0.5, iridescence: 0, wireframe: true, key: 0xd8ff55, rim: 0xd8ff55, dust: 0xd8ff55, env: 0.7 }
  };
  function setFinish(name) {
    const f = FINISHES[name];
    material.color.set(f.color);
    material.roughness = f.roughness;
    material.iridescence = f.iridescence;
    material.iridescenceIOR = 1.8;
    material.iridescenceThicknessRange = [150, 700];
    material.wireframe = f.wireframe;
    material.needsUpdate = true;
    key.color.set(f.key);
    rim.color.set(f.rim);
    dustMaterial.color.set(f.dust);
    scene.environmentIntensity = f.env;
  }
  setFinish("lima");

  /* ---------- Cambio de forma ---------- */
  let current = 0, morph = 1, burst = 0;
  const from = forms[0].slice();
  function nextShape() {
    from.set(position.array);
    current = (current + 1) % forms.length;
    morph = calm ? 0.999 : 0;
    burst = calm ? 0 : 1;
    if (calm) draw(0);
  }
  function updateShape(dt) {
    if (morph >= 1) return;
    morph = Math.min(1, calm ? 1 : morph + dt * 0.9);
    const t = morph < 0.5 ? 4 * morph ** 3 : 1 - (-2 * morph + 2) ** 3 / 2;
    const to = forms[current], arr = position.array;
    for (let i = 0; i < arr.length; i++) arr[i] = from[i] + (to[i] - from[i]) * t;
    position.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  document.querySelectorAll("[data-finish]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-finish]").forEach((b) => b.setAttribute("aria-pressed", b === button));
    setFinish(button.dataset.finish);
    burst = calm ? 0 : 0.7;
    draw(0);
  }));
  document.getElementById("shape").addEventListener("click", nextShape);

  /* ---------- Tamaño e interacción ---------- */
  let baseX = 0, baseY = 0, baseScale = 1;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const viewW = viewH * camera.aspect;
    const narrow = w <= 800;
    baseX = narrow ? viewW * 0.14 : viewW * 0.23;
    baseY = narrow ? viewH * 0.17 : viewH * 0.05;
    baseScale = narrow ? viewW / 6.2 : Math.min(1.05, viewW / 9.8);
  }

  const mouse = new THREE.Vector2();
  let dragX = 0, dragY = 0, spinX = 0, spinY = 0, grabbed = null, travelled = 0;
  addEventListener("pointermove", (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (!grabbed) return;
    const dx = e.clientX - grabbed.x, dy = e.clientY - grabbed.y;
    travelled += Math.abs(dx) + Math.abs(dy);
    spinY = dx * 0.008;
    spinX = dy * 0.008;
    dragY += spinY;
    dragX += spinX;
    grabbed = { x: e.clientX, y: e.clientY };
    if (calm) draw(0);
  });
  canvas.addEventListener("pointerdown", (e) => {
    grabbed = { x: e.clientX, y: e.clientY };
    travelled = 0;
    spinX = spinY = 0;
  });
  addEventListener("pointerup", (e) => {
    // Un clic sin arrastrar cambia la forma
    if (grabbed && travelled < 6 && e.target === canvas) nextShape();
    grabbed = null;
  });
  addEventListener("pointercancel", () => (grabbed = null));

  let time = 0, lookX = 0, lookY = 0, intro = calm ? 1 : 0;
  function draw(dt) {
    time += dt;
    intro = Math.min(1, intro + dt * 0.6);
    const enter = 1 - (1 - intro) ** 3;
    const scroll = calm ? 0 : Math.min(1, scrollY / canvas.clientHeight);
    updateShape(dt);
    burst *= Math.pow(0.08, dt);
    if (!grabbed) {
      // Inercia después de soltar
      dragY += spinY;
      dragX += spinX;
      spinX *= 0.94;
      spinY *= 0.94;
    }
    lookX += (mouse.x - lookX) * 0.05;
    lookY += (mouse.y - lookY) * 0.05;
    sculpture.rotation.z = time * 0.18 + burst * 2.2 + scroll * 2.5;
    group.rotation.set(
      -0.75 + lookY * 0.25 + dragX + scroll * 1.1,
      0.45 + lookX * 0.4 + dragY + Math.sin(time * 0.35) * 0.25 + (1 - enter) * 2.4,
      0
    );
    group.position.set(baseX * (1 - scroll * 0.6), baseY + Math.sin(time * 0.8) * 0.08 + scroll * 0.9, 0);
    group.scale.setScalar(baseScale * (0.35 + enter * 0.65) * (1 + burst * 0.12 + scroll * 0.45));
    cloud.position.set(baseX * 0.5, baseY, 0);
    cloud.rotation.set(lookY * 0.18, time * 0.04 + lookX * 0.25, 0);
    cloud.scale.setScalar(1 + burst * 0.35 + scroll * 0.5 + (1 - enter) * 1.2);
    cursorLight.position.set(mouse.x * 5, -mouse.y * 3, 3);
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => { resize(); draw(0); }).observe(canvas);
  resize();
  draw(0);

  if (!calm) {
    let last = 0;
    new IntersectionObserver(([entry]) => {
      last = performance.now();
      renderer.setAnimationLoop(entry.isIntersecting ? (now) => {
        draw(Math.max(0, Math.min((now - last) / 1000, 0.05)));
        last = now;
      } : null);
    }).observe(canvas);
  }
} catch (error) {
  console.warn("3D no disponible:", error);
  document.documentElement.classList.add("no-webgl");
}
