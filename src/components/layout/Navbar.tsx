import { portfolio } from '../../data/portfolio'
import { MENU, STORY } from '../../data/story'

export default function Navbar({ active, goTo }: { active: number; goTo: (id: string) => void }) {
  const kind = STORY[active].kind
  return (
    <header className="fixed inset-x-0 top-0 z-30 bg-gradient-to-b from-night via-night/80 to-transparent">
      <nav aria-label="Main" className="flex h-16 items-center gap-5 px-6 md:h-20 md:gap-8 md:px-12 short:h-12">
        <a href="#top" onClick={e => { e.preventDefault(); goTo('top') }} className="mr-auto truncate py-2 text-base font-extrabold tracking-tight [font-stretch:115%] md:text-lg">{portfolio.name}</a>
        <ul className="flex items-center gap-5 md:gap-8">
          {MENU.map(m => (
            // Phones have room for the one that matters most. The rest are in the rail on the right.
            <li key={m.id} className={m.kind === 'project' ? '' : 'hidden md:block'}>
              <a href={`#${m.id}`} aria-current={kind === m.kind ? 'true' : undefined} onClick={e => { e.preventDefault(); goTo(m.id) }}
                className="border-b-2 border-transparent py-2 text-sm font-medium text-soft transition-colors hover:text-paper aria-[current]:border-racing aria-[current]:text-paper">{m.label}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
