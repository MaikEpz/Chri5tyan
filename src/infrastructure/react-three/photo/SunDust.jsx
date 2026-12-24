import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getPhotoProjection } from "./photoMaterial.js";

const reducedMotion = () => document.documentElement.dataset.motion === "reduced";

// Motas de polvo en un solo objeto, movidas por la GPU. Solo se ven donde la foto tiene sol.
export function SunDust({ count = 150, photo, source }) {
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const { geometry, material } = useMemo(() => {
    let seed = 1847;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const positions = new Float32Array(count * 3);
    const traits = new Float32Array(count * 4);
    for (let index = 0; index < count; index += 1) {
      positions.set([-14 + random() * 13, 5.8 + random() * 9.5, -14 + random() * 20], index * 3);
      traits.set([random(), random(), random(), random()], index * 4);
    }
    const dust = new THREE.BufferGeometry();
    dust.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    dust.setAttribute("trait", new THREE.BufferAttribute(traits, 4));
    return {
      geometry: dust,
      material: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.AdditiveBlending,
        uniforms: { photo: { value: photo }, projector: { value: getPhotoProjection(source) }, time: { value: 0 }, ratio: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute vec4 trait;
          uniform sampler2D photo;
          uniform mat4 projector;
          uniform float time, ratio;
          varying float alpha;
          void main() {
            vec3 p = position;
            float t = time * (0.35 + trait.y * 0.65);
            p.x = -14.0 + mod(p.x + 14.0 + t * 0.05, 13.0);
            p.y = 5.8 + mod(p.y - 5.8 - t * 0.07 + sin(t * 0.31 + trait.x * 6.3) * 0.35, 9.5);
            p.z += sin(t * 0.17 + trait.z * 6.3) * 0.9;
            vec4 clip = projector * vec4(p, 1.0);
            vec3 behind = texture2D(photo, clip.xy / clip.w * 0.5 + 0.5).rgb;
            float sun = smoothstep(0.12, 0.42, max(behind.r, behind.g));
            float glint = pow(max(0.0, sin(time * (0.22 + trait.w * 0.3) + trait.x * 6.3)), 60.0) * step(0.72, trait.z);
            alpha = sun * (0.05 + 0.13 * trait.w + 0.6 * glint);
            vec4 view = viewMatrix * vec4(p, 1.0);
            gl_PointSize = ratio * (16.0 + 26.0 * trait.y * trait.y + 14.0 * glint) / max(1.5, -view.z);
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: /* glsl */ `
          varying float alpha;
          void main() {
            float edge = smoothstep(0.5, 0.05, distance(gl_PointCoord, vec2(0.5)));
            gl_FragColor = vec4(vec3(1.0, 0.86, 0.68) * edge * alpha, 1.0);
          }`,
      }),
    };
  }, [count, photo, source]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame(({ clock }) => {
    material.uniforms.ratio.value = pixelRatio;
    if (!reducedMotion()) material.uniforms.time.value = clock.getElapsedTime();
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={20} />;
}
