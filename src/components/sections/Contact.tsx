import { portfolio } from '../../data/portfolio'
import Footer from '../layout/Footer'
import Glass from '../layout/Glass'
import Section, { External, Label, PANEL, PRIMARY, SECONDARY, type SectionProps } from './Section'

export default function Contact({ goTo, ...props }: SectionProps) {
  const { email, github, linkedin, cv } = portfolio
  const links = [email && ['Email me', `mailto:${email}`], github && ['GitHub', github], linkedin && ['LinkedIn', linkedin], cv && ['Download my CV', import.meta.env.BASE_URL + cv.slice(1)]].filter(l => !!l)
  return (
    <Section {...props}>
      <Glass data-fade className={PANEL}>
      <Label>Contact</Label>
      <h2 id="contact-title" className="headline">{portfolio.contactHeadline}</h2>
      <div className="mt-5 mb-5 flex flex-wrap gap-3 md:mt-7 md:mb-7 short:mt-3 short:mb-3">
        {links.map(([name, href], i) => href.startsWith('http')
          ? <External key={name} href={href} className={i ? SECONDARY : PRIMARY}>{name}</External>
          : <a key={name} href={href} download={name === 'Download my CV' || undefined} className={i ? SECONDARY : PRIMARY}>{name}</a>)}
        <button onClick={() => goTo('top')} className="h-11 cursor-pointer px-2 text-paper/75 underline-offset-4 transition-colors hover:text-paper hover:underline md:h-12 short:h-9 short:text-sm">Back to the start</button>
      </div>
      <Footer />
      </Glass>
    </Section>
  )
}
