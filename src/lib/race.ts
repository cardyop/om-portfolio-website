import { stage } from './stage'

// The race. The main car hunts down one rival after another: it tucks in behind, pulls out at the last moment,
// goes past door to door and dives in front. Sometimes two rivals run side by side and it goes between them.
// All positions are in metres; x is measured from the middle of the driving line.

/** The queue: how far along each fight takes place, and the lane of the rival. 1 is left, -1 is right, 0 is two cars with a gap in between. */
const FIGHTS = { big: { length: 216, list: [[0, -1], [26, 1], [50, -1], [80, 0], [110, 1], [134, -1], [158, 1], [188, 0]] }, small: { length: 136, list: [[0, -1], [26, 1], [50, -1], [80, 0], [110, 1]] } }
const LANE = 1.8, OURS = 1.75, WIDE = 3.25
/** Metres a second at full speed. The track itself uses this too. */ export const PACE = 84

let queue = FIGHTS.big, cars = place()
function place() { return queue.list.flatMap(([at, lane]) => (lane ? [{ at, lane, x: lane * LANE }] : [{ at, lane: 1, x: WIDE }, { at: at + 1.6, lane: -1, x: -WIDE }])) }
/** Phones have fewer cars. Gives the number of cars. */
export function setQueue(small: boolean) { queue = small ? FIGHTS.small : FIGHTS.big; cars = place(); return cars.length }

export const race = {
  /** How far we have come through the queue */ progress: -17,
  /** Our place across the road */ x: 0, /** Nose turned left or right, in radians */ yaw: 0, /** Leaning in a lane change */ roll: 0,
  /** The camera follows a moment later, which is what makes a lane change visible */ cameraX: 0,
  /** 1 at the moment we pull out of the slipstream */ attack: 0,
}
const clamp = (v: number) => Math.min(1, Math.max(0, v)), smooth = (t: number) => { const s = clamp(t); return s * s * (3 - 2 * s) }

/** Our line: behind the rival, out beside it, past it, and over to the next one. */
function line(progress: number) {
  const { list, length } = queue, p = ((progress % length) + length) % length
  let i = list.findIndex(([at]) => p < at + 5.8)
  const wrap = i < 0
  if (wrap) i = 0
  const [at, lane] = list[i], [before, last] = list[(i + list.length - 1) % list.length], start = wrap ? at + length : at, end = before + (i === 0 && !wrap ? -length : 0) + 5.8
  const behind = lane * OURS, beside = -lane * OURS, from = -last * OURS, settled = Math.max(end + 6, start - 15)
  return { x: from + (behind - from) * smooth((p - end) / (settled - end)) + (beside - behind) * smooth((p - (start - 9.4)) / 4.4), gap: start - p }
}

export function drive(delta: number) {
  const step = Math.min(delta, 0.05), on = Math.min(1, stage.speed * 1.1), now = line(race.progress)
  // Closing in fast, hanging in the slipstream for a moment, then flat out past.
  const rate = on * (9.5 - 5.2 * Math.exp(-(((now.gap - 8.6) / 2.6) ** 2)) + 2.5 * Math.exp(-((now.gap / 4) ** 2)))
  race.progress = (race.progress + step * rate) % queue.length
  const next = line(race.progress), x = next.x * smooth(stage.pack * 1.4), sideways = step > 0 ? (x - race.x) / step : 0, ease = Math.min(1, step * 9)
  race.x = x
  race.yaw += (Math.max(-0.12, Math.min(0.12, sideways * 0.021)) - race.yaw) * ease
  race.roll += (Math.max(-0.03, Math.min(0.03, sideways * 0.006)) - race.roll) * ease * 0.6
  race.attack = on * stage.pack * Math.exp(-(((next.gap - 7.4) / 1.5) ** 2))
  race.cameraX += (race.x - race.cameraX) * (1 - Math.exp(-step * 3.2))
}

/** Place of rival `i`: how far ahead of us, and across the road. Before the pack has gathered they are far away. */
export function rival(i: number) {
  const { at, lane, x } = cars[i], { length } = queue
  let ahead = (((at - race.progress + length / 2) % length) + length) % length - length / 2
  ahead += (ahead >= 0 ? 1 : -1) * (1 - stage.pack) * 130
  return { ahead: ahead + Math.sin(race.progress * 0.11 + i * 1.7) * 0.3, side: lane, x: x + Math.sin(race.progress * 0.13 + i * 2.3) * 0.16 }
}
