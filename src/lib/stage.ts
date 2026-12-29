import gsap from 'gsap'
import { STORY, type Effects } from '../data/story'

const OFF: Effects = { lights: 0, airflow: 0, cover: 0, engine: 0, spin: 0, speed: 0, dim: 0, finish: 0 }

/** The live state of the 3D stage. The scroll timeline writes it and the scene reads it on every frame. */
export const stage = {
  px: 0, py: 1, pz: 5, tx: 0, ty: 0, tz: 0, fov: 30,
  /** Where the car sits on screen, as a share of the screen away from the middle */ shiftX: 0, shiftY: 0,
  ...OFF,
}
type Stage = typeof stage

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

/** The whole story as one timeline, where one second is one screen height of scrolling. */
export function buildStageTimeline(mobile: boolean) {
  const { list, total } = layout(mobile), stacked = innerWidth < 768 && innerHeight > innerWidth // text below the car instead of beside it
  const timeline = gsap.timeline({ paused: true, onUpdate: () => scene.redraw() })
  const move = (from: Partial<Stage>, to: Partial<Stage>, start: number, end: number, ease: string) =>
    timeline.fromTo(stage, from, { ...to, duration: Math.max(end - start, 0.001), ease, immediateRender: false }, start)

  const frames = list.flatMap(({ section, time }) => section.shots.map(shot => {
    const [x, y] = shot.shift ? [shot.shift[0], stacked ? -0.4 : shot.shift[1]] : stacked ? [0, 0.2] : SHIFT[section.side]
    return {
      time: time(shot.at), section: section.id, kind: section.kind,
      view: { px: shot.position[0], py: shot.position[1], pz: shot.position[2], tx: shot.target[0], ty: shot.target[1], tz: shot.target[2], fov: shot.fov, shiftX: x, shiftY: y },
    }
  }))
  Object.assign(stage, frames[0].view)
  for (let i = 1; i < frames.length; i++) {
    const [a, b] = [frames[i - 1], frames[i]]
    if (a.kind === 'project' && b.kind === 'project' && a.section !== b.section) {
      // The next lap: while the words are away, the car comes up to the middle and the whole straight opens ahead of it.
      const middle = (a.time + b.time) / 2, open = { ...a.view, py: 1.75, shiftX: 0, shiftY: -0.12 }
      move(a.view, open, a.time, middle, 'sine.inOut')
      move(open, b.view, middle, b.time, 'sine.inOut')
    } else move(a.view, b.view, a.time, b.time, a.kind === 'project' && b.kind === 'project' ? 'none' : a.section === b.section ? 'sine.inOut' : 'power2.inOut')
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
