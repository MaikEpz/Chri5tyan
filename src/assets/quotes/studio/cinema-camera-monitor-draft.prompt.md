# Camera with open LCD — draft, not integrated

Generated with the built-in image generation tool. The draft output has an opaque checkerboard, not true alpha. With user authorization, tools/prepare-camera-monitor.cjs removed the background locally and produced cinema-camera-monitor.webp with true alpha. The cleaned WebP is integrated into the studio and preload; the original draft is retained for reproducibility.

## Initial prompt

Use case: precise-object-edit.
Edit target: the provided transparent cinema camera cutout.
Change ONLY this: add one realistic small flip-out LCD monitor on an articulated side hinge, opened toward the operator behind the camera, so its illuminated display is clearly visible from our existing rear three-quarter viewpoint. Attach it physically to the visible left/back side of the camera body. Show a subtle warm neutral live view of an empty studio on the LCD, with tiny white framing guides and a small red recording dot, no legible text. The monitor should be a modest practical camera screen, not an oversized tablet. Keep it beside the camera body, not towering above the top handle.
Preserve this exact camera model, rear-facing orientation, lens direction away from viewer toward upper-right, black and brass materials, tripod, original silhouette except the added screen, proportions, lighting, entire camera and feet, original 1024x1536 portrait framing and object scale. Do not rotate the camera, do not show the front lens glass, do not shorten or lengthen the tripod.
Output a genuine transparent-alpha cutout, with clean transparent space outside camera and screen. No opaque backdrop, no floor, no painted checkerboard, no glow cloud around the object, no watermark. Photorealistic asset for compositing into a dark studio webpage.

## Background correction attempt (also returned opaque output)

Use case: background-extraction. Remove the entire white and gray checkerboard background from this image. It is currently painted opaque into the pixels; replace it with genuine fully transparent alpha=0 pixels, including all gaps between tripod legs, underneath the body, between monitor and handle. Output an RGBA PNG transparent cutout. Keep the camera, open powered-on LCD screen, tripod, framing and every object detail exactly unchanged. Do not draw a checkerboard to represent transparency. Do not add any replacement color, backdrop, shadows or glow outside the object. Only remove the background.

## Reference-preserving attempt (also returned opaque output)

Edit Image 1, preserving its actual transparent background and alpha channel. Image 2 is ONLY a reference for the small open illuminated side LCD screen to add. Add that side screen to Image 1 camera, facing the operator. Keep the original Image 1 camera, tripod, orientation, framing, scale and all transparent pixels unchanged except where the screen is inserted. Output transparent background RGBA, NOT a checkerboard illustration. All background including between tripod legs must be physically transparent in the output file. No backdrop or ground shadow.
