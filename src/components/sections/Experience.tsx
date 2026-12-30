import { portfolio } from '../../data/portfolio'
import Glass from '../layout/Glass'
import Section, { Label, PANEL, type SectionProps } from './Section'

export default function Experience({ goTo: _, ...props }: SectionProps) {
  return (
    <Section {...props}>
      <div data-fade className="px-2 md:px-0">
      <Label>Experience</Label>
      <h2 id="experience-title" className="headline">{portfolio.experienceHeadline}</h2>
      </div>
      <div className="mt-5 md:mt-8 short:mt-3">
        <ol data-track className={props.reduced ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-4' : 'flex w-max gap-4 pr-4 md:gap-6'}>
          {portfolio.experience.map(({ role, organisation, dates, detail }) => (
            <Glass as="li" data-fade key={role + dates} className={`${PANEL} md:p-6 ${props.reduced ? '' : 'w-[74vw] sm:w-92'}`}>
              <p className="figures text-sm text-paper/70">{dates}</p>
              <h3 className="mt-1 text-xl font-medium md:text-2xl">{role}</h3>
              <p className="text-paper/85">{organisation}</p>
              {detail && <p className="mt-2 text-sm leading-5 text-paper/75">{detail}</p>}
            </Glass>
          ))}
        </ol>
      </div>
    </Section>
  )
}
