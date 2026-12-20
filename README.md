# No roads: Ian Smith's portfolio, wild lands edition

A one-page portfolio built around one idea: every project sits somewhere with no road in.
A field journal on the left holds the facts. The land on the right is drawn live on a canvas,
and each place has one thing to do that mirrors its project.

| Place | Project | Access | Try this |
|---|---|---|---|
| The Trailhead | About | Where the road ends | Sweep the headlamp to find three cairns. Click one to go. |
| The Tepui | DFW Consumer Council | By air only | Press and hold: 250 swifts (250 travelers) answer. |
| The Bayou | Cooperative Connections | By water only | Click dark homes to connect them to the help already there. |
| The Canyon | HeatWise | On foot only | Drag the sun. The heat risk changes and the hiker finds shade. |
| The Lookout | Contact | By signal | Click the sky to send up a flare. |

Also: the field chart draws your route as you travel (no roads between places), your pointer leaves
a fading trail, the odometer counts how far you wandered, and there is optional ambient sound
made in the browser.

## Navigation

- Field chart pins, the cards on the trailhead page, or the "Travel on" buttons
- Arrow keys (← →), number keys 1–5, S for sound
- Hash routes: `#about`, `#dfw`, `#co-op`, `#heatwise`, `#contact`
- `?from=ps|ux|pm` sets the role line and headline to match the resume a visitor came from

## Files

- `index.html`: all the copy (TL;DRs, stats, contact)
- `css/style.css`: journal and overlay styles
- `js/app.js`: routes, field chart, panel
- `js/world.js`: canvas engine (parallax, travel transitions, trail)
- `js/scenes.js`: the five places
- `js/sound.js`: optional WebAudio ambience
- `js/util.js`: noise, ridges, pines, glows

Static files, no build step and no dependencies. Works on GitHub Pages as is.
Full case studies live on the main portfolio: https://igneousid.github.io/IanSmith_Portfolio/
