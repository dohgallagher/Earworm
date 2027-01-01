# Earworm

Five-minute piano sight-reading practice, aimed at roughly Grade 3 to 4. Works in any modern browser and installs to the home screen on Android and ChromeOS.

- **Tap the rhythm**: tap against a pulse that can fade away, then see whether each bar came out the same length.
- **Find the barlines**: add the missing barlines using the time signature.
- **Spot the shape**: intervals, chord inversions, scale or arpeggio, chord names, and intervals by ear.
- **Play a phrase**: read a new four-bar phrase at the piano while the bars vanish behind you.

Plain HTML, CSS and JavaScript with no build step. `music.js` makes and draws the music and plays sound; `app.js` runs the activities. Serve with GitHub Pages from the root of `main`.

**Connect piano**, at the foot of the first page, shows each note from a digital piano plugged in by USB. It uses Web MIDI, so it needs Chrome or Edge, a secure (https) address and the player's permission.

Progress stays in the browser's localStorage (`earworm-v1`) on each device. Nothing is sent anywhere.

Uses [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT) and the Lexend typeface (SIL Open Font License).
