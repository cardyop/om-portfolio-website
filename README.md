# Portfolio

**Live:** https://cardyop.github.io/om-portfolio-website/

A one-page portfolio with a scroll-driven 3D race car.

```bash
npm install
npm run dev      # work on it
npm run build    # finished site, in dist/
npm run publish-site   # build it and put it online
```

## Fill in your details

Everything about you is in `src/data/portfolio.ts`. Lines marked `MISSING` are still empty, and whatever is empty is hidden: no bio means no About section and no About link. For a project picture, put a 1280 by 800 image in `public/projects`. For a CV, put the PDF in `public` and write `'/cv.pdf'`.

After changing your name or role, retake the picture shown when the site is shared (`public/share.jpg`, 1200 by 630).

## The story

| Section | What the scroll does |
|---|---|
| Start | The car stands alone on the grid. Five red lights come on, go out, and it launches in a cloud of tyre smoke |
| About | It catches the pack, and the camera moves along its side |
| Skills | The engine cover lifts while the car keeps racing and the skills appear in groups |
| Projects | One lap each: the car drives straight on, each project has its own camera angle, and the camera swings around the car in between |
| Experience | A sideways timeline |
| Contact | The race goes on: the car head-on, lights blazing, with the others chasing it |

"View my work" and "Projects" jump straight there, without playing the animation.

## Speed

The scene draws as fast as the screen refreshes (60, 120 or more times a second), only while something moves. If a computer cannot keep up, the 3D picture gets slightly less sharp by itself, and then there are fewer cars; text never changes.

Phones, tablets and computers with 4 GB of memory or 4 cores get a light version: cars with about a quarter of the detail, six other cars instead of ten, plain ground, no motion blur, and tinted glass instead of blurred glass. See `src/lib/quality.ts`.

## Files

- `src/data/portfolio.ts`: your words
- `src/data/story.ts`: camera positions and effects
- `src/lib/stage.ts`: turns the story into one timeline
- `src/components`: `sections` (text), `three` (3D scene), `layout` (menu, rail, credits)
- `src/components/layout/Glass.tsx` and the end of `src/index.css`: the liquid glass. Chrome, Edge and Brave bend what is behind it; other browsers and phones only blur it
- `scripts/prepare-model.mjs`: shrinks the downloaded car (`npm run model -- path/to/file.glb`). Add `--plain` for a red car without any logos

The first version, about the Ferrari F2008, is the first commit in this folder's Git history.

## The race

Two classes, as in endurance racing. Our car hunts down GT3 cars: it tucks in behind, pulls out late and passes door to door, sometimes between two at once. Hypercars come from behind, much faster, and thread through everybody. There are ten other cars, but never more than five on the road at once, ours included, and four on phones; they come out of the haze and fade back into it. `src/lib/race.ts` holds the plan, the speeds and the lanes, `StartLine.tsx` the grid and red lights, `Heat.tsx` the smoke, sparks and flames, and `Effects.tsx` the motion blur.

`npm run rivals` makes the files in `public/models/rivals` from the originals in Downloads, and a lighter one of each in `lite`. `npm run model -- --lite` makes the lighter main car.

## The cars and their licences

"Ferrari 296 GT3 Verstappen.com Racing" by VTX, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): https://sketchfab.com/3d-models/ferrari-296-gt3-verstappencom-racing-185d2643d08d4a49b07591febefc80fc

- The credit in the footer has to stay, with its original title.
- **Non-commercial use only.** Swap the car if the site is used to sell something.
- The changed model (`public/models/car.glb`: simplified and split into parts) is shared under the same licence.

- The car carries the logos of Ferrari, Red Bull and other companies. The licence covers the model, not those trademarks.

- The other cars: Porsche, BMW, Mercedes-AMG and Mustang GT3 by VTX, Porsche 963 by Ddiaz Design (CC BY-NC-SA 4.0); McLaren, Ferrari 499P, Cadillac and Alpine by Dave Love SketchFab, BMW M Hybrid by amogusstrikesback2 (CC BY 4.0). Links are in the footer and in `src/data/story.ts`, and have to stay. All were simplified.

The engine is an illustration made from simple shapes.
