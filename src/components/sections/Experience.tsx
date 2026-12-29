import { portfolio } from '../../data/portfolio'
import Section, { Label, type SectionProps } from './Section'

export default function Experience({ goTo: _, ...props }: SectionProps) {
  return (
    <Section {...props}>
      <Label>Experience</Label>
      <h2 id="experience-title" className="headline">The road so far</h2>
      <div className="mt-8 md:mt-10 short:mt-4">
        <ol data-track className={props.reduced ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-4' : 'flex w-max'}>
          {portfolio.experience.map(({ role, organisation, dates, detail }) => (
            <li key={role + dates} className={`relative border-t border-paper/30 pt-5 short:pt-2 ${props.reduced ? '' : 'w-[72vw] pr-8 sm:w-88'}`}>
              <span aria-hidden className="absolute -top-1 left-0 size-2 bg-racing" />
              <p className="figures text-sm text-soft">{dates}</p>
              <h3 className="mt-1 text-xl font-bold md:text-2xl">{role}</h3>
              <p className="text-paper/85">{organisation}</p>
              {detail && <p className="mt-2 text-sm leading-5 text-soft">{detail}</p>}
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
