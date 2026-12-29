// The scroll story: camera positions and effects for each section. The words live in portfolio.ts.
//
// The car is life size, in metres: x is its left side, y is up, z is forwards. The ground is y = 0,
// the front axle is at z = 1.2 and the rear axle at z = -1.4.
import { portfolio, type Project } from './portfolio'

export type Vec3 = [number, number, number]

/** Everything on the stage that scrolling can change. 0 is off and 1 is fully on, unless noted. */
export interface Effects {
  /** How far the headlights and floodlights have come on */ lights: number
  /** Lines of air flowing over the body */ airflow: number
  /** Engine cover lifted away */ cover: number
  /** Engine raised out of the car */ engine: number
  /** Turns per second of the wheels */ spin: number
  /** How fast the track rushes past */ speed: number
  /** 0 is alone on the track, 1 is in the middle of the pack */ pack: number
  /** The red lights: how many are on, and 6 for lights out */ start: number
  /** Smoke from the rear tyres */ smoke: number
  /** Darkens the car behind text */ dim: number
}

/** `at` runs from 0 (section arrives) to 1 (section starts to leave). `shift` moves the car on screen, as a share of its size: right, up. */
export interface Shot { at: number; position: Vec3; target: Vec3; fov: number; shift?: [number, number]; /** Tilts the camera, in degrees */ roll?: number; /** See Orbit */ angle?: number; /** No words on screen */ open?: boolean }
/** Reaches these values at `at`, taking `over` screen heights of scrolling to get there. */
export interface Cue { at: number; over: number; set: Partial<Effects> }

export type Kind = 'hero' | 'about' | 'skills' | 'project' | 'experience' | 'contact'
export interface Story {
  id: string
  kind: Kind
  /** Name in the progress rail */
  nav: string
  /** Which part of the screen the text uses. The car is moved to the other part. */
  side: 'left' | 'right' | 'bottom' | 'full'
  /** Length in screen heights, on desktop and on mobile */
  length: [number, number]
  shots: Shot[]
  cues?: Cue[]
  /** When the words go, on the same scale as the shots. Without it they stay until the section ends. */
  leave?: number
  /** The moment shown when the visitor prefers reduced motion */
  still: number
  project?: Project
  /** Which lap this project is, counting from 1 */
  lap?: number
}

const { bio, skills, projects, experience } = portfolio
const slug = (name: string) => `project-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

/** A camera on a circle around the car, in degrees: 0 is in front, 90 its left side, 180 behind, 270 its right side. Counting on past 0 or 360 keeps it turning the same way. */
interface Orbit { angle: number; distance: number; height: number; look?: Vec3; fov?: number; shift?: [number, number]; roll?: number }
const orbit = (at: number, o: Orbit, open = false): Shot => {
  const target = o.look ?? [0, 0.6, 0], a = (o.angle * Math.PI) / 180
  return { at, angle: o.angle, open, roll: o.roll ?? 0, target, fov: o.fov ?? 32, shift: o.shift ?? [0, 0], position: [target[0] + Math.sin(a) * o.distance, o.height, target[2] + Math.cos(a) * o.distance] }
}

/** Each project has its own angle: two shots while its words are up, then one with the whole screen to itself on the way to the next. */
const ANGLES: [Orbit, Orbit, Orbit][] = [
  [ // from the front, then up over the roof like a helicopter
    { angle: 16, distance: 9.4, height: 1.3, shift: [0.1, -0.3] }, { angle: -8, distance: 8.8, height: 1.2, shift: [0.1, -0.3] },
    { angle: -112, distance: 5.5, height: 8.5, look: [0, 0, 1.4], fov: 42, roll: -8 },
  ],
  [ // from behind, then low over the road at its shoulder, into the fight
    { angle: -180, distance: 10.4, height: 2.1, look: [0, 0.75, 1], fov: 34, shift: [0.1, -0.28] }, { angle: -186, distance: 9.8, height: 2, look: [0, 0.75, 1], fov: 34, shift: [0.1, -0.28] },
    { angle: -205, distance: 5.2, height: 0.95, look: [0, 0.75, 1.2], fov: 50, shift: [0, -0.06], roll: 6 },
  ],
  [ // its left side, then down on the road in front of the headlights
    { angle: -262, distance: 10, height: 1, shift: [0.1, -0.31], fov: 30 }, { angle: -276, distance: 10, height: 1, shift: [0.1, -0.31], fov: 30 },
    { angle: -335, distance: 5.6, height: 0.3, look: [0, 0.6, 0.6], fov: 48, shift: [0, -0.06], roll: -5 },
  ],
  [ // its right side, then back for the long straight
    { angle: -440, distance: 10, height: 1, shift: [0.1, -0.31], fov: 30 }, { angle: -458, distance: 10, height: 1, shift: [0.1, -0.31], fov: 30 },
    { angle: -540, distance: 10, height: 1.75, look: [0, 0.75, 1], fov: 36, shift: [0, -0.12] },
  ],
]

/** Each project is a lap: the car drives straight on below the words, and the camera moves around it. */
const lap = (project: Project, i: number): Story => {
  const [first, second, open] = ANGLES[i % ANGLES.length], turn = -720 * Math.floor(i / ANGLES.length), later = (o: Orbit) => ({ ...o, angle: o.angle + turn })
  return {
    id: slug(project.name), kind: 'project', nav: project.name, side: 'full', length: [2.9, 2.6], still: 0.3, leave: 0.66, project, lap: i + 1,
    shots: [orbit(0, later(first)), orbit(0.64, later(second)), orbit(1.1, later(open), true)],
    cues: i === 0 ? [{ at: 0, over: 0.7, set: { dim: 0.1 } }] : undefined,
  }
}

const all: (Story | false)[] = [
  {
    id: 'top', kind: 'hero', nav: 'Start', side: 'bottom', length: [3.9, 3.4], still: 0.3, leave: 0.34,
    // Alone on the grid. The words go, the camera walks past the door, five red lights, and away.
    shots: [
      { at: 0, position: [4.9, 0.7, 5.6], target: [0, 0.5, 0], fov: 32 },
      { at: 0.32, position: [4.3, 0.95, 5.9], target: [0, 0.5, 0], fov: 32 },
      { at: 0.6, position: [1.5, 0.62, -6.6], target: [0, 1.75, 4], fov: 44, shift: [0, 0], open: true },
      { at: 0.9, position: [0.5, 0.55, -6.2], target: [0, 1.8, 4], fov: 44, shift: [0, 0], open: true },
      { at: 1.06, position: [0.4, 0.6, -7.4], target: [0, 1.2, 4], fov: 50, shift: [0, 0], open: true },
    ],
    cues: [
      { at: 0.3, over: 0.75, set: { lights: 1 } }, { at: 0.84, over: 1, set: { start: 5 } }, { at: 0.87, over: 0.01, set: { start: 6 } },
      { at: 0.89, over: 0.12, set: { smoke: 1 } }, { at: 1.08, over: 0.5, set: { speed: 1, spin: 7 } }, { at: 1.16, over: 0.4, set: { smoke: 0 } }, { at: 1.3, over: 0.75, set: { pack: 1 } },
    ],
  },
  !!bio && {
    id: 'about', kind: 'about', nav: 'About', side: 'left', length: [2.2, 1.8], still: 0.4,
    shots: [
      { at: -0.22, position: [-4.4, 0.7, -4.2], target: [0, 0.6, 0.8], fov: 42, shift: [0, 0], open: true },
      { at: 0, position: [-3.6, 0.7, 4.6], target: [0, 0.55, 0.9], fov: 34 },
      { at: 1, position: [-4.6, 0.85, 2.4], target: [0, 0.55, 0.4], fov: 38 },
    ],
    cues: [{ at: 0.1, over: 0.5, set: { airflow: 1 } }, { at: 1.2, over: 0.4, set: { airflow: 0 } }],
  },
  skills.length > 0 && {
    id: 'skills', kind: 'skills', nav: 'Skills', side: 'right', length: [2.8, 2.3], still: 0.8,
    shots: [
      { at: 0, position: [3.2, 2.2, -3.4], target: [0, 0.8, -0.9], fov: 34 },
      { at: 0.4, position: [2.6, 2.2, -2.9], target: [0, 1.05, -1.05], fov: 34 },
      { at: 1, position: [3.0, 2.0, 0.6], target: [0, 1.05, -1.05], fov: 34 },
    ],
    cues: [
      { at: 0.25, over: 0.6, set: { cover: 1 } }, { at: 0.42, over: 0.5, set: { engine: 1 } },
      { at: 1.2, over: 0.35, set: { engine: 0 } }, { at: 1.35, over: 0.3, set: { cover: 0 } },
    ],
  },
  ...projects.map(lap),
  experience.length > 0 && {
    id: 'experience', kind: 'experience', nav: 'Experience', side: 'bottom', length: [3, 2.6], still: 0.5,
    shots: [
      { at: 0, position: [-4.2, 1.15, -6.4], target: [0, 0.5, 0], fov: 32 },
      { at: 1, position: [-5.0, 1.0, -4.6], target: [0, 0.5, 0], fov: 32 },
    ],
    cues: [{ at: 0.1, over: 0.5, set: { dim: 0.6 } }],
  },
  {
    id: 'contact', kind: 'contact', nav: 'Contact', side: 'bottom', length: [2.4, 2.1], still: 1,
    // The race does not end: the last picture is our car head-on, lights blazing, with the others chasing it.
    shots: [
      { at: 0, position: [-4.9, 1.3, 6.4], target: [0, 0.5, 0.2], fov: 32 },
      { at: 0.7, position: [-0.9, 1, 8.8], target: [0, 0.6, 0], fov: 32, shift: [0, 0.21], open: true },
      { at: 1, position: [0, 0.9, 8.4], target: [0, 0.6, 0], fov: 32, shift: [0, 0.21], open: true },
    ],
    cues: [{ at: 0.4, over: 0.8, set: { dim: 0 } }],
  },
]

export const STORY = all.filter(s => !!s)

/** The menu: one entry for all the projects together. */
export const MENU = STORY.filter(s => s.kind !== 'hero' && (s.kind !== 'project' || s.lap === 1)).map(s => ({ id: s.id, kind: s.kind, label: s.kind === 'project' ? 'Projects' : s.nav }))
export const FIRST_PROJECT = STORY.find(s => s.kind === 'project')?.id

const LOVE = { author: 'Dave Love SketchFab', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' }
const VTX = { author: 'VTX', licence: 'CC BY-NC-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/' }
/** The other cars. GT3 cars are passed, hypercars come past. Phones get the first three of each kind. The lamps are at [side, height, forwards]. */
export const RIVALS: { id: string; kind: 'gt' | 'hyper'; front: Vec3; rear: Vec3; title: string; url: string; author: string; licence: string; licenceUrl: string }[] = [
  { id: 'porsche', kind: 'gt', front: [0.72, 0.66, 1.86], rear: [0.62, 0.68, -2.3], title: 'Porsche 992 GT3 R "Rexy Skeleton"', url: 'https://sketchfab.com/3d-models/porsche-992-gt3-r-rexy-skeleton-75bf8a8871c146048e5b42154e56cc8b', ...VTX },
  { id: 'bmw', kind: 'gt', front: [0.72, 0.58, 2.2], rear: [0.68, 0.73, -2.45], title: 'BMW M4 GT3 EVO', url: 'https://sketchfab.com/3d-models/bmw-m4-gt3-evo-7ac974f8fb804547b15e437dcfbf5a21', ...VTX },
  { id: 'mercedes', kind: 'gt', front: [0.74, 0.62, 2.1], rear: [0.68, 0.75, -2.3], title: 'Mercedes-AMG GT3 Red Bull Racing', url: 'https://sketchfab.com/3d-models/mercedes-amg-gt3-red-bull-racing-035f061cb6624effbc483d5f9b5ecaba', ...VTX },
  { id: 'mclaren', kind: 'gt', front: [0.77, 0.56, 2.08], rear: [0.62, 0.74, -2.15], title: '2020 McLaren 720S GT3', url: 'https://sketchfab.com/3d-models/2020-mclaren-720s-gt3-c368cc22dcb8480e9e942e57fb63c635', ...LOVE },
  { id: 'mustang', kind: 'gt', front: [0.68, 0.7, 2.25], rear: [0.6, 0.78, -2.5], title: 'Ford Mustang GT3', url: 'https://sketchfab.com/3d-models/ford-mustang-gt3-78c40bf430c94e588136b1412247bcbb', ...VTX },
  { id: 'ferrari499p', kind: 'hyper', front: [0.82, 0.62, 2.05], rear: [0.92, 1.05, -2.56], title: '2024 Ferrari 499P', url: 'https://sketchfab.com/3d-models/2024-ferrari-499p-bed18b70ae904a3792a316d9327d5942', ...LOVE },
  { id: 'porsche963', kind: 'hyper', front: [0.78, 0.55, 2.35], rear: [0.75, 0.62, -2.36], title: '2023 Porsche 963 LMDh Racecar No.5', url: 'https://sketchfab.com/3d-models/2023-porsche-963-lmdh-racecar-no5-0b46fea1c4484a0c887bd0b9aac86f5d', ...VTX, author: 'Ddiaz Design' },
  { id: 'cadillac', kind: 'hyper', front: [0.78, 0.45, 2.4], rear: [0.88, 0.92, -2.5], title: '2023 Cadillac V-Series.R', url: 'https://sketchfab.com/3d-models/2023-cadillac-v-seriesr-61280bb015234d46ae04e601de94ca0f', ...LOVE },
  { id: 'alpine', kind: 'hyper', front: [0.75, 0.52, 2.4], rear: [0.72, 0.75, -2.45], title: '2024 Alpine Racing A424', url: 'https://sketchfab.com/3d-models/2024-alpine-racing-a424-a9e29a73196244979cce065fe25f9589', ...LOVE },
  { id: 'bmwhybrid', kind: 'hyper', front: [0.76, 0.55, 2.3], rear: [0.88, 0.9, -2.5], title: '2023 bmw m hybrid v8', url: 'https://sketchfab.com/3d-models/2023-bmw-m-hybrid-v8-e60625e46ed5426f86085b998918ad8c', ...LOVE, author: 'amogusstrikesback2' },
]

export const CREDIT = {
  title: 'Ferrari 296 GT3 Verstappen.com Racing', author: 'VTX',
  url: 'https://sketchfab.com/3d-models/ferrari-296-gt3-verstappencom-racing-185d2643d08d4a49b07591febefc80fc',
  licence: 'CC BY-NC-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
}
