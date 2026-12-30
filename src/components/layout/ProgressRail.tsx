import { STORY } from '../../data/story'
import Glass from './Glass'

export default function ProgressRail({ active, goTo }: { active: number; goTo: (id: string) => void }) {
  return (
    <nav aria-label="Progress" className="fixed top-1/2 right-0.5 z-30 -translate-y-1/2 md:right-3">
      <Glass as="ol" className="glass-pill py-2">
        {STORY.map((s, i) => (
          <li key={s.id}>
            <button onClick={() => goTo(s.id)} aria-label={s.nav} aria-current={active === i ? 'step' : undefined} className="group relative flex h-7 w-5 cursor-pointer items-center justify-center md:w-7">
              <span aria-hidden className="glass-button pointer-events-none absolute right-full mr-2 hidden bg-night/80 px-3 py-1 text-xs whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block">{s.nav}</span>
              <span aria-hidden className={`w-1.5 rounded-full transition-colors duration-150 ${active === i ? 'h-5 bg-racing' : i < active ? 'h-1.5 bg-paper/80' : 'h-1.5 bg-paper/35 group-hover:bg-paper'}`} />
            </button>
          </li>
        ))}
      </Glass>
    </nav>
  )
}
