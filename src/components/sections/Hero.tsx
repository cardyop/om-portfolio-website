import { portfolio } from '../../data/portfolio'
import { FIRST_PROJECT } from '../../data/story'
import Glass from '../layout/Glass'
import Section, { Body, PANEL, PRIMARY, SECONDARY, type SectionProps } from './Section'

export default function Hero({ goTo, ...props }: SectionProps) {
  const { name, role, intro, location } = portfolio, work = FIRST_PROJECT
  return (
    <Section {...props}>
      <div className="md:grid md:grid-cols-12 md:items-end md:gap-6">
        <h1 data-fade id="top-title" className="px-2 md:px-0 headline-hero md:col-span-7">{name}</h1>
        <Glass data-fade className={`mt-4 md:col-span-5 md:mt-0 short:mt-2 ${PANEL}`}>
          {role && <p className="mb-2 text-xl font-medium md:text-2xl">{role}</p>}
          {intro && <Body>{intro}</Body>}
          {location && <p className="mt-2 text-sm text-paper/75">{location}</p>}
          <div className="mt-5 flex flex-wrap gap-3 short:mt-3">
            {work && <button onClick={() => goTo(work)} className={PRIMARY}>View my work</button>}
            <button onClick={() => goTo('contact')} className={SECONDARY}>Contact me</button>
          </div>
        </Glass>
      </div>
    </Section>
  )
}
