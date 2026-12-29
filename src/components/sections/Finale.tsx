import { SITE } from '../../data/sections'
import Footer from '../layout/Footer'
import type { SectionProps } from '.'
import Section from './Section'

export default function Finale(props: SectionProps & { goTo: (id: string) => void }) {
  return (
    <Section {...props}>
      <div className="mt-6 mb-8 flex flex-wrap gap-4 md:mt-8 md:mb-10 short:mt-3 short:mb-3">
        <button onClick={() => props.goTo('top')} className="h-12 cursor-pointer bg-racing-deep px-6 font-semibold transition-colors hover:bg-[#e01a0e] active:bg-[#a90f07]">Drive it again</button>
        <a href={SITE.modelUrl} target="_blank" rel="noreferrer" className="flex h-12 items-center border border-paper/40 px-6 font-semibold transition-colors hover:border-paper hover:bg-paper/10">See the 3D model</a>
      </div>
      <Footer />
    </Section>
  )
}
