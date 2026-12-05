# DeskCat

A cute, free-roaming desktop pet cat for Windows (and macOS). It sits on your desktop, blinks, wanders around, chases your cursor, naps, and reacts when you click or drag it. Built with Electron as a transparent, always-on-top overlay that stays click-through everywhere except on the cat itself.


## ✨ Features

- Sits and blinks until dragged or chased by cursor movement.
- Every 10 minutes: walks around the screen, plays with its paws, and goes to sleep.
- Click while sleeping to wake it up (stretches → walks to a random spot → sits again).
- Rapid cursor movement near the cat triggers cursor chasing.
- Reminder notification every 4.5 hours to feed & pet the cat (if you add Step 1).
- Customization note: Mention CAT_SIZE in src/renderer/loop.js (multiples of 32 like 64, 96, 128).

## Cloning & Running the App
Prerequisites
Node.js 18+
Git
1. Clone and install dependencies
```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd deskcat
npm install
```
2. Add the sprite art 

If assets/cats/cat.png is not already extracted, unzip the bundled packs:

Windows (PowerShell):

``` powershell
Expand-Archive -Force bundled-assets\cat-art.zip    assets\cats
```

macOS / Linux:

``` bash
unzip -o bundled-assets/cat-art.zip    -d assets/cats
unzip -o bundled-assets/cat-sounds.zip -d assets/sounds
```

Without art files, the app falls back to an orange placeholder square.

3. Run in development
```bash
npm start
```
4. Run unit tests
```bash
npm test
```
5. Build a standalone Windows executable (.exe)
```bash
npm run dist
```

This outputs a self-contained app to dist/DeskCat-win32-x64/DeskCat.exe.
(If DeskCat.exe is already running, close it from the system tray before running npm run dist.)

## Credits & License
Code: MIT — see LICENSE.
Bundled Cat Art & Sounds: See bundled-assets/CREDITS.txt. The MIT license covers the source code only; bundled assets remain under their creators' terms.