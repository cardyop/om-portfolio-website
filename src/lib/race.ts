import { stage } from './stage'

// The race, as in endurance racing: two classes on one track. The main car hunts down one GT3 after another. It
// tucks in behind, pulls out at the last moment and goes past door to door, sometimes between two at once. Every
// now and then a hypercar comes from behind, much faster, and threads through everybody.
// All positions are in metres; x is measured from the middle of the driving line. Only a few cars are on the
// road at any time, however many there are in total.

interface Plan {
  length: number
  /** GT3: where we pass them, and their lane. 1 is left, -1 is right, 0 is two cars with a gap in between. */ gts: [number, number][]
  /** Hypercars: where they pass us, and on which side */ hypers: [number, number][]
  /** Cars further away than this are not on the road */ reach: number
}
const FULL: Plan = { length: 184, gts: [[0, -1], [46, 1], [92, 0], [138, -1]], hypers: [[23, -1], [115, 1]], reach: 52 }
const LITE: Plan = { length: 138, gts: [[0, -1], [46, 1], [92, -1]], hypers: [[23, -1]], reach: 46 }
const LANE = 1.8, OURS = 1.75, WIDE = 3.25, /** How much faster a hypercar passes than we do */ HYPER = 1.6
/** Metres a second at full speed. The track itself uses this too. */ export const PACE = 84

let plan = FULL, cars = place()
function place() { return plan.gts.flatMap(([at, lane]) => (lane ? [{ at, lane, x: lane * LANE }] : [{ at, lane: 1, x: WIDE }, { at: at + 1.6, lane: -1, x: -WIDE }])) }
/** Says how many GT3 cars the plan has room for. */
export function setPlan(lite: boolean) { plan = lite ? LITE : FULL; cars = place(); return cars.length }

export const race = {
  /** How far we have come */ progress: -17,
  /** Our place across the road */ x: 0, /** Nose turned left or right, in radians */ yaw: 0, /** Leaning in a lane change */ roll: 0,
  /** The camera follows a moment later, which is what makes a lane change visible */ cameraX: 0,
  /** 1 at the moment we pull out of the slipstream */ attack: 0,
}
const clamp = (v: number) => Math.min(1, Math.max(0, v)), smooth = (t: number) => { const s = clamp(t); return s * s * (3 - 2 * s) }
/** Brings a place on an endless loop to between minus half a loop and half a loop. */
const wrap = (v: number, loop: number) => ((((v + loop / 2) % loop) + loop) % loop) - loop / 2

/** Our line: behind the rival, out beside it, past it, and over to the next one. */
function line(progress: number) {
  const { gts, length } = plan, p = ((progress % length) + length) % length
  let i = gts.findIndex(([at]) => p < at + 5.8)
  const last = i < 0
  if (last) i = 0
  const [at, lane] = gts[i], [before, old] = gts[(i + gts.length - 1) % gts.length], start = last ? at + length : at, end = before + (i === 0 && !last ? -length : 0) + 5.8
  const behind = lane * OURS, beside = -lane * OURS, from = -old * OURS
  return { x: from + (behind - from) * smooth((p - end) / 9) + (beside - behind) * smooth((p - (start - 9.4)) / 4.4), gap: start - p }
}

export function drive(delta: number) {
  const step = Math.min(delta, 0.05), on = Math.min(1, stage.speed * 1.1), now = line(race.progress)
  // Closing in fast, hanging in the slipstream for a moment, then flat out past.
  const rate = on * (10.5 - 5.8 * Math.exp(-(((now.gap - 8.6) / 2.6) ** 2)) + 2 * Math.exp(-((now.gap / 4) ** 2)))
  race.progress = (race.progress + step * rate) % (plan.length * 60) // 60 fits any number of hypercars up to 5
  const next = line(race.progress), x = next.x * smooth(stage.pack * 1.4), sideways = step > 0 ? (x - race.x) / step : 0, ease = Math.min(1, step * 9)
  race.x = x
  race.yaw += (Math.max(-0.12, Math.min(0.12, sideways * 0.021)) - race.yaw) * ease
  race.roll += (Math.max(-0.03, Math.min(0.03, sideways * 0.006)) - race.roll) * ease * 0.6
  race.attack = on * stage.pack * Math.exp(-(((next.gap - 7.4) / 1.5) ** 2))
  race.cameraX += (race.x - race.cameraX) * (1 - Math.exp(-step * 3.2))
}

export interface Place { /** Metres in front of us */ ahead: number; side: number; x: number; yaw: number; shown: boolean }
/** Before the pack has gathered the others are far away. */
const gather = (ahead: number) => ahead + (ahead >= 0 ? 1 : -1) * (1 - stage.pack) * 130

export function gtPlace(i: number, reach = plan.reach): Place {
  const { at, lane, x } = cars[i], ahead = gather(wrap(at - race.progress, plan.length)) + Math.sin(race.progress * 0.11 + i * 1.7) * 0.3
  return { ahead, side: lane, x: x + Math.sin(race.progress * 0.13 + i * 2.3) * 0.16, yaw: Math.cos(race.progress * 0.13 + i * 2.3) * 0.006, shown: Math.abs(ahead) < reach }
}

/** A hypercar's way through the traffic: past every GT3 on the free side, and past us beside our lane. */
function thread(p: number, at: number, lane: number) {
  let from = { p: -Infinity, x: lane * LANE }, to = { p: Infinity, x: lane * LANE }
  const meet = (where: number, x: number) => { if (where <= p && where > from.p) from = { p: where, x }; if (where > p && where < to.p) to = { p: where, x } }
  meet(0, lane * LANE)
  for (const [gt, side] of plan.gts) for (const lap of [-1, 0, 1]) meet((gt + lap * plan.length - at) / (1 + HYPER), -side * LANE)
  return from.p === -Infinity ? to.x : to.p === Infinity ? from.x : from.x + (to.x - from.x) * smooth(((p - from.p) / (to.p - from.p) - 0.2) / 0.6)
}

export function hyperPlace(i: number, total: number, reach = plan.reach): Place {
  // They take turns: every meeting is with the next one.
  const { hypers, length } = plan, loop = length * total
  let best = Infinity, at = 0, lane = 1
  for (let n = i; n < hypers.length * total; n += total) {
    const [where, side] = hypers[n % hypers.length], p = wrap(race.progress - where - Math.floor(n / hypers.length) * length, loop)
    if (Math.abs(p) < Math.abs(best)) { best = p; at = where; lane = side }
  }
  const ahead = gather(best * HYPER), x = thread(best, at, lane), sideways = thread(best + 0.2, at, lane) - thread(best - 0.2, at, lane)
  return { ahead, side: Math.sign(x - race.x) || lane, x, yaw: sideways * 0.16, shown: Math.abs(ahead) < reach }
}
