import { portfolio } from '../../data/portfolio'
import { MENU, STORY } from '../../data/story'
import Glass from './Glass'

export default function Navbar({ active, goTo }: { active: number; goTo: (id: string) => void }) {
  const kind = STORY[active].kind
  return (
    <header className="fixed inset-x-0 top-0 z-30 px-3 pt-3 md:px-12 md:pt-5 short:px-8 short:pt-2">
      <Glass as="nav" aria-label="Main" className="glass-pill flex h-13 items-center gap-2 pr-1.5 pl-5 md:h-14 md:pr-2 md:pl-7 short:h-11">
        <a href="#top" onClick={e => { e.preventDefault(); goTo('top') }} className="mr-auto truncate py-2 text-base font-extrabold tracking-tight [font-stretch:115%] md:text-lg">{portfolio.name}</a>
        <ul className="flex items-center gap-1">
          {MENU.map(m => (
            // Phones have room for the one that matters most. The rest are in the rail on the right.
            <li key={m.id} className={m.kind === 'project' ? '' : 'hidden md:block'}>
              <a href={`#${m.id}`} aria-current={kind === m.kind ? 'true' : undefined} onClick={e => { e.preventDefault(); goTo(m.id) }}
                className="flex h-10 items-center rounded-full px-4 text-sm font-medium text-paper/80 transition-colors hover:text-paper aria-[current]:bg-white/15 aria-[current]:text-paper aria-[current]:shadow-[inset_0_1px_0.5px_rgb(255_255_255/0.45),inset_0_-1px_0.5px_rgb(255_255_255/0.15)] short:h-8">{m.label}</a>
            </li>
          ))}
        </ul>
      </Glass>
    </header>
  )
}
