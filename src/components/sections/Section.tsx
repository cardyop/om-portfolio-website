import type { ReactNode } from 'react'
import type { SectionData } from '../../data/sections'

const PLACE = {
  left: 'md:col-span-5 md:self-center', right: 'md:col-span-5 md:col-start-8 md:self-center xl:col-span-4 xl:col-start-9', bottom: 'md:col-span-12 md:self-end',
}

/** Phones held sideways keep the text beside the car. */
const SHORT = { left: 'short:col-span-6 short:self-center', right: 'short:col-span-6 short:col-start-7 short:self-center', bottom: 'short:col-span-12' }

/** Every section has the same parts: a small label, a headline, a short paragraph and up to three specs. */
export default function Section({ data, mobile, reduced, hero, children }: { data: SectionData; mobile: boolean; reduced: boolean; hero?: boolean; children?: ReactNode }) {
  const Heading = hero ? 'h1' : 'h2', wide = data.side === 'bottom'
  return (
    <section id={data.id} tabIndex={-1} aria-labelledby={`${data.id}-title`} className="relative outline-none" style={{ height: reduced ? undefined : `${data.length[mobile ? 1 : 0] * 100}vh` }}>
      <div className={`grid grid-cols-4 items-end short:grid-cols-12 gap-x-6 overflow-hidden px-6 pt-20 pb-8 short:pt-14 short:pb-4 md:grid-cols-12 md:px-12 md:pr-20 md:pb-12 ${reduced ? 'min-h-svh' : 'sticky top-0 h-svh'}`}>
        {!wide && <div data-scrim aria-hidden className={`absolute inset-y-0 hidden w-3/5 short:block from-night via-night/75 to-transparent md:block ${data.side === 'left' ? 'left-0 bg-gradient-to-r' : 'right-0 bg-gradient-to-l'}`} />}
        <div data-content className={`relative col-span-4 min-w-0 ${SHORT[data.side]} pr-6 md:pr-0 ${PLACE[data.side]}`}>
          <div className={wide ? 'md:grid md:grid-cols-12 md:items-end md:gap-6' : ''}>
            <div className={hero ? 'md:col-span-8' : 'md:col-span-7'}>
              <p className="mb-3 text-sm font-semibold text-racing md:mb-4 short:mb-1">{data.label}</p>
              <Heading id={`${data.id}-title`} className={hero ? 'headline-hero max-w-[13ch]' : 'headline'}>{data.headline}</Heading>
            </div>
            <p className={`mt-4 max-w-[44ch] text-base leading-6 text-paper/85 md:mt-6 md:text-lg md:leading-7 short:mt-2 short:text-sm short:leading-5 ${hero ? 'md:col-span-4' : wide ? 'md:col-span-5' : ''}`}>{data.body}</p>
          </div>
          {data.specs.length > 0 && (
            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4 md:mt-8 short:mt-3 short:gap-x-5 short:gap-y-1">
              {data.specs.map(s => (
                <div key={s.label} data-spec className="flex flex-col-reverse">
                  <dt className="mt-1 text-sm text-soft short:mt-0 short:text-xs">{s.label}</dt>
                  <dd className="figures text-xl font-bold md:text-2xl short:text-base">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {children}
          {data.note && <p className="mt-4 max-w-[48ch] text-xs leading-5 text-soft md:mt-6 short:mt-2 short:leading-4">{data.note}</p>}
        </div>
      </div>
    </section>
  )
}
