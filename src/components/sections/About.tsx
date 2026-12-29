import { portfolio } from '../../data/portfolio'
import Glass from '../layout/Glass'
import Section, { Body, Label, PANEL, type SectionProps } from './Section'

export default function About({ goTo: _, ...props }: SectionProps) {
  return (
    <Section {...props}>
      <Glass data-fade className={PANEL}>
      <Label>About</Label>
      <h2 id="about-title" className="headline">Behind the wheel</h2>
      <Body className="mt-4 whitespace-pre-line md:mt-6 short:mt-2">{portfolio.bio}</Body>
      </Glass>
    </Section>
  )
}
