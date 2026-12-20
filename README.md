# The Eye of Nox

A small, static, camera-based WebAR prototype for Isla. The printed rune reveals a purple crystal and a clue. Nothing needs to be installed on the iPhone, and there is no backend or Apple developer account.

## Isla’s complete birthday hunt

See the **[organiser’s guide](hunt/ORGANISER.md)** for the full trail, six labelled rune sheets, the single dartboard QR, audio inbox, future voice scripts and solution hints. The complete eight-page [print pack](hunt/print/hunt-pack-a4.pdf) is A4 at 100% scale. The new scanner is at `/hunt/` once these files are published; the original standalone experiences remain separate. Test on the intended iPhone and printed paper before the hunt.

## The Arcane Lock

The [gem-order puzzle](https://acowls.github.io/eye-of-nox/lock/) gives Nox six attempts to discover a randomly selected order of four distinct gems. Each gem is used once. After a guess, the seal reports how many gems are in the correct position and how many belong elsewhere; because all four gems are always used, those counts add up to four. The current puzzle is saved on the device when browser storage is available. **Start a new lock** chooses a different order.

Opening the lock currently reveals a **placeholder**, not a location clue. Replace `REVEALED_CLUE` in `lock/clue.mjs` and set `IS_PLACEHOLDER` to `false` when the real clue is ready. When publishing a new clue, add or increment version queries on the clue import in `lock/app.mjs` and the app script in `lock/index.html`, so browsers do not keep the cached placeholder. The puzzle runs entirely in the browser, so the order and clue are not secure secrets. Run the exhaustive scoring checks with `node --test tests/lock.test.mjs`.

## The Bard’s Enchanted Strings

The [musical puzzle](https://acowls.github.io/eye-of-nox/bard/) listens for a three-note melody and lights one rune for each correct note. Tap **Start listening** and allow microphone access, then play **one note at a time**, letting each ring until it is recognised and damping the string before the next. Chords are not supported. There is an optional hint on the page.

The default **Focused** range is 150–350 Hz. The optional **Wide guitar** range is approximately 75–1,350 Hz, intended to cover the standard six-string guitar range; it is experimental. Notes are identified by pitch and octave, not by which string or fret was used, and the puzzle accepts the matching note names in any octave within the selected range. The tuner uses A4 = 440 Hz. Quiet surroundings, a reasonably tuned instrument and placing the phone close to it help. Overlapping notes or background music may be misread; a genuinely out-of-range note is shown on the tuner but does not advance the puzzle.

For testing the configured melody on a standard-tuned guitar (spoiler), the focused range includes E3 on the D string’s second fret, open G3 and open B3. Let each note ring until its rune lights and damp it before the next.

Microphone audio is analysed on the device and is not recorded or uploaded. The microphone stops when the player stops listening, completes the puzzle or leaves the page. Pitch detection uses a lightweight YIN-style estimator based on [de Cheveigné and Kawahara’s 2002 paper](https://doi.org/10.1121/1.1458024), without a runtime library. A successful seal reveals a **placeholder** until the real clue is supplied; edit `bard/clue.mjs` to replace it and set `IS_PLACEHOLDER` to `false`. When publishing a new clue, add or increment version queries on the clue import in `bard/app.mjs` and the app script in `bard/index.html`, so browsers do not keep the cached placeholder. Run the pitch and sequence tests with `node --test tests/bard.test.mjs`. Synthetic note tests are useful but do **not** establish reliability on an actual iPhone or guitar; both ranges need hands-on testing.

## The Alchemist’s Trial

The [ingredient-order puzzle](https://acowls.github.io/eye-of-nox/alchemist/) uses the alchemist’s three notes to work out the order of four ingredients. The player may change the order before brewing; the game gives no correctness hints for individual selections. A correct brew bubbles and reveals a message. Reduced-motion preferences skip the animation. Progress is saved on the device when local storage is available.

The revealed message is **currently a placeholder**, not a treasure-hunt clue. Replace `REVEALED_CLUE` in `alchemist/clue.mjs` with the real wording and set `IS_PLACEHOLDER` to `false` when it is ready. Run the puzzle logic checks with `node --test tests/alchemist.test.mjs`.

## The Arcane Word

The [D&D-inspired word game](https://acowls.github.io/eye-of-nox/wordle/) is a replayable, five-letter puzzle with six guesses. New answers are chosen from the agreed list of 250 fantasy and D&D words; any valid five-letter dictionary word can still be guessed. Guessing a word from the fantasy list triggers a magical flourish, even if it isn't the answer. Reduced-motion preferences keep the text acknowledgement without the animation. Existing games with an older answer can finish; the next game uses the new list.

The game also has a link from the main page, so the existing main QR gives access to it. It needs no camera, account or backend; its current game is saved in the browser when local storage is available. Selecting **New word** starts another puzzle.

The permitted guesses use the five-letter subset of the public-domain [ENABLE word list](https://github.com/brokensandals/wordlists/blob/456e3754f23ff60e6b23873454b403a11b944afc/lists/enable1.txt). The subset is stored in `wordle/allowed-words.txt`, so the game does not depend on an external dictionary service. Rebuild it, if needed, with `python3 scripts/build-word-list.py`. The themed answer list is in `wordle/game-core.mjs`.

Run the word-game logic checks with `node --test tests/wordle.test.mjs`. The result colours also carry different symbols and accessible labels.

## Isla’s birthday rune

There is also a **separate** birthday experience at <https://acowls.github.io/eye-of-nox/birthday/>. The original crystal and both QR codes are unchanged.

1. Print [`birthday/print/nox-rune-a4.pdf`](birthday/print/nox-rune-a4.pdf) on A4 at **100% / actual size**. The white-background square is approximately 150 mm on each side.
2. Scan [`birthday/print/launch-qr.png`](birthday/print/launch-qr.png) separately from the printed illustration and open the page in iPhone Safari.
3. Allow the camera and point it at the entire **birthday rune**. The supplied full-body halfling artwork appears above an inscribed disc. “Happy Birthday Isla” is arranged around the lower edge. Move slowly and keep the illustration in view.

The character is a **flat transparent image** that faces the camera, not a 3D model. The disc has 3D depth and gently floats; reduced-motion settings stop the floating. For a tracking-only test, open the birthday URL with `?mode=shape`. Both the artwork and inscription are published as part of the public site. Real iPhone and printed-paper testing remain necessary.

`scripts/make-birthday-art.py` draws the birthday rune, print sheet and disc texture using Pillow. If you change the rune, recompile `birthday/assets/nox-target.mind` from that exact PNG and print a new sheet. It does not change the original target or the supplied character image.

## Start here

1. Print [`print/nox-rune-a4.pdf`](print/nox-rune-a4.pdf) on **A4 at 100% / actual size**. The white-background square should measure approximately **150 × 150 mm**. Place it flat in good light, without glare. Do not crop it or print a different image.
2. Scan the separate [`print/launch-qr.png`](print/launch-qr.png), or open <https://acowls.github.io/eye-of-nox/> **directly in Safari on the iPhone**.
3. Tap **Begin the magic** and allow the camera. Hold the whole illustration in view. A crystal should appear; tap it to reveal the message. The **Read the message** button is an alternative if tapping the crystal is difficult.

The tracking files were recompiled from the white-background artwork. For reliable recognition, print the updated sheets; older parchment-coloured prints may not track as well. Each print sheet contains the same image as its tracking file, uncropped. The QR code must be **separate** from the illustration, not drawn on or over it. Replacing the image means recompiling it and printing a new sheet.

### Tracking-first diagnostic

For the first phone test, add `?mode=shape` to the published page URL. This shows a plain stationary purple box instead of the animated crystal and turns off the clue. Check that the box appears and stays over the sheet as you move slowly. Once that works, open the normal URL to test the crystal and clue. Losing sight of the rune should hide the object; point back at it to find it again.

## Publishing on GitHub Pages

The intended repository is `acowls/eye-of-nox` and the Pages URL is <https://acowls.github.io/eye-of-nox/>. A public Pages site exposes all its files, including the clue, to anyone who visits or inspects it. The following steps describe how to publish a copy or set up Pages again:

1. Create a repository on GitHub and upload the contents of this folder, including `index.html`, `styles.css`, `app.js` and the entire `assets` folder, at the **repository root**. The `print` folder is useful to keep with it. A public Pages site exposes all its files, including the clue, to anyone who visits or inspects it.
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, select the branch containing the files and the **/(root)** folder, and save. Depending on your GitHub plan, the repository may need to be public.
3. Wait for the Pages deployment to finish and use the HTTPS link shown in Settings → Pages. A project site normally looks like `https://USERNAME.github.io/REPOSITORY/`; a user site normally looks like `https://USERNAME.github.io/`. Keep the trailing slash. All app assets use relative paths so they work under a repository subpath.
4. Visit that exact URL on the iPhone and perform the real-camera test. The page needs an internet connection to fetch A-Frame and MindAR from their pinned CDNs. It does not upload camera images to an application server; processing is in the browser.

### Regenerate the separate QR code

The included `print/launch-qr.png` points to the URL above. If the URL changes, regenerate it using the exact working HTTPS URL. For example, with Node.js installed, replace the example address in this command:

```bash
npx --yes qrcode@1.5.4 -o print/launch-qr.png 'https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/'
```

Print or display the QR code **separately** from the tracking illustration. Scan it with the iPhone and confirm it opens the page in Safari.

## Testing on the intended iPhone

Record the iPhone model and iOS version. Use Safari over HTTPS, not a `file://` link or an ordinary LAN HTTP URL. Test:

- Camera permission allowed, then denied. If previously denied, open Safari’s website settings and allow Camera before retrying.
- The `?mode=shape` box, then the normal crystal and its tap/Close interaction.
- Bright and dim indoor light, glare, flat paper and paper held upright; start with the complete 15 cm square visible and move slowly.
- Move the target out of view and back. Try portrait/landscape rotation and a page reload.
- A few minutes of tracking for heat, battery use and stability. If tracking is poor, try better light, less glare and a different distance first.

**Status:** a desktop Chromium test with a simulated camera feed detected both white-background runes, showed the correct effects and recovered after tracking loss. The two runes did not trigger each other in this test. Missing-target, missing-library, denied-camera, repository-subpath and shape-mode checks also passed. The phone, paper and real-world tracking still require hands-on validation. These checks do not prove that every iPhone or lighting condition will work.

There is an [open upstream report](https://github.com/hiukim/mind-ar-js/issues/581) of MindAR 1.2.5 failing to start on an iPhone 16 Pro Max with iOS 27.0 because of a shader error. This is a device-specific report, not a confirmed failure on every iPhone; record the actual model and iOS version when testing.

## Recompile if the artwork changes

1. Use the [MindAR image-target compiler](https://hiukim.github.io/mind-ar-js-doc/tools/compile) with the exact PNG to be printed. Its [instructions](https://hiukim.github.io/mind-ar-js-doc/quick-start/compile) explain how to inspect the distribution of detected features. Aim for a good spread rather than just a high count.
2. Download the resulting `.mind` file and replace `assets/nox-target.mind`. Keep a copy of the exact source image as `assets/nox-rune.png`.
3. Recreate the print sheet without cropping, stretching, or overlaying the image. Print a new sheet; test it on the phone. The included original artwork and sheet were created by `scripts/make-art.py` using Pillow. Running it changes/recreates both; always recompile afterwards.

When republishing a changed target, increment its `?v=` asset versions in the page and app together so a browser doesn't keep the old tracking file.

The supplied targets were compiled with MindAR 1.2.5. Their feature distribution is useful as a preliminary check, but it is not a substitute for testing the printed sheets on the intended iPhone.

## Implementation notes

- [MindAR 1.2.5](https://github.com/hiukim/mind-ar-js) and [A-Frame 1.5.0](https://aframe.io/) are the combination in MindAR’s [installation guide](https://hiukim.github.io/mind-ar-js-doc/installation). They are pinned, rather than silently updating to a newer A-Frame. MindAR’s image tracking works from the camera feed; it does not require iOS WebXR.
- MindAR starts only after the player taps. It hides its target entity on tracking loss. The app guards against clicks while the target is lost, provides a larger tap area and offers an accessible button. Exit or a reload stops camera tracks.
- MindAR reports a generic camera failure rather than a reliable permission-denied reason. The error message therefore covers both denied access and an unavailable/in-use camera. Other errors cover insecure origins, unavailable browser APIs, library/target loading, and startup failure.
- On-screen overlays use safe-area spacing for iPhone. Reduced-motion preferences disable the crystal animation.
- `plan.md` is the original prototype brief; the birthday hunt is documented separately in `hunt/ORGANISER.md`.
