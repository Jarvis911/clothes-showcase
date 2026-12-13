# Atelier Rosée

An interactive React and Three.js boutique based on the supplied garment photograph. The display model, garments, furniture, jewelry, labels, illustrations and surface maps are generated locally. No remote model, font, texture or API host is required at runtime.

## Run

Run `npm run standalone` to write the bundled application and fonts into a single HTML file beside this folder. Use a current WebGL 2 browser with hardware acceleration. If local files are restricted, serve the built site from the project directory with `python3 -m http.server 4173 --directory dist` and visit `http://localhost:4173`.

For development, use Node 22.12 or newer and run `npm ci` followed by `npm run dev`. The Vite command reports the local address. Run `npm test` for TypeScript validation and `npm run standalone` to regenerate dist and the single HTML file in the parent directory.

## Exploring the shop

- Studio opens on the reference outfit. Drag the room to orbit, scroll or pinch to zoom and Shift-drag to pan. Try the four coordinated looks or choose each fabric color separately. Choose **Style look** for the swatches and bag. The menu’s **Show details** option reveals the clasp, zipper, cherry and perfume controls.
- Walk uses WASD or the on-screen arrows. Drag to look around. Hold Alt when dragging across an interactive object to turn the camera instead. The fitting rooms are behind the first clothing rail. The accessories and lounge are by the windows. Turn around from the opening position for checkout.
- Slide clothing along a rail, turn a hanger or open a garment tag. Pull a curtain or the blind cord, switch or aim a track light, lift a cloche and select jewelry. Click the lookbook on the lounge table to turn a page.
- Inspect or M enters inspection mode. Click a surface, drag to orbit it and use the focus slider, wheel or pinch for a close view. The minimum lens distance is 1 cm. The scale shows projected distance at the focus plane. Press Esc to step back. R resets the view.
- The sun opens lighting controls. Sound enables action chimes. The guide in the menu offers extra controls for the waist button, label, clasp and zipper.
- Bag sizes and selected colors persist in local browser storage. Wrapping completes a simulated checkout. Names, compositions, prices, garment sizes and the stylist suggestion are illustrative. No purchase, message or reservation is sent.

## Implementation notes

The opening JPEG is a render of the actual scene. The app removes it after the first WebGL frame. The scene runs in meters. The renderer sleeps when idle and wakes for user input and spring motion. The hero has individually generated trims, stitch paths, flocking, jewelry, fray clusters and articulated hardware. The 28 rack pieces vary seven underlying cuts and share material and construction routines. Fabric motion uses sub-stepped springs and vertex displacement. Adjacent hanger motion is constrained along the rail. Small components share interactions with their parent pieces. Structural surfaces are fixed. This is an artistic model, with no measured patterns or submillimeter calibration from the photo.

The lighting combines a procedural HDR panorama, physical louvers, directional shadows, projected window bands, and depth-based postprocessing. Planar mirrors render in Walk mode. Lace uses the floral alpha map and procedural yarn coverage. Glass refracts the studio panorama and blends with nearby objects. This avoids a second opaque scene pass and framebuffer-dependent transmission on both hardware and software WebGL. The canvas targets at most 2.25 million pixels. Software WebGL uses simpler peripheral shading and disables multisampling. High frame rates depend on the GPU and viewport. No sustained 60 FPS guarantee has been established.

## Lighting bake

Run `npm run bake` when changing the neutral pose or topology of the garment or mannequin. The script uses a bounding volume hierarchy and 84 cosine-weighted rays per vertex to calculate diffuse visibility, including partial occlusion from the lace. It regenerates `src/scene/visibility.json`. The committed file keeps the ray tracing out of the page load and production build. Direct light, reflections, window projection and textile shading run live.
