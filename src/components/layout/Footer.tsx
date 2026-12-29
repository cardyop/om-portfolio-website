import { CREDIT } from '../../data/story'
import { External } from '../sections/Section'

/** The model's licence requires this credit, its original title included. */
export default function Footer() {
  const link = 'underline underline-offset-2 hover:text-paper'
  return (
    <footer className="border-t border-paper/20 pt-4 text-xs leading-5 text-soft short:pt-2 short:leading-4">
      <p>3D car: <External className={link} href={CREDIT.url}>“{CREDIT.title}”</External> by {CREDIT.author}, <External className={link} href={CREDIT.licenceUrl}>{CREDIT.licence}</External>, repainted and simplified. This site has no connection to the car’s maker or any racing team.</p>
    </footer>
  )
}
