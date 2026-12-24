import { useGLTF } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { EMISSIVE_LIGHT_MATERIALS, PHOTO_CAMERA, PORTRAIT_PHOTO_CAMERA } from "../sceneConfig.js";
import { SKETCH_MODE } from "../sketchMode.js";
import { getResponsiveCameraView } from "../cameraView.js";
import { SunDust } from "../photo/SunDust.jsx";
import { createPhotoMaterial } from "../photo/photoMaterial.js";
import photoUrl from "../../../assets/backgrounds/escritorio-2880.webp";
import photoPortraitUrl from "../../../assets/backgrounds/escritorio-vertical.webp";
import photoSmallUrl from "../../../assets/backgrounds/escritorio-1600.webp";
import { ModelLightRig } from "../lights/LightRigs.jsx";
import { configureExportedLight, getModelLightAnchors, hasExportedLights } from "../lights/lightUtils.js";
import {
  cloneMaterial,
  getMaterialList,
  getMonitorScreenAnchor,
  getPhoneScreenAnchor,
  isPhoneScreenMesh,
  isNearlyBlackMaterial,
} from "./modelUtils.js";

const DESK_EMISSIVE = new Map([
  ["Mesh_0.001", { color: "#302820", intensity: 0.026 }],
  ["Mesh_0.002", { color: "#171512", intensity: 0.016 }],
]);

const LIGHT_PERMEABLE_MESHES = new Set(["Object_25"]);

const ktx2Loaders = new WeakMap();

function getKtx2Loader(renderer, lowPowerMode) {
  if (!ktx2Loaders.has(renderer)) {
    const loader = new KTX2Loader()
      .setTranscoderPath(`${import.meta.env.BASE_URL}basis/`)
      .setWorkerLimit(lowPowerMode ? 1 : 2)
      .detectSupport(renderer);
    ktx2Loaders.set(renderer, loader);
  }

  return ktx2Loaders.get(renderer);
}

export function LoadedModel(props) {
  return SKETCH_MODE ? <PhotoModel {...props} /> : <ClassicModel {...props} />;
}

/** Habitacion como fotografia: la imagen lleva la luz y el modelo solo da la profundidad. */
function PhotoModel({
  lowPowerMode = false,
  source,
  onReady,
  onScreenAnchor,
  onPhoneScreenAnchor,
  onPhoneScreenActivate = () => {},
  onExportedLightsChange,
}) {
  const renderer = useThree((state) => state.gl);
  const compact = lowPowerMode || Math.max(window.innerWidth, window.innerHeight) <= 900;
  const { height, width } = useThree((state) => state.size);
  const portrait = getResponsiveCameraView(width, height).isMobilePortrait;
  const photoCamera = portrait ? PORTRAIT_PHOTO_CAMERA : PHOTO_CAMERA;
  const photo = useLoader(THREE.TextureLoader, portrait ? photoPortraitUrl : compact ? photoSmallUrl : photoUrl);
  const gltf = useGLTF(source);
  const material = useMemo(() => {
    photo.colorSpace = THREE.SRGBColorSpace;
    photo.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return createPhotoMaterial(photo, photoCamera);
  }, [photo, photoCamera, renderer]);
  const scene = useMemo(() => {
    const copy = gltf.scene.clone(true);
    copy.traverse((object) => { if (object.isMesh) object.material = getMaterialList(object.material)[0]?.name?.startsWith("foto") ? material : object.material; });
    copy.updateMatrixWorld(true);
    return copy;
  }, [gltf.scene, material]);

  useLayoutEffect(() => {
    onExportedLightsChange(true);
    onScreenAnchor(getMonitorScreenAnchor(scene));
    onPhoneScreenAnchor(getPhoneScreenAnchor(scene));
  }, [onExportedLightsChange, onPhoneScreenAnchor, onScreenAnchor, scene]);
  useEffect(() => { onReady(); }, [onReady, scene]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => {
    if (document.documentElement.dataset.motion !== "reduced") material.uniforms.time.value = clock.getElapsedTime();
  });

  const onPhone = (handler) => (event) => {
    if (!isPhoneScreenMesh(event.object)) return;
    event.stopPropagation();
    handler();
  };
  const hover = (active) => renderer.domElement.classList.toggle("is-phone-screen-hovered", active);
  return (
    <group>
      <primitive
        object={scene}
        onPointerDown={onPhone(() => { hover(false); onPhoneScreenActivate(); })}
        onPointerMove={onPhone(() => hover(true))}
        onPointerOut={onPhone(() => hover(false))}
      />
      <SunDust count={compact ? 60 : 150} photo={photo} source={photoCamera} />
    </group>
  );
}

function ClassicModel({
  lowPowerMode = false,
  source,
  onReady,
  onScreenAnchor,
  onPhoneScreenAnchor,
  onPhoneScreenActivate = () => {},
  onExportedLightsChange,
}) {
  const groupRef = useRef(null);
  const camera = useThree((state) => state.camera);
  const renderer = useThree((state) => state.gl);
  const rootScene = useThree((state) => state.scene);
  const ktx2Loader = useMemo(
    () => getKtx2Loader(renderer, lowPowerMode),
    [lowPowerMode, renderer],
  );
  const configureLoader = useCallback(
    (loader) => loader.setKTX2Loader(ktx2Loader),
    [ktx2Loader],
  );
  const gltf = useGLTF(source, false, true, configureLoader);
  const [modelLights, setModelLights] = useState({ points: [] });
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const handleModelPointerDown = useCallback((event) => {
    if (!isPhoneScreenMesh(event.object)) return;
    event.stopPropagation();
    renderer.domElement.classList.remove("is-phone-screen-hovered");
    onPhoneScreenActivate();
  }, [onPhoneScreenActivate, renderer.domElement]);
  const handleModelPointerMove = useCallback((event) => {
    if (!isPhoneScreenMesh(event.object)) return;
    event.stopPropagation();
    renderer.domElement.classList.add("is-phone-screen-hovered");
  }, [renderer.domElement]);
  const handleModelPointerOut = useCallback((event) => {
    if (!isPhoneScreenMesh(event.object)) return;
    event.stopPropagation();
    renderer.domElement.classList.remove("is-phone-screen-hovered");
  }, [renderer.domElement]);

  useEffect(() => () => {
    renderer.domElement.classList.remove("is-phone-screen-hovered");
  }, [renderer.domElement]);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    // El boceto ya viene en las coordenadas de la camara: no se recentra.
    if (!SKETCH_MODE) {
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      group.position.set(-center.x, -box.min.y, -center.z);
    }
    group.updateMatrixWorld(true);
    const containsExportedLights = hasExportedLights(scene);
    setModelLights(containsExportedLights ? { points: [] } : getModelLightAnchors(scene, group));
    onExportedLightsChange(containsExportedLights);
    onScreenAnchor(getMonitorScreenAnchor(scene));
    onPhoneScreenAnchor(getPhoneScreenAnchor(scene));
  }, [onExportedLightsChange, onPhoneScreenAnchor, onScreenAnchor, scene]);

  useEffect(() => {
    scene.traverse((object) => {
      if (object.isLight) {
        configureExportedLight(object);
        if (lowPowerMode) object.castShadow = false;
        return;
      }

      if (!object.isMesh) return;
      const isLightPermeable = LIGHT_PERMEABLE_MESHES.has(object.name);
      object.castShadow = !lowPowerMode && !isLightPermeable;
      object.receiveShadow = !lowPowerMode;
      if (object.name === "Object5") {
        object.material = new THREE.MeshBasicMaterial({
          color: "#10282f",
          side: THREE.DoubleSide,
        });
        object.renderOrder = 8;
        return;
      }
      if (object.material) {
        object.material = cloneMaterial(object.material);
        const deskEmissive = DESK_EMISSIVE.get(object.name);
        getMaterialList(object.material).forEach((material) => {
          material.side = THREE.DoubleSide;
          if (deskEmissive && material.emissive) {
            material.emissive.set(deskEmissive.color);
            material.emissiveIntensity = deskEmissive.intensity;
          }
          const lightConfig = EMISSIVE_LIGHT_MATERIALS.get(material.name);
          if (lightConfig) {
            object.castShadow = !lowPowerMode;
            material.emissive = new THREE.Color(lightConfig.color);
            material.emissiveIntensity = material.name === "m_lamp" ? 5.2 : 2.6;
            material.toneMapped = false;
          }
          if (isNearlyBlackMaterial(material)) {
            material.color.setRGB(
              Math.max(material.color.r, 0.035),
              Math.max(material.color.g, 0.04),
              Math.max(material.color.b, 0.045),
            );
            material.roughness = Math.min(material.roughness ?? 0.5, 0.42);
          }
          if (!isLightPermeable && !deskEmissive && !lightConfig && material.emissive) {
            if (material.map) {
              material.emissive.set("#ffffff");
              material.emissiveMap = material.map;
              material.emissiveIntensity = 0.016;
            } else {
              material.emissive.copy(material.color).lerp(new THREE.Color("#ffffff"), 0.06);
              material.emissiveIntensity = 0.023;
            }
          }
          material.needsUpdate = true;
        });
      }
    });

    let active = true;
    Promise.resolve()
      .then(() => renderer.compileAsync?.(rootScene, camera))
      .catch(() => undefined)
      .finally(() => {
        if (active) onReady();
      });

    return () => { active = false; };
  }, [camera, lowPowerMode, onReady, renderer, rootScene, scene]);

  return (
    <group ref={groupRef}>
      <primitive object={scene} onPointerDown={handleModelPointerDown} onPointerMove={handleModelPointerMove} onPointerOut={handleModelPointerOut} />
      <ModelLightRig lights={modelLights} />
    </group>
  );
}
