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
  const { side, length, id } = story
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className="relative outline-none" style={{ height: reduced ? undefined : `${length[mobile ? 1 : 0] * 100}vh` }}>
      <div className={`grid grid-cols-4 items-end gap-x-6 overflow-hidden md:gap-x-8 px-4 pt-22 pb-6 small:pt-19 md:grid-cols-12 md:px-12 md:pr-20 md:pb-12 short:grid-cols-12 short:pr-14 short:pl-8 short:pt-15 short:pb-3 ${side === 'full' ? 'md:pt-26' : ''} ${reduced ? 'min-h-svh' : 'sticky top-0 h-svh'}`}>
        <div data-content className={`relative col-span-4 min-w-0 pr-3 md:pr-0 ${PLACE[side]}`}>{children}</div>
      </div>
    </section>
  )
}

export const Label = ({ children, lap }: { children: ReactNode; /** Red is kept for the lap counter and the main button */ lap?: boolean }) => <p className={`mb-3 text-sm font-medium md:mb-4 short:mb-1 ${lap ? 'text-racing' : 'text-paper/70'}`}>{children}</p>
export const Body = ({ children, className = '' }: { children: ReactNode; className?: string }) => <p className={`max-w-[46ch] text-base leading-6 text-paper/85 md:text-lg md:leading-7 short:text-sm short:leading-5 ${className}`}>{children}</p>

const BUTTON = 'glass-button inline-flex h-11 small:h-10 cursor-pointer items-center px-5 font-medium short:h-9 short:px-4 short:text-sm md:h-12 md:px-6'
export const PRIMARY = `${BUTTON} glass-red`
export const SECONDARY = BUTTON
/** Room inside a glass panel */
export const PANEL = 'p-5 small:p-4 md:p-8 low:p-6 short:p-4'
/** Opens in a new tab, and says so to screen readers. */
export const External = ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className={className}>{children}<span className="sr-only"> (opens in a new tab)</span></a>
