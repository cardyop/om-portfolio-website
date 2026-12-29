import { SECTIONS } from '../../data/sections'

export default function ProgressRail({ active, goTo }: { active: number; goTo: (id: string) => void }) {
  return (
    <nav aria-label="Progress" className="fixed top-1/2 right-0 z-30 -translate-y-1/2 md:right-4">
      <ol>
        {SECTIONS.map((s, i) => (
          <li key={s.id} className="flex justify-end">
            <button onClick={() => goTo(s.id)} aria-label={s.nav} aria-current={active === i ? 'step' : undefined} className="group flex h-8 w-8 cursor-pointer items-center justify-end pr-2 md:w-auto">
              <span aria-hidden className="mr-3 hidden translate-x-2 text-xs opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 md:block">{s.nav}</span>
              <span aria-hidden className={`h-0.5 transition-all duration-300 ${active === i ? 'w-6 bg-sun' : i < active ? 'w-3 bg-racing' : 'w-3 bg-paper/40 group-hover:bg-paper'}`} />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
