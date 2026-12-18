- The camera spirals down from the sky into a valley of flowers.
- Golden hour turns into sunset, then a blue night with stars and a rising moon.
- 950 real flowers (rose, peony, tulip, ranunculus, marigold, lotus, lavender, mogra) each turn into a **glowing night twin**.
- 200,000 blades of grass grow in tufts.
- At the end the **fireflies fly in and write "for you"** in the air, with little glowing hearts.

Made by **[Anish.Noir)**

## Run it (VS Code)
You need **Node.js 18+** (https://nodejs.org).

```bash
cd her-garden
npm install
npm run dev
```

The reel plays by itself and loops every 20 seconds.
Add `&q=medium` or `&q=low` to the link if your laptop is slow, for example `http://localhost:5173/?reel&code&q=medium`.

## Make it yours ✏️
| What to change | Where |
|---|---|
| The words the fireflies write | `src/night/FireflyHearts.jsx`, `text = 'for you'` (try her name!) |
| The POV text at the start | `src/night/Reel.jsx`, `ReelOverlay` |
| Day/night timing, colours | `src/night/tod.js` (`todAt`) |
| The camera move (spiral, orbits) | `src/night/Reel.jsx`, `camPose` |
| The code that types under the video | `src/night/CodeEditor.jsx`, `SNIPS` |
| The flowers | `public/night/daynight-atlas.png` (each flower: day image + night twin) |

## Export it as an MP4 (optional)
Keep `npm run dev` running, then in a second terminal:
```bash
pip install playwright imageio-ffmpeg
playwright install chromium
python render.py
```
You get `her_garden_reel.mp4` (1080×1920, 30 fps).

## Files
- `src/night/`: the reel
  - `Reel.jsx`: camera, timeline and titles
  - `tod.js`: time of day
  - `DayNightFlowers.jsx`: the day flowers and their night twins
  - `RealGrass.jsx`: the grass
  - `FireflyHearts.jsx`: the fireflies, hearts and "for you"
  - `NightGrade.jsx`: the moonlight colour grade
  - `CodeEditor.jsx`: the typing code
- `src/world/`, `src/garden/`: the valley (terrain, sky, sprites, photo flowers)
