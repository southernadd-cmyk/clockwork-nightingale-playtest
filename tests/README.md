# Nightingale preview regression

Run from this repository with Node 22 and Playwright:

```sh
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium
node tests/preview-regression.mjs
```

The script loads the deployed hidden Hub preview in isolated browser contexts and substitutes the local game files only in those browsers. It does not write to the deployed site. `HUB_URL` can point to an equivalent Hub preview on a different origin. `SCREENSHOTS` optionally saves test screenshots. For WebKit, install the Playwright WebKit browser and its OS dependencies, then run with `BROWSER=webkit`. `CHROME_BIN` can point to an existing Chrome installation. Override `PLAYWRIGHT_MODULE` if Playwright lives in another checkout.

The script checks remapped one- and two-switch inputs, manual reset after clear/miss/landing, visible journal controls, clearing notes at arrival (without dismissing the bird), recorded song playback, no repeat action with empty notes, calling the next bird without a separate clear, the hedge unlock, profile save isolation, and return to the game card. Reduced motion and no-WebGL runs check that the stills load, there are no flight or landing animation states, and no 3D bird models are downloaded; a normal-motion run checks that 3D flight still works. OS reduced motion is also checked. The clockwork bird portrait loads in all game modes, highlights only during the lure, and the key icon leaves the existing switch target and accessible label intact. Real switches, native mobile devices and audio output are not covered.

## Local viewport regression

Run `node tests/viewport.mjs` with the same Playwright installation to check
the game inside an isolated same-origin frame. It uses local files and a
temporary journal containing six discoveries. It checks manual switch
navigation, the layout of each panel, all 18 journal cards in order, page
wraparound, filtering and the text supplied to speech. This test uses still
images and does not require the deployed Hub.

## Story

`node story.test.cjs` solves all 24 songs, checks that each bird puzzle has one
answer, and checks that hints always lead to it.

`python tests/story.py layout 390x844` plays every song at one screen size,
with right and wrong answers, and fails on clipped or overlapping parts.
`python tests/story.py switches` uses one and two switches in a Hub frame.
`python tests/story.py birds` checks the live 3D robin and nightingale.
Each is a separate browser, so run them one at a time on a small machine.
