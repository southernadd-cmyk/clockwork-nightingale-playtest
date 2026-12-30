# Tests

`node story.test.cjs` solves all 24 songs, checks that each bird puzzle has one
answer, and checks that hints always lead to it.

`python tests/story.py layout 390x844` plays every song at one screen size,
with right and wrong answers, and fails on clipped or overlapping parts.
`python tests/story.py switches` uses one and two switches in a Hub frame.
`python tests/story.py birds` checks the live 3D robin and nightingale.
Each is a separate browser, so run them one at a time on a small machine.
