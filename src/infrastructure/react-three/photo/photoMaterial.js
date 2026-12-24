import * as THREE from "three";
import { PHOTO_CAMERA } from "../sceneConfig.js";

// La luz esta "horneada" en una fotografia renderizada desde la camara de la web.
// El shader la proyecta sobre una geometria sencilla: realismo completo sin luces en tiempo real.
export function getPhotoProjection(source = PHOTO_CAMERA) {
  const camera = new THREE.PerspectiveCamera(source.fov, source.aspect, 0.1, 200);
  camera.position.copy(source.position);
  camera.lookAt(source.target);
  camera.updateMatrixWorld(true);
  return new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
}

export function createPhotoMaterial(photo, source) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { photo: { value: photo }, projector: { value: getPhotoProjection(source) }, time: { value: 0 }, grain: { value: 0.022 } },
    vertexShader: /* glsl */ `
      varying vec3 world;
      void main() {
        vec4 position4 = modelMatrix * vec4(position, 1.0);
        world = position4.xyz;
        gl_Position = projectionMatrix * viewMatrix * position4;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D photo;
      uniform mat4 projector;
      uniform float time, grain;
      varying vec3 world;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec4 clip = projector * vec4(world, 1.0);
        vec3 color = texture2D(photo, clamp(clip.xy / clip.w * 0.5 + 0.5, 0.001, 0.999)).rgb;
        // Nubes muy lentas: solo respira lo que recibe sol.
        float sun = smoothstep(0.16, 0.6, max(color.r, color.g));
        color *= 1.0 + sun * (0.05 * sin(time * 0.21) + 0.025 * sin(time * 0.53 + 1.3));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (hash(gl_FragCoord.xy + floor(time * 18.0) * 7.3) - 0.5) * grain;
      }`,
  });
}
