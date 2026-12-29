import { portfolio } from '../../data/portfolio'
import Section, { Label, type SectionProps } from './Section'

export default function Skills({ goTo: _, ...props }: SectionProps) {
  return (
    <Section {...props}>
      <Label>Skills</Label>
      <h2 id="skills-title" className="headline">{portfolio.skillsHeadline}</h2>
      <dl className="mt-6 grid gap-x-6 gap-y-3 small:mt-3 small:gap-y-1.5 md:mt-8 md:gap-y-4 short:mt-3 short:grid-cols-2 short:gap-y-2">
        {portfolio.skills.map(({ group, items }) => (
          <div key={group} data-spec className="border-t border-paper/25 pt-2 small:pt-1 md:pt-3 short:pt-1">
            <dt className="text-sm text-soft short:text-xs">{group}</dt>
            <dd className="mt-0.5 text-lg leading-6 small:text-sm small:leading-5 font-bold md:text-xl md:leading-7 short:text-sm short:leading-5">{items.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}
