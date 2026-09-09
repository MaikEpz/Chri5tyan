# Dron en vuelo

Mode: built-in image_gen, reference-based edit. No CLI generation.
Reference: `drone-kit.webp`.
Final asset: `drone-flying.webp` (1536 × 1024, transparent WebP).

## Initial prompt

Use case: precise-object-edit. Input image 1 is the edit target and style reference. Create a replacement transparent sprite for an interactive filmmaking studio. Show ONLY the same dark gray camera quadcopter, now FLYING, with all four arms fully extended, all four propellers deployed and subtly spinning, front camera gimbal clearly visible. Preserve its angular charcoal body, small warm gold accents and realistic slightly faceted 3D rendering. Front three-quarter viewpoint similar to reference, whole aircraft fully in frame, centered on landscape canvas with small even transparent margins. Remove the carrying case and remote controller entirely. No ground, no platform, no floor shadow, no scenery, no extra props, no text or logos. Genuine transparent background with alpha, NOT a drawn checkerboard and NOT solid white or black. Clear sharp drone silhouette with very restrained rotor motion blur. This must read immediately as a drone hovering in the air rather than a folded kit.

## Discarded refinement prompt

Edit this drone image only. Preserve the exact drone, extended arms, position, front three-quarter viewpoint, proportions, materials and framing. Replace the motion-blurred propellers with crisp fully extended black two-blade propellers, photographed at high shutter speed while hovering. No blur, no haze or white halos anywhere. Remove the checkerboard completely and output actual transparent alpha background, no simulated transparency pattern. Only a single flying quadcopter with four deployed propellers and its camera, no floor shadow, no case, no controller, no additions. Clean isolated sprite edges suitable for a dark studio background.

## Preparation

The user selected the FIRST generation, with motion-blurred rotors, instead of the sharp-propeller refinement. Source: `exec-bb466ebf-1be6-4df2-84eb-b4fd17983b97.png`. No new image was generated for this selection.

The generated output contained an opaque neutral backdrop. Reused `tools/prepare-camera-monitor.cjs --soft-rotors` (flag after input/output filenames) to remove it and export WebP with real alpha, preserving translucent rotor blur. Original selected output retained as `drone-flying-draft.png`. Existing Reel and Spot positions and dimensions unchanged.
