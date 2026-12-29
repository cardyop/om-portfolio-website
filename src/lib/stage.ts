import gsap from 'gsap'
import { STORY, type Effects } from '../data/story'

const OFF: Effects = { lights: 0, airflow: 0, cover: 0, engine: 0, spin: 0, speed: 0, dim: 0, pack: 0, start: 0, smoke: 0 }

/** The live state of the 3D stage. The scroll timeline writes it and the scene reads it on every frame. */
export const stage = {
  px: 0, py: 1, pz: 5, tx: 0, ty: 0, tz: 0, fov: 30, roll: 0,
  /** Where the car sits on screen, as a share of the screen away from the middle */ shiftX: 0, shiftY: 0,
  ...OFF,
}
type Stage = typeof stage

/** Looking straight into the headlights, their light on the road is turned down so the words on top stay readable. */
export const glare = () => 1 - 0.78 * Math.min(1, Math.max(0, (stage.pz - 5.5) / 2.5)) * Math.min(1, Math.max(0, (4.5 - Math.abs(stage.px)) / 2))

/** The scene draws only when something changes. It sets this so the timeline can ask for a new frame. */
export const scene = { redraw: () => {} }

const SHIFT = { left: [0.13, 0], right: [-0.13, 0], bottom: [0, 0.15], full: [0, 0] } as const

/** Where each section starts, in screen heights from the top of the page. */
export function layout(mobile: boolean) {
  let top = 0
  const list = STORY.map(section => {
    const length = section.length[mobile ? 1 : 0], start = top
    top += length
    return { section, start, length, /** Turns 0 to 1 within the section into a point on the page */ time: (at: number) => start + at * (length - 1) }
  })
  return { list, total: top - 1 }
}

/** A smooth curve through a row of values, from point `i` to the next. It never swings past them, so the camera cannot dip into the road. */
function blend<T extends Record<string, number>>(points: { time: number; view: T }[], i: number, share: number): T {
  const slope = (k: number, key: string) => (points[k + 1].view[key] - points[k].view[key]) / (points[k + 1].time - points[k].time)
  const tangent = (k: number, key: string) => {
    if (k === 0 || k === points.length - 1) return 0
    const before = slope(k - 1, key), after = slope(k, key)
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  }
  const { view: a, time } = points[i], { view: b, time: end } = points[i + 1], t = share, gap = end - time
  return Object.fromEntries(Object.keys(a).map(key => [key,
    (2 * t ** 3 - 3 * t ** 2 + 1) * a[key] + (t ** 3 - 2 * t ** 2 + t) * gap * tangent(i, key) + (3 * t ** 2 - 2 * t ** 3) * b[key] + (t ** 3 - t ** 2) * gap * tangent(i + 1, key),
  ])) as T
}

/** The whole story as one timeline, where one second is one screen height of scrolling. */
export function buildStageTimeline(mobile: boolean) {
  const { list, total } = layout(mobile), stacked = innerWidth < 768 && innerHeight > innerWidth // text below the car instead of beside it
  const timeline = gsap.timeline({ paused: true, onUpdate: () => scene.redraw() })
  const move = (from: Partial<Stage>, to: Partial<Stage>, start: number, end: number, ease: string) =>
    timeline.fromTo(stage, from, { ...to, duration: Math.max(end - start, 0.001), ease, immediateRender: false }, start)

  const frames = list.flatMap(({ section, time }) => section.shots.map(shot => {
    const [x, y] = shot.shift && shot.open ? shot.shift : shot.shift ? stacked ? [0, -0.4] : shot.shift : stacked ? [0, 0.2] : SHIFT[section.side]
    return {
      time: time(shot.at), angle: shot.angle, section: section.id, kind: section.kind,
      view: { px: shot.position[0], py: shot.position[1], pz: shot.position[2], tx: shot.target[0], ty: shot.target[1], tz: shot.target[2], fov: shot.fov, roll: shot.roll ?? 0, shiftX: x, shiftY: y },
    }
  }))
  Object.assign(stage, frames[0].view)
  for (let i = 1; i < frames.length; i++) {
    const [a, b] = [frames[i - 1], frames[i]]
    if (a.angle !== undefined && b.angle !== undefined) continue // see below
    move(a.view, b.view, a.time, b.time, a.section === b.section ? 'sine.inOut' : 'power2.inOut')
  }

  // Between the project shots the camera swings around the car in one flowing curve, cut into short straight steps.
  const laps = frames.flatMap(f => f.angle === undefined ? [] : [{ time: f.time, view: { ...f.view, angle: f.angle, reach: Math.hypot(f.view.px - f.view.tx, f.view.pz - f.view.tz) } }])
  const at = (i: number, share: number) => {
    const { angle, reach, ...view } = blend(laps, i, share), a = (angle * Math.PI) / 180
    return { ...view, px: view.tx + Math.sin(a) * reach, pz: view.tz + Math.cos(a) * reach }
  }
  const STEPS = 28
  for (let i = 0; i < laps.length - 1; i++) for (let n = 0; n < STEPS; n++) {
    const time = (k: number) => laps[i].time + ((laps[i + 1].time - laps[i].time) * k) / STEPS
    move(at(i, n / STEPS), at(i, (n + 1) / STEPS), time(n), time(n + 1), 'none')
  }

  const current = { ...OFF }
  Object.assign(stage, OFF)
  for (const { section, time } of list) for (const cue of section.cues ?? []) {
    const from = Object.fromEntries(Object.keys(cue.set).map(k => [k, current[k as keyof Effects]])), end = time(cue.at)
    move(from, cue.set, Math.max(0, end - cue.over), end, 'power1.inOut')
    Object.assign(current, cue.set)
  }
  scene.redraw()
  timeline.set({}, {}, total) // the same length as the page, even if nothing moves at the end
  return timeline
}
