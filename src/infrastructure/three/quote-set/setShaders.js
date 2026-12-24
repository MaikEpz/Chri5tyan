import { MAX_ACTORS, MAX_LIGHTS } from "./setLayout.js";

// Misma luz para todo: cada foco es un cono suave que cae con la distancia.
const LIGHT = /* glsl */ `
  #define LIGHTS ${MAX_LIGHTS}
  #define ACTORS ${MAX_ACTORS}
  uniform vec3 lightPosition[LIGHTS];
  uniform vec3 lightAim[LIGHTS];
  uniform vec3 lightColor[LIGHTS];
  uniform float lightLevel[LIGHTS];
  uniform float exposure;

  vec3 beam(int i, vec3 p, out vec3 direction) {
    vec3 toLight = lightPosition[i] - p;
    float far = dot(toLight, toLight);
    direction = toLight / sqrt(far);
    float cone = dot(-direction, normalize(lightAim[i] - lightPosition[i]));
    return lightColor[i] * lightLevel[i] * smoothstep(0.42, 0.93, cone) / (far + 0.9);
  }
  vec3 film(vec3 x) {
    x *= exposure;
    x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
    return pow(clamp(x, 0.0, 1.0), vec3(1.0 / 2.2));
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float clouds(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.7) * 0.3 + noise(p * 4.3 + 9.1) * 0.15; }
`;

export const WORLD_VERTEX = /* glsl */ `
  varying vec3 world;
  varying vec3 facing;
  varying vec2 at;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    world = p.xyz;
    facing = normalize(mat3(modelMatrix) * normal);
    at = uv;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;

/** Ciclorama: la sombra de cada persona sale de cruzar el rayo hacia cada foco con su silueta. */
export const STAGE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform sampler2D silhouettes;
  uniform vec4 actorBox[ACTORS];
  uniform vec3 actorPlace[ACTORS];
  uniform vec4 contact[16];
  varying vec3 world;
  varying vec3 facing;

  float shadowOf(vec3 p, vec3 l) {
    float lit = 1.0;
    for (int a = 0; a < ACTORS; a++) {
      if (actorPlace[a].z < 0.01) continue;
      float t = (actorPlace[a].y - p.z) / (l.z - p.z);
      if (t <= 0.0 || t >= 1.0) continue;
      vec3 hit = mix(p, l, t);
      vec2 uv = vec2((hit.x - actorPlace[a].x) / actorBox[a].x + 0.5, hit.y / actorBox[a].y);
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
      float edge = smoothstep(0.0, 0.12, uv.x) * smoothstep(0.0, 0.12, 1.0 - uv.x) * smoothstep(0.0, 0.1, 1.0 - uv.y);
      uv = vec2((float(a) + 0.02 + uv.x * 0.96) / float(ACTORS), uv.y);
      float soft = 1.0 + 4.0 * length(hit - p) / (length(l - hit) + 0.4);
      lit *= 1.0 - 0.86 * actorPlace[a].z * edge * textureLod(silhouettes, uv, min(soft, 4.0)).r;
    }
    return lit;
  }
  void main() {
    vec3 n = normalize(facing);
    float grain = clouds(world.xy * 1.7 + world.z * 1.3);
    vec3 paint = vec3(0.5, 0.47, 0.435) * (0.9 + 0.2 * grain) * (0.97 + 0.06 * noise(world.xz * 60.0 + world.y * 47.0));
    vec3 total = vec3(0.045, 0.043, 0.046);
    for (int i = 0; i < LIGHTS; i++) {
      if (lightLevel[i] < 0.001) continue;
      vec3 d;
      vec3 b = beam(i, world, d);
      total += b * max(dot(n, d), 0.0) * shadowOf(world, lightPosition[i]);
    }
    float touch = 1.0;
    for (int k = 0; k < 16; k++) {
      if (contact[k].w < 0.01) continue;
      vec2 r = (world.xz - contact[k].xy) / vec2(contact[k].z, contact[k].z * 0.55);
      touch *= 1.0 - 0.72 * contact[k].w * exp(-dot(r, r) * 2.2) * smoothstep(0.5, 0.0, world.y);
    }
    gl_FragColor = vec4(film(paint * total * touch) + (hash(gl_FragCoord.xy) - 0.5) * 0.012, 1.0);
  }`;

/** Persona o equipo: foto con relieve. Sin actor elegido se ve de arcilla, como un doble de luz. */
export const FIGURE_VERTEX = /* glsl */ `
  uniform float mirror;
  varying vec3 world;
  varying vec2 at;
  void main() {
    vec4 p = modelMatrix * vec4(position, 1.0);
    world = p.xyz;
    at = vec2(mix(uv.x, 1.0 - uv.x, mirror), uv.y);
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;

export const FIGURE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform sampler2D photo;
  uniform sampler2D relief;
  uniform float mirror, clay, presence, glow;
  varying vec3 world;
  varying vec2 at;
  void main() {
    vec4 texel = texture2D(photo, at);
    if (texel.a < 0.03) discard;
    vec3 n = texture2D(relief, at).xyz * 2.0 - 1.0;
    n.x *= 1.0 - 2.0 * mirror;
    n = normalize(n);
    vec3 albedo = pow(texel.rgb, vec3(2.2));
    float light = dot(albedo, vec3(0.3, 0.59, 0.11));
    albedo = mix(albedo * 1.5 + 0.006, vec3(0.4, 0.385, 0.365) + light * 0.12, clay);
    vec3 total = vec3(0.05, 0.05, 0.056) + vec3(0.03, 0.026, 0.022) * n.y;
    vec3 edge = vec3(0.0);
    for (int i = 0; i < LIGHTS; i++) {
      if (lightLevel[i] < 0.001) continue;
      vec3 d;
      vec3 b = beam(i, world, d);
      float lambert = dot(n, d);
      total += b * max((lambert + 0.12) / 1.12, 0.0);
      // Un foco por detras dibuja el borde de la figura.
      float behind = smoothstep(0.1, -0.5, d.z);
      edge += b * behind * pow(1.0 - clamp(n.z, 0.0, 1.0), 1.6) * smoothstep(-0.25, 0.55, dot(normalize(n.xy + 1e-4), normalize(d.xy)));
    }
    vec3 color = albedo * total + edge * (0.035 + albedo * 0.7);
    color += pow(texel.rgb, vec3(2.2)) * glow * smoothstep(0.55, 0.9, light);
    gl_FragColor = vec4(film(color), texel.a * presence);
  }`;

/** Focos: cuerpo negro mate y difusor que se enciende. */
export const LAMP_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform vec3 emission;
  uniform vec3 albedo;
  uniform float presence;
  varying vec3 world;
  varying vec3 facing;
  varying vec2 at;
  void main() {
    vec3 n = normalize(gl_FrontFacing ? facing : -facing);
    vec3 total = vec3(0.05);
    for (int i = 0; i < LIGHTS; i++) {
      if (lightLevel[i] < 0.001) continue;
      vec3 d;
      vec3 b = beam(i, world, d);
      total += b * (max(dot(n, d), 0.0) + 0.06);
    }
    vec2 c = at - 0.5;
    vec3 color = albedo * total + emission * (1.0 - 0.9 * dot(c, c));
    gl_FragColor = vec4(film(color), presence);
  }`;

export const HALO_FRAGMENT = /* glsl */ `
  uniform vec3 tint;
  uniform float level;
  varying vec2 at;
  void main() {
    float r = length(at - 0.5) * 2.0;
    gl_FragColor = vec4(tint * level * (pow(max(0.0, 1.0 - r), 2.6) * 0.5), 1.0);
  }`;

/** Humo: solo se ve donde un foco lo atraviesa. */
export const SMOKE_FRAGMENT = /* glsl */ `
  ${LIGHT}
  uniform float amount, time, seed;
  varying vec3 world;
  varying vec2 at;
  void main() {
    vec2 p = world.xy * 0.75 + vec2(time * 0.05 + seed, -time * 0.03);
    float body = smoothstep(0.32, 0.8, clouds(p + clouds(p * 1.6 + seed) * 0.8));
    float low = mix(1.0, 0.35, smoothstep(0.3, 2.6, world.y));
    vec2 rim = smoothstep(0.0, 0.18, at) * smoothstep(0.0, 0.18, 1.0 - at);
    vec3 total = vec3(0.05);
    for (int i = 0; i < LIGHTS; i++) {
      if (lightLevel[i] < 0.001) continue;
      vec3 d;
      total += beam(i, world, d) * (0.35 + 0.5 * max(-d.z, 0.0));
    }
    gl_FragColor = vec4(film(total * 0.5), body * low * rim.x * rim.y * amount * 0.5);
  }`;
