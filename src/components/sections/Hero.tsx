import { portfolio } from '../../data/portfolio'
import { FIRST_PROJECT } from '../../data/story'
import Section, { Body, PRIMARY, SECONDARY, type SectionProps } from './Section'

export default function Hero({ goTo, ...props }: SectionProps) {
  const { name, role, intro, location } = portfolio, work = FIRST_PROJECT
  return (
    <Section {...props}>
      <div className="md:grid md:grid-cols-12 md:items-end md:gap-6">
        <h1 id="top-title" className="headline-hero md:col-span-7">{name}</h1>
        <div className="mt-4 md:col-span-5 md:mt-0">
          {role && <p className="mb-2 text-xl font-bold md:text-2xl">{role}</p>}
          {intro && <Body>{intro}</Body>}
          {location && <p className="mt-2 text-sm text-soft">{location}</p>}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3 md:mt-8 short:mt-3">
        {work && <button onClick={() => goTo(work)} className={PRIMARY}>View my work</button>}
        <button onClick={() => goTo('contact')} className={SECONDARY}>Contact me</button>
      </div>
    </Section>
  )
}
