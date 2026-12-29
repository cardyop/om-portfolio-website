import type { SectionProps } from '.'
import Section from './Section'

export default function Speed(props: SectionProps) {
  return (
    <Section {...props}>
      <p className="mt-6 flex items-baseline gap-3 md:mt-8 short:mt-2" aria-hidden>
        <span data-counter className="figures min-w-[3ch] text-6xl leading-none font-extrabold tracking-tight md:text-8xl short:text-4xl">{props.reduced ? 300 : 0}</span>
        <span className="text-lg text-soft">km/h</span>
      </p>
    </Section>
  )
}
