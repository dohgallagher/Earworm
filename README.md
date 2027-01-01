# Earworm

Five-minute piano sight-reading practice, aimed at roughly Grade 3 to 4. Works in any modern browser and installs to the home screen on Android and ChromeOS.

- **Tap the rhythm**: tap against a pulse that can fade away, then see whether each bar came out the same length.
- **Find the barlines**: add the missing barlines using the time signature.
- **Spot the shape**: intervals, chord inversions, scale or arpeggio, chord names, and intervals by ear.
- **Play a phrase**: read a new four-bar phrase at the piano while the bars vanish behind you.

Finishing and keeping going earns stars, whatever the answers were. Stars buy toys, floors, treats and outfits for a cartoon hamster, which can be watched in its cage.

Plain HTML, CSS and JavaScript with no build step. `music.js` makes and draws the music and plays sound; `app.js` runs the activities; `pet.js` and `pet.css` are the hamster, its cage and the stars. Serve with GitHub Pages from the root of `main`.

Progress stays in the browser's localStorage (`earworm-v1`) on each device. Nothing is sent anywhere.

Uses [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT) and the Lexend typeface (SIL Open Font License).
