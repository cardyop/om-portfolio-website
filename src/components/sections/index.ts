import type { SectionData } from '../../data/sections'

export interface SectionProps { data: SectionData; mobile: boolean; reduced: boolean }
export { default as Aerodynamics } from './Aerodynamics'
export { default as Cockpit } from './Cockpit'
export { default as Finale } from './Finale'
export { default as Heritage } from './Heritage'
export { default as Hero } from './Hero'
export { default as PowerUnit } from './PowerUnit'
export { default as Speed } from './Speed'
export { default as Tyres } from './Tyres'
