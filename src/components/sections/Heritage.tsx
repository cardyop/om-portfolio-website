import { HERITAGE } from '../../data/sections'
import type { SectionProps } from '.'
import Section from './Section'

export default function Heritage(props: SectionProps) {
  return (
    <Section {...props}>
      <div className="mt-8 md:mt-10 short:mt-4">
        <ol data-track className={props.reduced ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-4' : 'flex w-max'}>
          {HERITAGE.map(({ year, text }, i) => (
            <li key={year} className={`relative border-t border-paper/30 pt-5 short:pt-2 ${props.reduced ? '' : 'w-[62vw] pr-8 sm:w-72'}`}>
              <span aria-hidden className={`absolute -top-1 left-0 size-2 ${i === HERITAGE.length - 1 ? 'bg-sun' : 'bg-racing'}`} />
              <p className="figures text-3xl font-extrabold tracking-tight md:text-4xl short:text-xl">{year}</p>
              <p className="mt-2 text-sm leading-5 text-paper/85">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
