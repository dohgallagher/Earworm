# Earworm

Five-minute piano sight-reading practice, aimed at roughly Grade 3 to 4. Works in any modern browser and installs to the home screen on Android and ChromeOS.

- **Tap the rhythm**: tap against a pulse that can fade away, then see whether each bar came out the same length.
- **Find the barlines**: add the missing barlines using the time signature.
- **Spot the shape**: intervals, chord inversions, scale or arpeggio, and chord names.
- **Jumps by ear**: hear an interval, name it, then sing it back and check.
- **Play a phrase**: read a new four-bar phrase at the piano while the bars vanish behind you: first alone with just the pulse, then with the app playing along. The order is a setting, and lives in `GOES` in `app.js`.

Plain HTML, CSS and JavaScript with no build step. `music.js` makes and draws the music and plays sound; `app.js` runs the activities. Serve with GitHub Pages from the root of `main`.

Progress stays in the browser's localStorage (`earworm-v1`) on each device. Nothing is sent anywhere.

Uses [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT) and the Lexend typeface (SIL Open Font License).
