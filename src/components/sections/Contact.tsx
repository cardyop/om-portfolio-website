import { portfolio } from '../../data/portfolio'
import Footer from '../layout/Footer'
import Section, { External, Label, PRIMARY, SECONDARY, type SectionProps } from './Section'

export default function Contact({ goTo, ...props }: SectionProps) {
  const { email, github, linkedin, cv } = portfolio
  const links = [email && ['Email me', `mailto:${email}`], github && ['GitHub', github], linkedin && ['LinkedIn', linkedin], cv && ['Download my CV', import.meta.env.BASE_URL + cv.slice(1)]].filter(l => !!l)
  return (
    <Section {...props}>
      <Label>Contact</Label>
      <h2 id="contact-title" className="headline">Let’s build something</h2>
      <div className="mt-6 mb-8 flex flex-wrap gap-3 md:mt-8 md:mb-10 short:mt-3 short:mb-3">
        {links.map(([name, href], i) => href.startsWith('http')
          ? <External key={name} href={href} className={i ? SECONDARY : PRIMARY}>{name}</External>
          : <a key={name} href={href} download={name === 'Download my CV' || undefined} className={i ? SECONDARY : PRIMARY}>{name}</a>)}
        <button onClick={() => goTo('top')} className={SECONDARY}>Back to the start</button>
      </div>
      <Footer />
    </Section>
  )
}
