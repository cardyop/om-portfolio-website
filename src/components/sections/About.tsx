import { portfolio } from '../../data/portfolio'
import Glass from '../layout/Glass'
import Section, { Body, Label, PANEL, type SectionProps } from './Section'

export default function About({ goTo: _, ...props }: SectionProps) {
  return (
    <Section {...props}>
      <Glass data-fade className={PANEL}>
      <Label>About</Label>
      <h2 id="about-title" className="headline">{portfolio.aboutHeadline}</h2>
      <Body className="mt-4 whitespace-pre-line md:mt-6 short:mt-2">{portfolio.bio}</Body>
      {portfolio.highlights.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 md:gap-x-4 lg:gap-x-6 border-t border-paper/10 pt-4 md:mt-6 md:pt-6 short:mt-2 short:pt-2">
          {portfolio.highlights.map(({ figure, text }) => (
            <div key={figure} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-sm leading-5 text-paper/75 short:text-xs short:leading-4">{text}</dt>
              <dd className="figures text-2xl font-medium md:text-xl lg:text-3xl short:text-lg">{figure}</dd>
            </div>
          ))}
        </dl>
      )}
      </Glass>
    </Section>
  )
}
