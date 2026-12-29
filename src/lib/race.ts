import { stage } from './stage'

// The race. The main car is a little faster than everyone else, so the others drift back past it one by one,
// and it swaps lanes to get by. All positions are in metres; x is measured from the middle of the driving line.
/** Room between two cars in the queue */ export const GAP = 26
/** Which lane each car keeps to: 1 is left, -1 is right */ const LANES = [-1, 1, 1, -1, 1, -1, -1, 1, -1, 1]
const LANE = 1.8, OURS = 1.65, FASTER = 6.5

export const race = {
  /** How many cars are in the queue. It repeats after the last. */ count: 10,
  /** How far we have come through the queue. It starts with the first car right beside us. */ progress: -1,
  /** Our place across the road */ x: 0, /** Nose turned left or right, in radians */ yaw: 0,
  /** The camera follows a moment later, which is what makes a lane change visible */ cameraX: 0,
}
const smooth = (t: number) => { const s = Math.min(1, Math.max(0, t)); return s * s * (3 - 2 * s) }
const lane = (i: number) => LANES[((i % race.count) + race.count) % race.count]

/** Where we have to be: beside a car we stay in the other lane, and between two cars we cross over if the next one is in our way. */
const line = (progress: number) => {
  const at = progress / GAP, i = Math.floor(at)
  return OURS * (-lane(i) + (lane(i) - lane(i + 1)) * smooth((at - i - 0.27) / 0.46))
}
race.x = race.cameraX = line(race.progress)

export function drive(delta: number) {
  const step = Math.min(delta, 0.05), rate = FASTER * Math.min(1, stage.speed * 1.25)
  race.progress = (race.progress + step * rate) % (GAP * race.count)
  race.x = line(race.progress)
  const sideways = ((line(race.progress + 0.1) - line(race.progress - 0.1)) / 0.2) * rate
  race.yaw += (sideways * 0.024 - race.yaw) * Math.min(1, step * 8)
  race.cameraX += (race.x - race.cameraX) * (1 - Math.exp(-step * 2.6))
}

/** Place of car `i`: how far ahead of us, and across the road. */
export function rival(i: number) {
  const span = GAP * race.count
  let ahead = (((i * GAP - race.progress + span / 2) % span) + span) % span - span / 2
  ahead += Math.sin(i * 4.1) * 1.6
  return { ahead, side: lane(i), x: lane(i) * LANE + Math.sin(race.progress * 0.09 + i * 2.3) * 0.22 }
}
