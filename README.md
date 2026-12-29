# F2008

A one-page, scroll-driven look around the Ferrari F2008. Unofficial fan project, not affiliated with Ferrari or Formula 1.

```bash
npm install
npm run dev      # work on it
npm run build    # finished site, in dist/
```

## Section plan

| | Section | What the scroll does |
|---|---|---|
| 1 | Start | Dark garage; the lights come on one by one |
| 2 | Aerodynamics | Camera drops to the front wing, air flows over the car |
| 3 | Power unit | Engine cover lifts, the engine rises, specs appear one at a time |
| 4 | Cockpit | From above, down into the driver's view |
| 5 | Tyres and brakes | Front wheel spins and slides off, the disc glows |
| 6 | Speed | The car launches and a counter climbs |
| 7 | Heritage | Vertical scroll moves a sideways timeline |
| 8 | Finish | Wide shot, buttons and credits |

## Files

- `src/data/sections.ts`: all text, specs, camera positions and effects. Start here.
- `src/lib/stage.ts`: turns that data into one timeline
- `src/hooks`: scrolling, reduced motion
- `src/components/layout`, `sections`, `three`: page frame, text, 3D scene
- `scripts/prepare-model.mjs`: makes `public/models/f1-car.glb` from the Sketchfab download (`npm run model -- path/to/file.glb`)

If the model is missing, a simple placeholder car is shown.

## What is real and what is illustrated

The race and car facts were checked against Wikipedia's articles on the Ferrari F2008, Scuderia Ferrari, the 2008 season and the 1951 British Grand Prix. The engine, airflow lines, brake glow and speed counter are illustrations, and the page says so.

The brief asked for the camera to pass over a halo. The 2008 car had none, so that shot goes straight over the cockpit.

## Credit

"2008 Ferrari F2008" by Dave Love SketchFab, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), split into parts and compressed: https://sketchfab.com/3d-models/2008-ferrari-f2008-0476bd73b8d84e0e99d5197140bc22d6. The licence requires this credit to stay. It covers the model only, not the logos and trademarks on the car.
