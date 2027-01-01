# Earworm

Five-minute piano sight-reading practice, aimed at roughly Grade 3 to 4. Works in any modern browser and installs to the home screen on Android and ChromeOS.

- **Tap the rhythm**: tap against a pulse that can fade away, then see whether each bar came out the same length.
- **Find the barlines**: add the missing barlines using the time signature.
- **Spot the shape**: intervals, chord inversions, scale or arpeggio, and chord names.
- **Jumps by ear**: hear an interval, name it, then sing it back and check.
- **Play a phrase**: read a new four-bar phrase at the piano while the bars vanish behind you: first alone with just the pulse, then with the app playing along. The order is a setting, and lives in `GOES` in `app.js`.

Most stars are for finishing and keeping going, with a few for accuracy. Stars buy toys, floors, treats and outfits for a cartoon hamster, which can be watched in its cage.

Plain HTML, CSS and JavaScript with no build step. `music.js` makes and draws the music and plays sound; `app.js` runs the activities; `pet.js` and `pet.css` are the hamster, its cage and the stars. Serve with GitHub Pages from the root of `main`.

**Connect piano**, at the foot of the first page, shows each note from a digital piano plugged in by USB. It uses Web MIDI, so it needs Chrome or Edge, a secure (https) address and the player's permission.

Progress stays in the browser's localStorage (`earworm-v1`) on each device. Nothing is sent anywhere unless sharing is turned on.

**Share between devices**, also at the foot of the first page, keeps one save on two or more devices. One device makes a private code and the others enter it once. The save is encrypted on the device with a key made from the code, then kept in Firestore, so the database holds nothing readable. Changes made offline on several devices are merged, not overwritten. The merge rules are in `sync.js`, and `firestore.rules` is the copy of the database's security rules (paste it into the Firebase console if it changes).

Uses [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT) and the Lexend typeface (SIL Open Font License).
