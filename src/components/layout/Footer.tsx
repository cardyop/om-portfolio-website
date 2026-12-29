import { SITE } from '../../data/sections'

export default function Footer() {
  return (
    <footer className="flex flex-wrap gap-x-8 gap-y-2 border-t border-paper/20 pt-4 text-xs leading-5 text-soft">
      <p className="mr-auto">{SITE.disclaimer}</p>
      <p>
        <a className="underline underline-offset-2 hover:text-paper" href={SITE.modelUrl} target="_blank" rel="noreferrer">“2008 Ferrari F2008”</a> by {SITE.modelAuthor}, <a className="underline underline-offset-2 hover:text-paper" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, split into moving parts and compressed.
      </p>
    </footer>
  )
}
