import { CREDIT, RIVALS } from '../../data/story'
import { External } from '../sections/Section'

/** The models' licences require these credits, with their original titles. */
export default function Footer() {
  const link = 'underline underline-offset-2 hover:text-paper'
  return (
    <footer className="border-t border-paper/20 pt-4 text-xs leading-5 text-paper/70 short:pt-2 short:leading-4">
      <p>3D cars: <External className={link} href={CREDIT.url}>“{CREDIT.title}”</External> by {CREDIT.author}, <External className={link} href={CREDIT.licenceUrl}>{CREDIT.licence}</External>;{' '}
        {RIVALS.map(car => <span key={car.id}><External className={link} href={car.url}>{car.title}</External> by {car.author}, <External className={link} href={car.licenceUrl}>{car.licence}</External>; </span>)}
        all simplified. This site has no connection to the cars’ makers or any racing team.</p>
    </footer>
  )
}
