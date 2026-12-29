import type { ComponentType } from 'react'
import type { Kind } from '../../data/story'
import About from './About'
import Contact from './Contact'
import Experience from './Experience'
import Hero from './Hero'
import ProjectLap from './ProjectLap'
import type { SectionProps } from './Section'
import Skills from './Skills'

export const SECTION: Record<Kind, ComponentType<SectionProps>> = { hero: Hero, about: About, skills: Skills, project: ProjectLap, experience: Experience, contact: Contact }
