# Dawn Chorus

**A birdsong logic puzzle for one or two assistive switches, with no decision timers.**

[Play Dawn Chorus](https://southernadd-cmyk.github.io/clockwork-nightingale-playtest/) · [Play through the Switch Game Hub](https://southernadd-cmyk.github.io/switch/)

**Dawn Chorus** is the current game. The original repository address and internal save identifier are retained for compatibility; neither is the game's title.

**Story.** At dawn, birds sing in each other's silences. Each bird has its own rhythm of singing and resting. Decide when each one comes in, so that every beat is filled and nobody sings over anybody. There are 24 choruses in four gardens, sung with real field recordings. The illustrated conductor’s desk places the numbered score at the centre, with bird portraits, rhythms and the filled-beat count alongside it.

| Garden | What is new |
| --- | --- |
| The flower garden | Birds take turns, and later a woodpigeon has already started |
| The woodland path | More voices and longer songs |
| The glasshouse | One bird too many: who is not needed? |
| The window | The song goes round, so a bird can start near the end and finish at the beginning |

## How to play

1. Choose **Start Story**, or use **Choose a chorus** to revisit a puzzle.
2. Choose a bird and inspect its pattern of song and silence. Choose a legal beat for the bird to start singing. The numbered score shows the occupied and available beats. Each bird's pattern stays the same, and some beats are already occupied by the woodpigeon.
3. Arrange the other birds so all beats are covered without overlap. You can move a bird again, send it away, ask for a hint or listen to the current chorus. Later gardens include spare birds and looping beats. **Hint** gives a gentle clue; choose **Stronger hint** instead of Hint again to see which birds can lead to a complete score and why other fits fail. Neither hint moves your birds or reveals the entire arrangement.
4. Completing a chorus plays the arrangement using the real bird recordings and lets you progress towards the next part of the clockmaker's story. Finished arrangements are remembered as you played them. Use **Choose a chorus**, choose one marked **Saved**, then **Listen to saved chorus** to hear your own finished score without solving it again. Listening does not advance the story or overwrite an unfinished replay. Older completed saves without the original arrangement retain their completion marks but need to be solved once more to record a performance.

## Expert choruses

Optional **Expert choruses** on the main menu opens four 18-beat window puzzles: First light, After the rain, Tangled refrain and Before sunrise. Each mixes fixed woodpigeon beats, a different spare bird and a looping score. Every puzzle has one solver-verified solution that requires wrapping a song across beat 18 and beat 1. Both hint levels, undo, cancellation and listening work here too. Expert completion, finished scores and unfinished arrangements save separately for each player; they never change the original 24-chorus story, bird discoveries or ending.

## Switch controls and accessibility

- **One switch:** wait for the highlight, then press your switch to choose.
- **Two switches:** Next switch moves the highlight; Select switch chooses. Use the Hub's manual scan setting for this mode.
- Settings offers sound, optional spoken labels/information, scan speed and scanning. When embedded, the game receives shared Hub scan, speech and display settings, including reduced motion. The visual beat patterns and written hints are available without birdsong audio; playing a chorus does not require any timed input.
- The Hub manifest opts in to player-specific local saves. Each chorus remembers its unfinished arrangement and one undo alongside solved choruses, saved performances, encountered birds and the last selection. Cancel move puts a lifted bird back. The puzzle menu offers **Undo last move** and **Start again**. Standalone saves remain separate from Hub-profile records. Use **Continue Story** to return to a saved chorus and **Exit to Hub** from the main menu when embedded.
- Browser input/audio simulation is not proof of physical-switch or real-audio accessibility. See the [Hub accessibility guide](https://github.com/southernadd-cmyk/switch/blob/main/accessibility.md) for setup and testing criteria.

## Development

Run `node story.session.test.cjs` for a simulated save, cancellation, undo and profile check. Choruses are one line each in `story.js`. `node story.test.cjs` solves every one, prints the answers, and works out the exact chance of solving it by random legal moves. `story.css` provides the illustrated conductor’s desk, numbered score and responsive layout; `index.html` provides the game shell; `engine.js` contains the existing bundled rendering and shared scanner integration. The engine is fetched as a separate versioned file so it can be cached independently of the profile-specific page. After editing `engine.js`, update both `engine.js?v=…` references in `index.html` (first 16 lowercase hex characters of its SHA-256); CI checks the fingerprint and script syntax.

## Offline play (Switch Game Hub)

The game publishes a verified runtime manifest and scoped worker for the Hub's optional downloads. Once the Hub offers Offline options, download while connected; story and expert saves stay in the existing per-player keys. Offline speech uses an available local device voice, or shows the text if unavailable, without changing the saved voice preference. After changing any runtime asset, run `node tools/build-offline-release.cjs` and commit the refreshed `offline-manifest.json`. The original unreferenced `nightingale.glb` and `cover.png` remain archival; the Hub downloads the compressed current cover and all existing runtime art and recordings.

## Licence

The [MIT licence](LICENSE) covers this game's own source code only. The bird recordings and other third-party work keep their own licences, and some of the recordings are CC BY-SA: see [CREDITS.txt](CREDITS.txt).
