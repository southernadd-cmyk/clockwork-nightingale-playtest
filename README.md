# The Clockwork Nightingale

A birdsong puzzle game for one or two switches, with no timers.

**Story: Dawn Chorus.** At dawn, birds sing in each other's silences. Each bird has its own rhythm of singing and resting. Decide when each one comes in, so that every beat is filled and nobody sings over anybody. There are 24 choruses in four gardens, sung with real field recordings.

| Garden | What is new |
| --- | --- |
| The orchard | Birds take turns, and later a woodpigeon has already started |
| The water garden | More voices and longer songs |
| The aviary | One bird too many: who should stay quiet? |
| The observatory | The song goes round, so a bird can start near the end and finish at the beginning |

Choruses are one line each in `story.js`. `node story.test.cjs` solves every one, prints the answers, and works out the exact chance of solving it by random legal moves.

**Free play** is a garden music box. Choose two or three notes, wind the key, and collect eighteen birds, each answering with a real field recording. Nothing is timed.

[Play the game](https://southernadd-cmyk.github.io/clockwork-nightingale-playtest/)

## Licence

The [MIT licence](LICENSE) covers this game's own source code only. The bird recordings and other third-party work keep their own licences, and some of the recordings are CC BY-SA: see [CREDITS.txt](CREDITS.txt).

## Memory challenge
The normal, relaxing game keeps clues visible. In Menu → Settings, turn on Memory challenge to study a clue and recall the remaining notes once you select the first note. The clue hides after every note; Menu → Review clue restores it and reads it aloud. Clear notes or finish the call to see the clue again. There is no timer or penalty, and the journal remains available. The setting is remembered for the current Hub profile (or standalone browser).
