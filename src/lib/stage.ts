import gsap from 'gsap'
import { SECTIONS, type Effects, type Shot } from '../data/sections'

/** The live state of the 3D stage. The scroll timeline writes it and the scene reads it on every frame. */
export const stage = {
  px: 0, py: 1, pz: 5, tx: 0, ty: 0, tz: 0, fov: 30,
  /** How far to move the car away from the text, as a share of the screen */ shiftX: 0, shiftY: 0,
  lights: 0, airflow: 0, cover: 0, engine: 0, wheel: 0, glow: 0, spin: 0, speed: 0, steer: 0, dim: 0,
}
type Stage = typeof stage

/** The scene draws only when something changes. It sets this so the timeline can ask for a new frame. */
export const scene = { redraw: () => {} }

const SHIFT = { left: [0.2, 0], right: [-0.2, 0], bottom: [0, 0.17] } as const

/** Where each section starts, in screen heights from the top of the page. */
export function layout(mobile: boolean) {
  let top = 0
  const list = SECTIONS.map(section => {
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

  const frames = list.flatMap(({ section, time }) => {
    const [x, y] = SHIFT[section.side]
    return ((mobile && section.mobileShots) || section.shots).map((shot: Shot) => ({
      time: time(shot.at), section: section.id,
      view: {
        px: shot.position[0], py: shot.position[1], pz: shot.position[2], tx: shot.target[0], ty: shot.target[1], tz: shot.target[2], fov: shot.fov,
        shiftX: stacked ? 0 : x, shiftY: stacked ? 0.2 : y,
      },
    }))
  })
  Object.assign(stage, frames[0].view)
  for (let i = 1; i < frames.length; i++) move(frames[i - 1].view, frames[i].view, frames[i - 1].time, frames[i].time, frames[i].section === frames[i - 1].section ? 'sine.inOut' : 'power2.inOut')

  const current: Effects = { lights: 0, airflow: 0, cover: 0, engine: 0, wheel: 0, glow: 0, spin: 0, speed: 0, steer: 0, dim: 0 }
  Object.assign(stage, current)
  for (const { section, time } of list) for (const cue of section.cues ?? []) {
    const from = Object.fromEntries(Object.keys(cue.set).map(k => [k, current[k as keyof Effects]]))
    const end = time(cue.at)
    move(from, cue.set, Math.max(0, end - cue.over), end, 'power1.inOut')
    Object.assign(current, cue.set)
  }
  scene.redraw()
  timeline.set({}, {}, total) // the same length as the page, even if nothing moves at the end
  return timeline
}
