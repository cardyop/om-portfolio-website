// All text, specs and camera positions. Edit this file to change the story; the animation code reads it.
//
// The car is life size, in metres: x is its left side, y is up, z is forwards. The ground is y = 0,
// the front axle is at z = 1.5 and the rear axle at z = -1.6.

export type Vec3 = [number, number, number]

/** Everything on the stage that scrolling can change. 0 is off and 1 is fully on, unless noted. */
export interface Effects {
  /** How far the garage lights have come on */ lights: number
  /** Lines of air flowing over the body */ airflow: number
  /** Engine cover lifted away */ cover: number
  /** Engine raised out of the car */ engine: number
  /** Front left wheel pulled off */ wheel: number
  /** Heat in the brake disc */ glow: number
  /** Turns per second of the wheels */ spin: number
  /** How fast the track rushes past */ speed: number
  /** Steering wheel angle, in degrees */ steer: number
  /** Darkens the car behind text */ dim: number
}

/** `at` runs from 0 (section arrives) to 1 (section starts to leave). */
export interface Shot { at: number; position: Vec3; target: Vec3; fov: number }
/** Reaches these values at `at`, taking `over` screen heights of scrolling to get there. */
export interface Cue { at: number; over: number; set: Partial<Effects> }
export interface Spec { value: string; label: string }

export interface SectionData {
  id: string
  nav: string
  label: string
  headline: string
  body: string
  /** Small print under the specs, for anything illustrated rather than measured */
  note?: string
  specs: Spec[]
  /** Which part of the screen the text uses. The car is moved to the other part. */
  side: 'left' | 'right' | 'bottom'
  /** Length in screen heights, on desktop and on mobile */
  length: [number, number]
  shots: Shot[]
  /** Different camera positions for tall screens. Without them the camera just moves back. */
  mobileShots?: Shot[]
  cues?: Cue[]
  /** The moment shown when the visitor prefers reduced motion */
  still: number
}

export const SITE = {
  name: 'F2008',
  cta: { label: 'Watch it launch', to: 'speed' },
  modelUrl: 'https://sketchfab.com/3d-models/2008-ferrari-f2008-0476bd73b8d84e0e99d5197140bc22d6',
  modelAuthor: 'Dave Love SketchFab',
  disclaimer: 'Unofficial fan project, not affiliated with Ferrari or Formula 1.',
}

export const SECTIONS: SectionData[] = [
  {
    id: 'top', nav: 'Start', side: 'bottom', length: [2.4, 1.8], still: 1,
    label: 'Formula 1 season, 2008',
    headline: 'The last Ferrari to take the title',
    body: 'The F2008 won the Constructors’ Championship. No Ferrari has won it since.',
    specs: [],
    shots: [
      { at: 0, position: [5.6, 0.75, 5.4], target: [0, 0.45, 0], fov: 31 },
      { at: 1, position: [4.9, 1.0, 5.8], target: [0, 0.45, 0.1], fov: 31 },
    ],
    cues: [{ at: 0.75, over: 0.9, set: { lights: 1 } }],
  },
  {
    id: 'aerodynamics', nav: 'Aerodynamics', side: 'left', length: [2.6, 2], still: 0.5,
    label: 'Aerodynamics',
    headline: 'Pressed down by air',
    body: 'Its wings push the car into the track. From the Hungarian Grand Prix onwards, a fin on the engine cover joined them.',
    note: 'The airflow lines are an illustration, not a simulation.',
    specs: [
      { value: '605 kg', label: 'Weight with driver' },
      { value: 'Carbon fibre', label: 'And honeycomb, for the chassis' },
    ],
    shots: [
      { at: 0, position: [-1.7, 0.32, 5.0], target: [0, 0.36, 1.4], fov: 38 },
      { at: 1, position: [-3.4, 0.85, 4.6], target: [0, 0.45, 0.5], fov: 38 },
    ],
    cues: [{ at: 0.1, over: 0.5, set: { airflow: 1 } }, { at: 1.2, over: 0.4, set: { airflow: 0 } }],
  },
  {
    id: 'power-unit', nav: 'Engine', side: 'right', length: [3.4, 2.6], still: 0.75,
    label: 'Power unit',
    headline: 'Eight cylinders, no turbo',
    body: 'The Tipo 056 breathes on its own and makes its peak power at 19,000 rpm.',
    note: 'The 3D car came without an engine, so this one is an illustration.',
    specs: [
      { value: '2,398 cc', label: '90 degree V8' },
      { value: '785 hp', label: 'At 19,000 rpm' },
      { value: '7 gears', label: 'Plus reverse' },
    ],
    shots: [
      { at: 0, position: [3.3, 1.9, -2.6], target: [0, 0.65, -0.7], fov: 34 },
      { at: 0.35, position: [2.9, 1.8, -1.9], target: [0, 0.9, -0.72], fov: 34 },
      { at: 1, position: [2.4, 1.8, 1.5], target: [0, 0.9, -0.72], fov: 34 },
    ],
    cues: [
      { at: 0.25, over: 0.6, set: { cover: 1 } }, { at: 0.42, over: 0.5, set: { engine: 1 } },
      { at: 1.15, over: 0.4, set: { engine: 0 } }, { at: 1.3, over: 0.35, set: { cover: 0 } },
    ],
  },
  {
    id: 'cockpit', nav: 'Cockpit', side: 'left', length: [2.8, 2.2], still: 0.75,
    label: 'Cockpit',
    headline: 'No halo. No traction control.',
    body: 'Traction control was banned for 2008, and every team had to run the same electronic control unit. More was left to the driver.',
    specs: [
      { value: 'Räikkönen', label: 'Champion the year before' },
      { value: 'Massa', label: 'Second in 2008, by one point' },
    ],
    shots: [
      { at: 0, position: [0.5, 2.5, -1.7], target: [0, 0.6, 0.4], fov: 42 },
      { at: 0.5, position: [0, 1.0, -0.12], target: [0, 0.5, 0.75], fov: 56 },
      { at: 1, position: [0, 0.86, -0.02], target: [0, 0.53, 0.75], fov: 56 },
    ],
    cues: [{ at: 0.7, over: 0.3, set: { steer: -28 } }, { at: 0.95, over: 0.4, set: { steer: 22 } }, { at: 1.3, over: 0.3, set: { steer: 0 } }],
  },
  {
    id: 'tyres', nav: 'Tyres', side: 'right', length: [2.6, 2], still: 0.7,
    label: 'Tyres and brakes',
    headline: 'The last year of grooves',
    body: 'Formula 1 had raced on grooved tyres since 1998. After this season, slicks came back.',
    note: 'The groove detail is not modelled, and the disc glow is an illustration.',
    specs: [
      { value: 'Bridgestone', label: 'Tyres' },
      { value: '13 inch', label: 'BBS wheels, front and rear' },
    ],
    shots: [
      { at: 0, position: [3.4, 0.7, 3.5], target: [0.8, 0.36, 1.5], fov: 30 },
      { at: 1, position: [2.7, 0.75, 4.0], target: [0.95, 0.36, 1.5], fov: 30 },
    ],
    cues: [
      { at: 0.1, over: 0.4, set: { spin: 1.4 } }, { at: 0.55, over: 0.6, set: { wheel: 1, glow: 1 } },
      { at: 1.2, over: 0.4, set: { wheel: 0, glow: 0 } }, { at: 1.3, over: 0.2, set: { spin: 0 } },
    ],
  },
  {
    id: 'speed', nav: 'Speed', side: 'left', length: [3, 2.2], still: 0.8,
    label: 'Speed',
    headline: 'Lights out',
    body: 'It set the fastest lap in 13 of the season’s 18 races.',
    note: 'The counter follows your scrolling. It is not a measured top speed.',
    specs: [{ value: '18', label: 'Races entered' }, { value: '8', label: 'Pole positions' }, { value: '8', label: 'Wins' }],
    shots: [
      { at: 0, position: [-2.6, 0.7, -5.4], target: [0, 0.5, 0], fov: 36 },
      { at: 0.35, position: [-2.9, 0.5, -5.2], target: [0, 0.5, 0.1], fov: 40 },
      { at: 1, position: [-4.3, 0.45, -4.3], target: [0, 0.45, 0.3], fov: 44 },
    ],
    cues: [{ at: 0.95, over: 1.7, set: { speed: 1, spin: 9 } }, { at: 1.35, over: 0.4, set: { speed: 0, spin: 0 } }],
  },
  {
    id: 'heritage', nav: 'Heritage', side: 'bottom', length: [3.6, 3], still: 0.5,
    label: 'Heritage',
    headline: 'The road to 2008',
    body: 'Ferrari has raced in every World Championship season since the first, in 1950.',
    specs: [],
    shots: [
      { at: 0, position: [8.4, 0.9, 0.6], target: [0, 0.45, 0.1], fov: 28 },
      { at: 1, position: [8.4, 0.9, -0.6], target: [0, 0.45, 0.1], fov: 28 },
    ],
    cues: [{ at: 0, over: 0.5, set: { dim: 1 } }, { at: 1.35, over: 0.35, set: { dim: 0 } }],
  },
  {
    id: 'finale', nav: 'Finish', side: 'bottom', length: [1.5, 1.4], still: 1,
    label: 'São Paulo, 2 November 2008',
    headline: 'Lost by a point. Won as a team.',
    body: 'Massa won the final race and missed the drivers’ title by a single point. Ferrari left with the constructors’ trophy, its sixteenth.',
    specs: [],
    shots: [
      { at: 0, position: [-6.6, 1.5, 6.0], target: [0, 0.4, 0], fov: 30 },
      { at: 1, position: [-6.0, 1.3, 6.4], target: [0, 0.4, 0], fov: 30 },
    ],
  },
]

export const HERITAGE: { year: string; text: string }[] = [
  { year: '1950', text: 'Championship debut at the Monaco Grand Prix.' },
  { year: '1951', text: 'José Froilán González takes Ferrari’s first championship win, in Britain.' },
  { year: '1952', text: 'Alberto Ascari becomes Ferrari’s first World Champion.' },
  { year: '1961', text: 'The first Constructors’ Championship.' },
  { year: '1979', text: 'Jody Scheckter wins the drivers’ title. The next one is 21 years away.' },
  { year: '2000', text: 'Michael Schumacher ends the wait, then wins the next four too.' },
  { year: '2007', text: 'Kimi Räikkönen wins the drivers’ title in his first year with the team.' },
  { year: '2008', text: 'The F2008 delivers a sixteenth Constructors’ Championship.' },
]
