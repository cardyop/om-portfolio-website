import { portfolio } from '../../data/portfolio'
import Glass from '../layout/Glass'
import Section, { Label, PANEL, type SectionProps } from './Section'

export default function Skills({ goTo: _, ...props }: SectionProps) {
  return (
    <Section {...props}>
      <Glass data-fade className={PANEL}>
      <Label>Skills</Label>
      <h2 id="skills-title" className="headline">{portfolio.skillsHeadline}</h2>
      <dl className="mt-6 grid gap-x-6 gap-y-3 small:mt-3 small:gap-y-1.5 md:mt-8 md:gap-y-4 low:mt-4 low:gap-y-2.5 short:mt-3 short:grid-cols-2 short:gap-y-2">
        {portfolio.skills.map(({ group, items }) => (
          <div key={group} data-spec className="border-t border-paper/10 pt-2 small:pt-1 low:pt-2 md:pt-3 short:pt-1">
            <dt className="text-sm text-paper/70 short:text-xs">{group}</dt>
            <dd className="mt-0.5 text-lg leading-6 small:text-sm small:leading-5 font-medium md:text-xl md:leading-7 low:text-base low:leading-6 short:text-sm short:leading-5">{items.join(', ')}</dd>
          </div>
        ))}
      </dl>
      </Glass>
    </Section>
  )
}
