# Earworm

Five-minute piano sight-reading practice, aimed at roughly Grade 3 to 4. Works in any modern browser and installs to the home screen on Android and ChromeOS.

- **Tap the rhythm**: tap against a pulse that can fade away, then see each bar drawn against the written notes, measured from the player's own beat one. How long each note is held is shown too, and mentioned once the bars are even; it never changes the result. The counting can be shown under the notes.
- **Find the barlines**: add the missing barlines using the time signature. A first miss shows what each bar adds up to, then there is a second try.
- **Spot the shape**: intervals, chord inversions, scale or arpeggio, and chord names. The pattern is marked on the stave after answering, or before it as a clue, with a rule for working it out.
- **Jumps by ear**: hear an interval, name it, then sing it back and check. The notes stay within about an octave, pitched for a young voice, and can be moved a little lower or higher.
- **Feel the beat**: hear a short tune with no count-in, tap along with its beat, then say whether it is in two, three or four time or 6/8. The music is shown afterwards. Takes turns with Jumps by ear in the daily plan (`beat.js`).
- **Play a phrase**: read a new four-bar phrase at the piano while the bars vanish behind you: first alone with just the pulse, then with the app playing along. One complete go counts towards the day, and the second earns a further star. The order is a setting, and lives in `GOES` in `app.js`.

Most stars are for finishing and keeping going, with a few for accuracy. Stars buy toys, floors, treats and outfits for a cartoon hamster, which can be watched in its cage.

Each activity follows its own steps, from about Grade 1 to Grade 4, based on ABRSM's 2027-28 piano sight-reading requirements. The steps are the `STEPS` table in `progress.js`. Each day starts with something comfortable, then revisits something that was hard, then works on the newest step. Help, such as notes that stay on the page, is taken away only once a step is secure. Two or three good days move an activity on; two hard days in a row ease it back. Levels can also be chosen by hand. **No piano today** swaps the phrases for tapping tunes, and still makes a full day. The progress page shows days practised, and compares earlier and later results on the same step.

It opens from a saved copy on the device, so it works without a signal after the first visit. A new version is fetched in the background: it shows at once if nothing has been touched yet, and otherwise at the next opening. Any new file must be added to `FILES` in `sw.js`.

Plain HTML, CSS and JavaScript with no build step. `music.js` makes and draws the music and plays sound; `app.js` runs the activities; `progress.js` chooses what comes next and remembers results; `feedback.js` draws what is shown after an answer; `pet.js` and `pet.css` are the hamster, its cage and the stars. Serve with GitHub Pages from the root of `main`.

**Connect piano**, at the foot of the first page, shows each note from a digital piano plugged in by USB. Once connected, **Play a phrase** follows what was played and afterwards says how the beat went, then where any pauses were, then, if asked, shows the music over a piano roll with what was played laid over what was written (`roll.js`). `listen.js` does the matching. It uses Web MIDI, so it needs Chrome or Edge, a secure (https) address and the player's permission.

Progress stays in the browser's localStorage (`earworm-v1`) on each device. Nothing is sent anywhere unless sharing is turned on.

**Share between devices**, also at the foot of the first page, keeps one save on two or more devices. One device makes a private code and the others enter it once. The save is encrypted on the device with a key made from the code, then kept in Firestore, so the database holds nothing readable. Changes made offline on several devices are merged, not overwritten. **Stop sharing on this device**, on the same page, leaves the other devices as they are. **Start again from nothing**, on the same page, clears every linked device and asks for a typed word first. The merge rules are in `sync.js`, and `firestore.rules` is the copy of the database's security rules (paste it into the Firebase console if it changes).

A day's practice can be split: everything but Play a phrase on a phone, then the phrases on any linked device. Practice done with no signal is kept on that device and shared the next time Earworm is open there with a signal; the first page says which it is.

The piano is recorded: `piano.mp3` holds 17 notes, and the code in `music.js` stretches them to fill the gaps. If it can't be read, a plain tone is used instead. The beat and the drums are made in code.

Uses [VexFlow](https://github.com/0xfe/vexflow) 4.2.5 (MIT) and the Lexend typeface (SIL Open Font License), and notes from the Salamander Grand Piano by Alexander Holm ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), shortened and evened out in loudness.
