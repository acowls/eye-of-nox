# The Eye of Nox: Printed-Image WebAR Prototype

## Goal
Build a no-install augmented-reality treasure-hunt prototype for Isla's D&D character, Nox Hecate. On an iPhone, open a website, allow camera access, point at a printed A4 sheet, and see an animated purple crystal anchored to the illustration. Tapping the crystal reveals a clue leading to Fireball Island.

## Scope (MVP)
- One printed tracking image, roughly 15 x 15 cm on A4.
- One image target compiled to `.mind` format.
- One mobile web page with camera permission and image tracking.
- One animated, rotating/pulsing purple crystal, anchored above the target.
- Tap interaction that displays a readable clue.
- HTTPS hosting on GitHub Pages; separate QR code linking to the hosted page.
- Test on the actual iPhone in Safari.

Not in MVP: indoor location tracking, multiple targets, accounts, backend, native iOS app, full treasure-hunt flow.

## Player experience
1. Find the printed magical rune and a separate QR code.
2. Scan QR code to open the hosted site in Safari.
3. Tap Start and grant camera access.
4. Aim at the rune; crystal appears over the paper.
5. Walk around slightly; crystal remains aligned with the rune.
6. Tap crystal to read: "The Eye sees beyond mortal sight. Where flames consume an island, the next fragment awaits." (Fireball Island.)
7. If tracking is lost, hide or fade the crystal; show a helpful prompt to re-aim.

## Proposed stack
- MindAR.js image tracking (A-Frame integration is simplest for an MVP; Three.js integration is an alternative).
- A-Frame for a basic 3D crystal, animation and click interaction; use Three.js directly only if needed.
- Static HTML/CSS/JavaScript, no server-side code.
- GitHub Pages over HTTPS.
- MindAR image-target compiler to produce the `.mind` file from the exact image being printed.

Verify current package versions, CDN URLs, browser compatibility and target-compilation instructions against upstream documentation before implementing. Avoid depending on iPhone Safari's native WebXR support; use MindAR's camera-based image tracking.

## Assets
- `assets/nox-rune.png`: distinctive, asymmetric, high-detail illustration, ideally high contrast with textured corners and no large blank/repetitive regions. Keep the exact source image for target compilation.
- `assets/nox-target.mind`: compiled from that image.
- `print/nox-rune-a4.pdf`: A4 print layout with the image approximately 150 mm square; do not crop, distort or stretch it relative to the compiled image.
- `print/launch-qr.png` (or PDF): QR code to the deployed HTTPS URL, positioned separately from the tracking image.
- Optional `assets/crystal.glb`; for first test, a low-poly crystal built from simple geometry is sufficient.

## Suggested repository structure
```
/
  index.html
  styles.css
  app.js
  assets/
    nox-rune.png
    nox-target.mind
    crystal.glb              # optional
  print/
    nox-rune-a4.pdf
    launch-qr.png
  README.md
  plan.md
```

## Implementation tasks
- [ ] Design the image target. Use a complex asymmetrical arcane illustration rather than a simple symmetric rune.
- [ ] Compile the target into `.mind`; inspect target quality and revise artwork if needed.
- [ ] Create the A4 printable sheet at a known physical size; print at 100% scale.
- [ ] Build a static AR page with Start button, camera permission/error messaging and tracking status.
- [ ] Configure one MindAR image target and a scene anchored to it.
- [ ] Render a purple faceted crystal slightly above the target plane; animate slow rotation and gentle glow/pulse.
- [ ] Add tap/pointer interaction that opens a mobile-friendly clue panel with a Close button.
- [ ] Hide the object when target tracking is lost; offer simple re-acquisition instructions.
- [ ] Host on GitHub Pages via HTTPS and create a QR code for the final URL.
- [ ] Test with the actual printed target on the intended iPhone in Safari.
- [ ] Refine performance, scale, legibility, tracking stability and loading behaviour.

## Acceptance criteria
- No app installation or Apple developer account needed.
- QR opens the website on the iPhone.
- User can grant camera access and see the live camera view.
- Printed rune reliably triggers the crystal under ordinary indoor lighting.
- Crystal remains approximately anchored while moving the phone slowly around the sheet.
- Tapping the crystal displays the Fireball Island clue.
- When the target leaves the frame, the experience recovers when the target returns.
- Helpful error states for denied camera permission, unsupported device/browser, and asset-loading failure.

## Testing checklist
- iPhone model and iOS version: record during testing.
- Safari over HTTPS, not a local `file://` page.
- Bright and dim indoor lighting; avoid glare and reflections.
- Paper flat on table, then held upright; test different angles and distances.
- Print scaling set to 100%; avoid low-resolution or blurry printing.
- Test tap targets, orientation changes, page reload, camera permission denial and reacquisition.
- Check performance and overheating during a few minutes of use.
- Confirm QR code is not accidentally treated as part of the image target.

## Likely pitfalls
- A simple circular rune may track poorly due to symmetry and insufficient distinctive features.
- Compiling from an image that differs from the printed artwork can reduce recognition.
- iOS camera permissions require a secure context (HTTPS) and user interaction may be necessary to start video/audio.
- Browser tracking is marker/image-relative, not persistent room-scale positioning.
- Heavy models, particles and shaders may perform badly on older iPhones; start simple.
- Hosting via GitHub Pages requires correct relative asset paths, especially under a repository subpath.

## Future treasure-hunt expansion
- Additional image targets for Book of Shadows, Fireball Island, Christmas tree and final dragon seal.
- Different creatures, spell effects and clue panels for each target.
- Optional QR-linked Wordle, patron voice message and 3D-printed cipher artefacts.
- A final three-seal puzzle revealing the treasure location.

## First coding milestone
Get a basic coloured 3D shape anchored to the printed target on the iPhone. Only then add the crystal visuals, animation and clue interaction. This isolates tracking problems from rendering problems.
