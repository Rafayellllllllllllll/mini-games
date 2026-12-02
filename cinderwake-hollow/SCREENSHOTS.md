# Official screenshots (to capture)

Keep image files only in `screenshots/`. This note lives beside that folder because a non-image inside `screenshots/` is refused by the dossier. Do not invent placeholder images.

Capture in desktop Chrome from the local server, viewport **1280×720** (long side 1280, short side 720, within the cap: long side ≤ 1280, short side ≥ 480). Save as JPEG or PNG, each ≤ 256 KiB. The first file by name is the cover.

| File | URL | What the frame must show |
| --- | --- | --- |
| `1-cover.jpg` | http://localhost:8080/?shot=cover&seed=1 | Cover: lantern-tender on the shelf at dusk, HEALTH and HUNGER (and lantern) readouts, inventory with gathered emberkelp and ash, a lit wick-hearth and a windbreak, a glass-crab closing in. |
| `2-day-gather.jpg` | http://localhost:8080/?shot=day-gather&seed=1 | Bright day, character harvesting emberkelp, inventory gaining a gathered stand, HUD visible, tide out. |
| `3-build.jpg` | http://localhost:8080/?shot=build&seed=1 | A just-raised wick-hearth and a windbreak, inventory and hunger still readable, day light. |
| `4-night-threat.jpg` | http://localhost:8080/?shot=night-threat&seed=1 | Night lighting, lantern and hearth glow, glass-crab and ash-moths on screen, health and hunger under pressure. |

Wait until `window.__shotReady === true` if the capture tool can check it; otherwise wait a moment after the canvas paints.
