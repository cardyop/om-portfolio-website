/** Covers the page until the car can be drawn. The bar follows the real download. */
export default function Loader({ progress, done }: { progress: number; done: boolean }) {
  const percent = Math.round(progress * 100)
  return (
    <div aria-hidden={done} className={`fixed inset-0 z-50 flex flex-col justify-end bg-night p-6 transition-[opacity,visibility] duration-700 md:p-12 ${done ? 'invisible opacity-0' : ''}`}>
      <p className="figures headline-hero font-extrabold tracking-tight">{percent}</p>
      <div role="progressbar" aria-label="Loading the car" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-4 h-0.5 bg-paper/20">
        <div className="h-full origin-left bg-racing transition-transform duration-200" style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  )
}
