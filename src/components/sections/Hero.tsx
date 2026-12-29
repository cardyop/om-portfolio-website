import type { SectionProps } from '.'
import Section from './Section'

export default function Hero(props: SectionProps) {
  return (
    <Section {...props} hero>
      <p className="mt-8 short:mt-3 flex items-center gap-4 text-sm text-soft">
        <span aria-hidden className="relative block h-10 w-px overflow-hidden bg-paper/20"><span className="cue absolute inset-0 bg-racing" /></span>
        Scroll to turn on the lights
      </p>
    </Section>
  )
}
