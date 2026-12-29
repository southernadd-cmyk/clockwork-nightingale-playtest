# The Clockwork Nightingale

A birdsong puzzle game for one or two switches, with no timers.

**Story: the Birdsong Wire.** The robin sings on the left. Each bird along the wire changes the song in its own way, and the brass nightingale hears whatever comes out. Choose who perches where, or write the robin's song yourself, so the nightingale hears the song it needs. There are 24 songs in four gardens. Rules are learned by listening: a bird's rule appears after it has sung once.

| Bird | What it does to the song |
| --- | --- |
| Blackbird | Sings it backwards |
| Great tit | Sings the last note twice |
| Dunnock | Skips the first note |
| Wren | Turns Hold into Trill |
| Song thrush | Sings the whole song twice |
| Magpie | Steals every Trill |

Songs are one line each in `story.js`. `node story.test.cjs` solves every one of them and prints the answers.

**Free play** is a garden music box. Choose two or three notes, wind the key, and collect eighteen birds, each answering with a real field recording. Nothing is timed.

[Play the game](https://southernadd-cmyk.github.io/clockwork-nightingale-playtest/)

## Licence

The [MIT licence](LICENSE) covers this game's own source code only. The bird recordings and other third-party work keep their own licences, and some of the recordings are CC BY-SA: see [CREDITS.txt](CREDITS.txt).

## Memory challenge
The normal, relaxing game keeps clues visible. In Menu → Settings, turn on Memory challenge to study a clue and recall the remaining notes once you select the first note. The clue hides after every note; Menu → Review clue restores it and reads it aloud. Clear notes or finish the call to see the clue again. There is no timer or penalty, and the journal remains available. The setting is remembered for the current Hub profile (or standalone browser).
