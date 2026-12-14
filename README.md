# Atelier Rosée

An interactive React and Three.js boutique based on the supplied garment photographs. The display model, garments, furniture, jewelry, labels, illustrations and surface maps are generated locally. No remote model, font, texture or API host is required at runtime.

## Run

Run `npm run standalone` to write the bundled application and fonts into a single HTML file beside this folder. Use a current WebGL 2 browser with hardware acceleration. If local files are restricted, serve the built site from the project directory with `python3 -m http.server 4173 --directory dist` and visit `http://localhost:4173`.

For development, use Node 22.12 or newer and run `npm ci` followed by `npm run dev`. The Vite command reports the local address. Run `npm test` for TypeScript validation, shopping flow tests and scene checks and `npm run standalone` to regenerate dist and the single HTML file in the parent directory.

## Exploring the shop

- Studio opens on the reference outfit. Use the camera icon for the studio angle, full look, close-up and back view. Drag the room to orbit, scroll or pinch to zoom and Shift-drag to pan. The first look pairs a fitted black camisole with ivory floral embroidery and denim shorts. Use the right arrow for the navy button set with a shoulder bag, sheer puff top, navy dot sash and white ruched blouse in photo order. The arrows cycle through eleven looks. Choose **Change outfit** to pair any of seven tops with shorts, the pleated skirt or the denim mini. Switch fabric colors and add individual pieces or the pair to your bag. The camera reframes the outfit above the controls on phones. The menu’s **Show details** option reveals the clasp, zipper, cherry and perfume controls.
- Walk uses WASD or the on-screen arrows. Drag to look around. Hold Alt when dragging across an interactive object to turn the camera instead. The fitting rooms are behind the first clothing rail. The accessories and lounge are by the windows. Turn around from the opening position for checkout.
- Slide clothing along a rail, turn a hanger or open a garment tag. Pull a curtain or the blind cord, switch or aim a track light, lift a cloche and select jewelry. Click the lookbook on the lounge table to turn a page.
- Inspect or M enters inspection mode. Click a surface, drag to orbit it and use the focus slider, wheel or pinch for a close view. The minimum lens distance is 1 cm. The scale shows projected distance at the focus plane. Press Esc to step back. M returns to the mode you were using before inspection. R resets the view and stand height.
- The sun opens lighting controls. Battery saver in the menu limits rendering to 1.05 million pixels, disables multisampling and halves the lens samples. The interface stays at the display resolution. Sound enables action chimes. The guide in the menu offers extra controls for the waist button, label, clasp and zipper.
- The bag remembers item sizes and colors in local browser storage when available. When storage is blocked, the bag stays in memory for the current visit. Wrapping completes a simulated checkout. Names, compositions, prices, garment sizes and the stylist suggestion are illustrative. No purchase, message or reservation is sent.

## Implementation notes

The opening JPEG and twenty alternative garment previews are renders of the actual scene. Run `node scripts/wardrobe.cjs` after replacing those renders to regenerate the wardrobe thumbnail sheet. This script needs Playwright and Chromium. The app hides the opening image after the first WebGL frame. If WebGL 2 is disabled or the graphics context is lost, the catalog swaps stills to preview all 21 garment combinations in their default colors. Color swatches, the bag and virtual wrapping remain available. Retry reloads the page. The scene runs in meters. The renderer sleeps when idle and wakes for user input and spring motion. The hero has individually generated trims, stitch paths, flocking, jewelry, fray clusters and articulated hardware. The 28 rack pieces vary seven underlying cuts and share material and construction routines. Fabric motion uses sub-stepped springs and vertex displacement. Adjacent hanger motion is constrained along the rail. Small components share interactions with their parent pieces. Structural surfaces are fixed. This is an artistic model, with no measured patterns or submillimeter calibration from the photo.

The lighting combines a procedural HDR panorama, physical louvers, directional shadows, projected window bands, and depth-based postprocessing. Planar mirrors render in Walk mode. Lace uses the floral alpha map and procedural yarn coverage. Glass refracts the studio panorama and blends with nearby objects. This avoids a second opaque scene pass and framebuffer-dependent transmission on both hardware and software WebGL. The canvas targets at most 2.25 million pixels. During sustained camera movement with slow frames, the studio renders to a smaller area of the scene buffer. A stationary camera restores the full target. Repeated threads and beads use simpler geometry at a distance, with full detail available in Inspect. Software WebGL uses simpler peripheral shading and disables multisampling. High frame rates depend on the GPU and viewport. No sustained 60 FPS guarantee has been established.

## Verification

Open the site with `?benchmark=1` to test Studio on your own GPU. Leave the tab visible and the controls alone during the one-second warmup and eight-second orbit. The readout shows the average frame rate and the 95th percentile of browser frame intervals. At 60 FPS, each frame has about 16.7 ms. Higher intervals indicate slower frames. Results stay on your device. Reload to repeat or remove the query to return to normal operation.

Run `node scripts/check.mjs --profile` to measure CPU time for camera updates, picking, brushing the lace and moving the clasp. These local measurements exclude GPU rendering.

Run `npm test` to check saved bag recovery, all eleven looks, all 21 garment combinations, inspection transitions, product actions, ray picking, the clasp and zipper, jewelry, blinds and finite positions after exercising the scene. These tests use real geometry with canvas painting stubbed out.

The optional browser suite needs Playwright and Chromium. Install them locally with `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium`, or point `CHROMIUM_PATH` at an existing Chromium installation. After building, run `npm run preview` in one terminal and `node scripts/browser-check.cjs http://localhost:4173/` in another. It uses fresh sessions and checks touch interaction in both orientations, styling, sizes, the bag, simulated checkout, Walk, the inspection lens, lighting and the storage and WebGL fallbacks.

## Lighting bake

Run `npm run bake` for the halter and denim set, `npm run bake -- --blouse` for the polka-dot blouse and `npm run bake -- --camisole` for the camisole after changing the neutral pose or topology. The script uses a bounding volume hierarchy and 84 cosine-weighted rays per vertex to calculate diffuse visibility, including partial occlusion from the lace. These regenerate `src/scene/visibility.json`, `src/scene/blouseLight.json` and `src/scene/camiLight.json`. The committed data keeps the ray tracing out of the page load and production build. Direct light, reflections, window projection and textile shading run live.
