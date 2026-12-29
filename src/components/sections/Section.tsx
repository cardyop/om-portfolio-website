import type { ReactNode } from 'react'
import type { Story } from '../../data/story'

export interface SectionProps { story: Story; mobile: boolean; reduced: boolean; goTo: (id: string) => void }

const PLACE = {
  left: 'md:col-span-5 md:self-center short:col-span-6 short:self-center',
  right: 'md:col-span-5 md:col-start-8 md:self-center short:col-span-6 short:col-start-7 short:self-center',
  bottom: 'md:col-span-12 md:self-end short:col-span-12',
  full: 'self-start md:col-span-12 short:col-span-12',
}

/** The frame every section shares: a tall block whose content stays on screen while the story scrolls past. */
export default function Section({ story, mobile, reduced, children }: Omit<SectionProps, 'goTo'> & { children: ReactNode }) {
  const { side, length, id } = story, beside = side === 'left' || side === 'right'
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="relative outline-none" style={{ height: reduced ? undefined : `${length[mobile ? 1 : 0] * 100}vh` }}>
      <div className={`grid grid-cols-4 items-end gap-x-6 overflow-hidden px-6 pt-20 pb-8 small:pt-16 md:grid-cols-12 md:px-12 md:pr-20 md:pb-12 short:grid-cols-12 short:pt-14 short:pb-4 ${side === 'full' ? 'md:pt-28' : ''} ${reduced ? 'min-h-svh' : 'sticky top-0 h-svh'}`}>
        {beside && <div data-scrim aria-hidden className={`absolute inset-y-0 hidden w-3/5 from-night via-night/80 to-transparent md:block short:block ${side === 'left' ? 'left-0 bg-gradient-to-r' : 'right-0 bg-gradient-to-l'}`} />}
        {side === 'right' && <div data-scrim aria-hidden className="absolute inset-0 bg-gradient-to-t from-night from-50% via-night/75 via-65% to-transparent to-80% md:hidden short:hidden" />}
        {side === 'full' && <div data-scrim aria-hidden className="absolute inset-0 bg-gradient-to-b from-night from-60% via-night/70 via-75% to-transparent" />}
        <div data-content className={`relative col-span-4 min-w-0 pr-6 md:pr-0 ${PLACE[side]}`}>{children}</div>
      </div>
    </section>
  )
}

export const Label = ({ children }: { children: ReactNode }) => <p className="mb-3 text-sm font-semibold text-racing md:mb-4 short:mb-1">{children}</p>
export const Body = ({ children, className = '' }: { children: ReactNode; className?: string }) => <p className={`max-w-[46ch] text-base leading-6 text-paper/85 md:text-lg md:leading-7 short:text-sm short:leading-5 ${className}`}>{children}</p>

const BUTTON = 'inline-flex h-11 small:h-10 cursor-pointer items-center px-5 font-semibold transition-colors short:h-9 short:px-4 short:text-sm md:h-12 md:px-6'
export const PRIMARY = `${BUTTON} bg-racing-deep hover:bg-[#e01a0e] active:bg-[#a90f07]`
export const SECONDARY = `${BUTTON} border border-paper/40 hover:border-paper hover:bg-paper/10`
/** Opens in a new tab, and says so to screen readers. */
export const External = ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className={className}>{children}<span className="sr-only"> (opens in a new tab)</span></a>
