import { SECTIONS, SITE } from '../../data/sections'

export default function Navbar({ active, goTo }: { active: number; goTo: (id: string) => void }) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 bg-gradient-to-b from-night/90 to-transparent">
      <nav aria-label="Main" className="flex h-16 items-center gap-8 px-6 md:h-20 md:px-12">
        <a href="#top" onClick={e => { e.preventDefault(); goTo('top') }} className="mr-auto text-lg font-extrabold tracking-tight [font-stretch:125%]">{SITE.name}</a>
        <ul className="hidden items-center gap-6 lg:flex">
          {SECTIONS.slice(1, -1).map((s, i) => (
            <li key={s.id}><a href={`#${s.id}`} aria-current={active === i + 1 ? 'true' : undefined} onClick={e => { e.preventDefault(); goTo(s.id) }}
              className="py-2 text-sm text-soft transition-colors hover:text-paper aria-[current]:text-paper">{s.nav}</a></li>
          ))}
        </ul>
        <button onClick={() => goTo(SITE.cta.to)} className="h-10 cursor-pointer bg-racing-deep px-4 text-sm font-semibold transition-colors hover:bg-[#e01a0e] active:bg-[#a90f07]">{SITE.cta.label}</button>
      </nav>
    </header>
  )
}
