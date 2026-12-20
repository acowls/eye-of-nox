# Isla’s hunt — organiser’s guide

**Spoilers below.** The pack and the website are local changes until they are published. The QR is already set to <https://acowls.github.io/eye-of-nox/hunt/>; the new scanner will not appear there until the changes are deployed to GitHub Pages.

## Print and place

Print [`print/hunt-pack-a4.pdf`](print/hunt-pack-a4.pdf) on A4 at **100% / actual size**, with no “fit to page”. It contains all eight sheets below; individual PDFs are also in [`print/`](print/). Each rune square should measure about **15 cm across**. Keep the QR separate from the rune artwork; don’t crop, cover or mark the squares. Labels below each square are for the organiser and are not part of the tracking image.

1. **First clue** — hand [`01-first-clue.pdf`](print/01-first-clue.pdf) to Isla. No hiding spot.
2. **Dartboard** — place [`02-dartboard-qr-and-clue.pdf`](print/02-dartboard-qr-and-clue.pdf) beside the dartboard. It contains the hunt’s **one QR code** and the written clue to the notice board. Scan the QR using the iPhone camera, open it in Safari and allow Camera. Keep the site available to scan every rune.
3. **Top of notice board** — [`03-noticeboard-rune.pdf`](print/03-noticeboard-rune.pdf). Reveals a lyre and a hint toward the cello.
4. **Cello** — [`04-cello-rune.pdf`](print/04-cello-rune.pdf). Reveals the bard’s record and plays a reveal sound followed by the bard. Tap **Play the bard** if Safari blocks automatic audio. Open the strings page to replay the voice and solve the musical puzzle. The reward leads to the laundry chute.
5. **Laundry chute** — [`05-laundry-rune.pdf`](print/05-laundry-rune.pdf). Opens the word game; its answer is **CRYPT**. Solving it reveals the board-game cupboard clue. If all six guesses are used, **Play again** retries the same word.
6. **Board-game cupboard** — [`06-boardgames-rune.pdf`](print/06-boardgames-rune.pdf). Opens the gem-order/Mastermind puzzle. Solving it reveals the pottery shed clue.
7. **Pottery wheel or shed** — [`07-pottery-rune.pdf`](print/07-pottery-rune.pdf). Opens the potion puzzle. Solving it reveals the chest clue.
8. **Front of chest under the stairs** — [`08-chest-rune.pdf`](print/08-chest-rune.pdf). Reveals the birthday character and “Happy Birthday Isla”.

There are **six AR runes and one QR code**. The old main-site and birthday QR codes belong to the older separate experiences; do not substitute them for the hunt QR. After each puzzle, use **Return to the rune scanner**, tap Begin the magic again, and scan the next rune. The labels reveal locations, so cover or trim the label *only*, not the square, if you want them hidden from Isla.

## Audio and words for future recordings

Place source recordings in [`../audio/incoming/`](../audio/incoming/); they are ignored by Git and are not automatically added to the site. Tell us what each file is for so it can be prepared and connected. The inbox currently contains `six-strings-guard.mp3`, `magical-reveal.mp3` and the alternative `mystical-reveal.mp3`. The hunt currently uses the first two: the cello plays `magical-reveal.mp3` followed by the bard, and the bard page can replay `six-strings-guard.mp3` alone. The alternative is not used. Audio deliberately added to the public website can be downloaded by anyone.

The bard’s existing spoken verse is:

> Six strings guard the ancient gate.<br>
> Three notes shall determine your fate.<br>
> From deepest thunder to the brightest flame,<br>
> Play the correct notes to advance the game.

Suggested scripts for recordings later (currently **written only**, not automatic speech):

**Opening clue → dartboard**

> Where tiny arrows take their flight,<br>
> A numbered circle waits in sight.<br>
> Find the board where players aim—<br>
> Your quest begins beside the game.

**Dartboard → notice board**

> Another board holds notes, not scores;<br>
> Its messages may open doors.<br>
> Look up high, where notices stay,<br>
> And find the rune to lead the way.

**Notice board → cello**

> This lyre has a taller cousin: four strings, a wooden voice and a bow.

**Solved strings → laundry chute**

> A clean note rings; now clothes take flight.<br>
> Like rogues, they slip from sight.<br>
> Find the secret passage down below,<br>
> Where shirts and socks on wash day go.

**Solved word → board-game cupboard**

> Steak your claim, but don't show your hand—<br>
> Find the cupboard where board games stand.

**Solved gems → pottery shed**

> A spinning wheel that travels nowhere<br>
> Turns humble clay to vessels fair.<br>
> Seek the shed where pots are spun;<br>
> There the next enchantment has begun.

**Solved potion → chest**

> Beneath the steps where shadows rest,<br>
> Your final treasure sleeps inside a chest.

**Final message**

> Happy Birthday, Isla!

These are also stored in [`story.json`](story.json). After editing that file, run `python3 scripts/build-hunt-pack.py` from the repository root to update the website’s story module and the printed pages. Voice recordings do not update automatically. When publishing changed text, increment the `story.mjs?v=` import versions in `hunt/app.mjs` and the four game apps, then increment each changed app’s script version in its HTML, to avoid stale browser caches.

## Organiser’s testing notes

- Try every printed rune and QR on the actual iPhone in Safari over HTTPS, in the places and lighting where they will be used. Avoid glare, give Camera and Microphone permission, and turn sound up. The scanner needs internet for its libraries. Desktop simulations do not guarantee iPhone tracking.
- The strings solution is **E, G, B** in that order, one clear note at a time; focused mode accepts E3, G3 and B3. Let each note ring and damp it before the next. The hint “Every Great Bard” gives their initials. Real guitar/microphone testing is essential.
- The gem order is random. Four different gems are used once; six attempts are allowed. If necessary, start a new lock.
- The potion order is **Moonflower → Dragon Scale → Phoenix Ash → Basilisk Venom**.
- Hunt progress is saved separately from the standalone games when browser storage is available. After a rehearsal use each game’s Play again/New word/Brew again control so it is ready for the real hunt. In hunt mode, a new word remains CRYPT.
- The clue text and recordings are public once published; the hunt is for fun, not a security boundary.

## Rebuilding tracking and print assets

The QR points to the GitHub Pages URL above. If the website URL changes, regenerate `hunt/assets/launch-qr.png` for the new **HTTPS** hunt URL before rebuilding the print pack. The build script uses Pillow and Georgia or DejaVu Serif fonts.

The six target images are compiled together in this exact order: notice board, cello, laundry, board games, pottery, existing birthday rune. If any rune image changes, regenerate the print sheets **and** recompile `hunt/assets/targets/hunt.mind` from those exact six images. `scripts/compile-hunt.cjs` does that using Playwright, Chromium, a local web server and the MindAR 1.2.5 compiler; it requires network access. Increment the `.mind?v=` version in both `hunt/index.html` and `hunt/app.mjs`, then retest all six sheets. Do not draw labels or QR codes on the target squares.
