import * as THREE from "three";
import measures from "../../../assets/quotes/set/medidas.json";
import { LIGHT_PLAN, MAX_ACTORS, MAX_LIGHTS, PROP_PLAN } from "./setLayout.js";
import { FIGURE_FRAGMENT, FIGURE_VERTEX, HALO_FRAGMENT, LAMP_FRAGMENT, SMOKE_FRAGMENT, STAGE_FRAGMENT, WORLD_VERTEX } from "./setShaders.js";

const PHOTOS = import.meta.glob("../../../assets/quotes/set/*.webp", { eager: true, import: "default", query: "?url" });
const photoUrl = (name) => PHOTOS[`../../../assets/quotes/set/${name}.webp`];

const FRAME_MS = 1000 / 40;
const ENTER_SECONDS = 1.25;
const LEAVE_SECONDS = 0.75;
const CONTACTS = 16;
const SHADOW_MARGIN = 0.2;
const calm = (t) => 1 - (1 - t) ** 4;
const clamp01 = (value) => Math.min(1, Math.max(0, value));

/** El foco parpadea una vez y se queda, como una lampara real al encenderse. */
export function ignition(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.12) return t * 5;
  if (t < 0.24) return 0.18;
  return 0.18 + 0.82 * calm((t - 0.24) / 0.76);
}

/**
 * Estudio ligero para la cotizacion. `update(layers)` recibe las mismas capas que describen el set
 * y cada una entra o sale sola; nada se vuelve a crear.
 */
export function createQuoteSet(canvas, { motion = "full" } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0b0c);
  const camera = new THREE.PerspectiveCamera(34, 1.5, 0.1, 40);
  const textures = new THREE.TextureLoader();
  const disposables = [];
  const keep = (item) => { disposables.push(item); return item; };
  let currentMotion = motion;

  const lights = {
    lightPosition: { value: LIGHT_PLAN.map((light) => new THREE.Vector3(...light.position)) },
    lightAim: { value: LIGHT_PLAN.map((light) => new THREE.Vector3(...light.aim)) },
    lightColor: { value: LIGHT_PLAN.map((light) => new THREE.Vector3(...light.color).multiplyScalar(light.power)) },
    lightLevel: { value: new Array(MAX_LIGHTS).fill(0) },
    exposure: { value: 1.1 },
  };

  // ---------- Siluetas de los actores para las sombras
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128 * MAX_ACTORS;
  shadowCanvas.height = 256;
  const shadowPen = shadowCanvas.getContext("2d");
  shadowPen.fillStyle = "#000";
  shadowPen.fillRect(0, 0, shadowCanvas.width, shadowCanvas.height);
  const silhouettes = keep(new THREE.CanvasTexture(shadowCanvas));
  silhouettes.generateMipmaps = true;
  silhouettes.minFilter = THREE.LinearMipmapLinearFilter;
  const actorSize = PROP_PLAN.casting.map((plan) => new THREE.Vector4((plan.height * measures[plan.asset]) / (1 - 2 * SHADOW_MARGIN), plan.height / (1 - SHADOW_MARGIN), 0, 0));
  const actorPlace = PROP_PLAN.casting.map((plan) => new THREE.Vector3(plan.position[0], plan.position[2], 0));
  const contacts = Array.from({ length: CONTACTS }, () => new THREE.Vector4(0, 0, 1, 0));

  function drawSilhouette(image, slot) {
    const layer = document.createElement("canvas");
    layer.width = 128;
    layer.height = 256;
    const pen = layer.getContext("2d");
    // Con margen alrededor, para que la sombra suave no se corte en el borde.
    pen.drawImage(image, 128 * SHADOW_MARGIN, 256 * SHADOW_MARGIN, 128 * (1 - 2 * SHADOW_MARGIN), 256 * (1 - SHADOW_MARGIN));
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, 128, 256);
    shadowPen.drawImage(layer, slot * 128, 0);
    silhouettes.needsUpdate = true;
  }

  // ---------- Ciclorama: suelo, curva y pared en una sola pieza
  const profile = [];
  const depth = -3.4;
  const bend = 1.1;
  profile.push([6.5, 0], [2, 0], [depth + bend, 0]);
  for (let step = 1; step <= 14; step += 1) {
    const angle = (step / 14) * (Math.PI / 2);
    profile.push([depth + bend - Math.sin(angle) * bend, bend - Math.cos(angle) * bend]);
  }
  profile.push([depth, 7]);
  const positions = [];
  const normals = [];
  const faces = [];
  profile.forEach(([z, y], index) => {
    const [pz, py] = profile[Math.max(0, index - 1)];
    const [nz, ny] = profile[Math.min(profile.length - 1, index + 1)];
    const slope = Math.hypot(nz - pz, ny - py);
    for (const x of [-9, 9]) {
      positions.push(x, y, z);
      normals.push(0, -(nz - pz) / slope, (ny - py) / slope);
    }
    if (index) faces.push(index * 2 - 2, index * 2 - 1, index * 2 + 1, index * 2 - 2, index * 2 + 1, index * 2);
  });
  const cycGeometry = keep(new THREE.BufferGeometry());
  cycGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  cycGeometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  cycGeometry.setIndex(faces);
  const cycMaterial = keep(new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...lights, silhouettes: { value: silhouettes }, actorBox: { value: actorSize }, actorPlace: { value: actorPlace }, contact: { value: contacts } },
    vertexShader: WORLD_VERTEX.replace("varying vec2 at;", "").replace("at = uv;", ""),
    fragmentShader: STAGE_FRAGMENT,
  }));
  const cyc = new THREE.Mesh(cycGeometry, cycMaterial);
  cyc.frustumCulled = false;
  scene.add(cyc);

  // ---------- Focos
  const panel = keep(new THREE.PlaneGeometry(0.82, 0.62));
  const shade = keep(new THREE.CylinderGeometry(0.12, 0.56, 0.42, 4, 1, true));
  shade.rotateY(Math.PI / 4).rotateX(-Math.PI / 2).scale(1.06, 0.8, 1).translate(0, 0, -0.22);
  const tube = keep(new THREE.CylinderGeometry(0.02, 0.02, 1, 8));
  const haloGeometry = keep(new THREE.PlaneGeometry(2.6, 2.6));
  const up = new THREE.Vector3(0, 1, 0);

  function rod(from, to, material, width = 1) {
    const mesh = new THREE.Mesh(tube, material);
    const start = new THREE.Vector3(...from);
    const axis = new THREE.Vector3(...to).sub(start);
    mesh.scale.set(width, axis.length(), width);
    mesh.position.copy(start).addScaledVector(axis, 0.5);
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
    return mesh;
  }

  function buildLamp(index) {
    const plan = LIGHT_PLAN[index];
    const [x, y, z] = plan.position;
    const uniforms = () => ({ ...lights, emission: { value: new THREE.Vector3() }, albedo: { value: new THREE.Vector3(0.03, 0.03, 0.032) }, presence: { value: 0 } });
    const body = keep(new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: uniforms(), vertexShader: WORLD_VERTEX, fragmentShader: LAMP_FRAGMENT }));
    const face = keep(new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: uniforms(), vertexShader: WORLD_VERTEX, fragmentShader: LAMP_FRAGMENT }));
    face.uniforms.albedo.value.set(0.6, 0.6, 0.58);
    const halo = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: new THREE.Vector3(...plan.color) }, level: { value: 0 } }, vertexShader: WORLD_VERTEX, fragmentShader: HALO_FRAGMENT }));
    const group = new THREE.Group();
    const head = new THREE.Group();
    head.add(new THREE.Mesh(panel, face), new THREE.Mesh(shade, body));
    head.position.set(x, y, z);
    head.lookAt(...plan.aim);
    const glow = new THREE.Mesh(haloGeometry, halo);
    glow.position.set(x, y, z);
    group.add(head, glow, rod([x, 0.45, z], [x, y - 0.1, z], body));
    for (let leg = 0; leg < 3; leg += 1) {
      const angle = (leg / 3) * Math.PI * 2 + index;
      group.add(rod([x, 0.72, z], [x + Math.cos(angle) * 0.46, 0.02, z + Math.sin(angle) * 0.46], body, 0.7));
    }
    // Lo que queda de cara al publico brilla; de espaldas, solo se intuye.
    const toViewer = new THREE.Vector3(0, 1.4, 7).sub(head.position).normalize();
    const facing = new THREE.Vector3(...plan.aim).sub(head.position).normalize().dot(toViewer);
    return {
      group,
      ground: [x, z, 0.5],
      apply(enter) {
        const settled = calm(clamp01(enter / 0.55));
        const level = ignition(clamp01((enter - 0.42) / 0.58));
        group.position.set(Math.sign(x) * (1 - settled) * 1.5, 0, 0);
        body.uniforms.presence.value = settled;
        face.uniforms.presence.value = settled;
        face.uniforms.emission.value.set(...plan.color).multiplyScalar(level * 3.4);
        halo.uniforms.level.value = level * (0.16 + 0.62 * clamp01(facing + 0.15));
        lights.lightLevel.value[index] = level;
        lights.lightPosition.value[index].set(x + group.position.x, y, z);
        return settled;
      },
    };
  }

  // ---------- Personas y equipos
  const card = keep(new THREE.PlaneGeometry(1, 1));
  card.translate(0, 0.5, 0);

  function buildFigure(kind, slot) {
    const plan = PROP_PLAN[kind][slot];
    const load = (name, onLoad) => {
      const texture = keep(textures.load(photoUrl(name), onLoad));
      texture.anisotropy = 4;
      return texture;
    };
    const isActor = kind === "casting";
    const figure = { ready: false };
    let pending = 2;
    const arrived = () => { pending -= 1; if (!pending) { figure.ready = true; wake(); } };
    const material = keep(new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        ...lights,
        photo: { value: load(plan.asset, (texture) => { if (isActor) drawSilhouette(texture.image, slot); arrived(); }) },
        relief: { value: load(`${plan.asset}-relieve`, arrived) },
        mirror: { value: plan.flip ? 1 : 0 },
        clay: { value: 0 },
        presence: { value: 0 },
        glow: { value: kind === "teleprompter" ? 1.4 : 0 },
      },
      vertexShader: FIGURE_VERTEX,
      fragmentShader: FIGURE_FRAGMENT,
    }));
    const mesh = new THREE.Mesh(card, material);
    const width = plan.height * measures[plan.asset];
    const [x, y, z] = plan.position;
    mesh.scale.set(width, plan.height, 1);
    mesh.position.set(x, y, z);
    const side = isActor ? 0 : Math.sign(x) || 1;
    return Object.assign(figure, {
      group: mesh,
      ground: plan.hover ? null : [x, z + 0.02, Math.max(0.24, width * 0.5)],
      apply(enter, time) {
        const settled = calm(enter);
        mesh.position.x = x + side * (1 - settled) * 1.3;
        mesh.position.y = y + (plan.hover ? (1 - settled) * 1.4 + Math.sin(time * 1.3) * 0.035 : 0);
        if (plan.hover) mesh.rotation.z = Math.sin(time * 0.9) * 0.03;
        material.uniforms.presence.value = clamp01(enter * 1.8);
        if (isActor) {
          actorPlace[slot].z = settled;
          if (slot === 0) material.uniforms.clay.value = clay.value;
        }
        return settled;
      },
    });
  }

  // ---------- Humo
  const smokePlanes = [[-0.9, 0], [0.7, 3.1], [1.7, 7.4]].map(([z, seed]) => {
    const material = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...lights, amount: { value: 0 }, time: { value: 0 }, seed: { value: seed } }, vertexShader: WORLD_VERTEX, fragmentShader: SMOKE_FRAGMENT }));
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(9, 3.6)), material);
    mesh.position.set(0, 1.55, z);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const smoke = { value: 0, target: 0 };
  const clay = { value: 1, target: 1 };

  // ---------- Entradas y salidas
  const pieces = new Map();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let frame = 0;
  let last = 0;
  let clock = 0;
  let visible = true;
  let disposed = false;

  const moving = () => currentMotion === "full";
  function wake() { if (!frame && !disposed) frame = window.requestAnimationFrame(loop); }

  function update(layers) {
    const wanted = new Set();
    let actors = 0;
    for (const layer of layers) {
      const kind = layer.kind;
      if (kind !== "light" && !PROP_PLAN[kind]) continue;
      if (kind === "casting") actors += 1;
      const slot = layer.slot % (kind === "light" ? MAX_LIGHTS : PROP_PLAN[kind].length);
      wanted.add(`${kind}-${slot}`);
    }
    wanted.add("casting-0"); // sin casting queda un doble de luz de arcilla
    clay.target = actors ? 0 : 1;
    smoke.target = layers.some((layer) => layer.kind === "smoke") ? 1 : 0;
    for (const id of wanted) {
      let piece = pieces.get(id);
      if (!piece) {
        const [kind, slot] = id.split("-");
        piece = { enter: 0, ...(kind === "light" ? { ...buildLamp(Number(slot)), ready: true } : {}) };
        if (kind !== "light") piece = Object.assign(buildFigure(kind, Number(slot)), { enter: 0 });
        scene.add(piece.group);
        pieces.set(id, piece);
      }
      piece.target = 1;
    }
    pieces.forEach((piece, id) => { if (!wanted.has(id)) piece.target = 0; });
    wake();
  }

  function approach(state, seconds, delta) {
    if (!moving()) { state.value = state.target; return false; }
    const step = delta / seconds;
    state.value += Math.max(-step, Math.min(step, state.target - state.value));
    return state.value !== state.target;
  }

  function loop(now) {
    frame = 0;
    if (disposed) return;
    if (!visible || document.hidden) return;
    if (now - last < FRAME_MS) { wake(); return; }
    const delta = Math.min(0.06, (now - last) / 1000);
    last = now;
    if (moving()) clock += delta;

    let busy = approach(clay, 1.4, delta);
    busy = approach(smoke, 3, delta) || busy;
    let contact = 0;
    contacts.forEach((item) => { item.w = 0; });
    pieces.forEach((piece) => {
      if (!piece.ready) { piece.apply(0, clock); return; }
      if (piece.enter !== piece.target) {
        piece.enter = moving()
          ? clamp01(piece.enter + (piece.target ? delta / ENTER_SECONDS : -delta / LEAVE_SECONDS))
          : piece.target;
        busy = true;
      }
      piece.group.visible = piece.enter > 0;
      const settled = piece.apply(piece.enter, clock);
      if (piece.ground && contact < CONTACTS) contacts[contact++].set(piece.ground[0], piece.ground[1], piece.ground[2], settled);
    });
    smokePlanes.forEach((plane) => {
      plane.visible = smoke.value > 0;
      plane.material.uniforms.amount.value = smoke.value;
      plane.material.uniforms.time.value = clock;
    });

    // Como al cerrar el diafragma: cada foco extra modela, pero no quema la imagen.
    lights.exposure.value = 1.42 / (1 + 0.13 * lights.lightLevel.value.reduce((sum, level) => sum + level, 0));

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    const sway = moving() ? Math.sin(clock * 0.23) * 0.14 : 0;
    camera.position.set(sway + pointer.x * 0.5, 1.62 - pointer.y * 0.16, camera.userData.distance);
    camera.lookAt(0, 1.2, 0);
    renderer.render(scene, camera);
    if (busy || moving()) wake();
  }

  function resize() {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 500 ? 1.75 : 1.4));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.userData.distance = Math.max(6.3, 9.5 / Math.max(1, camera.aspect));
    camera.updateProjectionMatrix();
    last = 0;
    wake();
  }
  const onPointer = (event) => {
    if (!moving() || event.pointerType === "touch") return;
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const onVisibility = () => { if (!document.hidden) wake(); };
  const resizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });
  resizeObserver.observe(canvas);
  visibilityObserver.observe(canvas);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  resize();

  return {
    update,
    setMotion(next) { currentMotion = next; wake(); },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
    },
  };
}
