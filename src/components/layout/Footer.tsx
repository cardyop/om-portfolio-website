import { CREDIT, RIVALS } from '../../data/story'
import { External } from '../sections/Section'

/** The models' licences require these credits, with their original titles. */
export default function Footer() {
  const link = 'underline underline-offset-2 hover:text-paper'
  return (
    <footer className="border-t border-paper/20 pt-4 text-xs leading-5 text-paper/70 short:pt-2 short:leading-4">
      <details>
        <summary className="cursor-pointer">Credits for the 3D cars</summary>
        <ul className="mt-2 max-h-32 overflow-y-auto md:columns-2" data-lenis-prevent>
          {[CREDIT, ...RIVALS].map(car => <li key={car.url}><External className={link} href={car.url}>{car.title}</External> by {car.author}, <External className={link} href={car.licenceUrl}>{car.licence}</External>, simplified</li>)}
        </ul>
      </details>
      <p>This site has no connection to the cars’ makers or any racing team.</p>
    </footer>
  )
}
