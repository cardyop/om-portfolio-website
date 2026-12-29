import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Object3D } from 'three'
import Loader from './components/layout/Loader'
import Navbar from './components/layout/Navbar'
import ProgressRail from './components/layout/ProgressRail'
import { Aerodynamics, Cockpit, Finale, Heritage, Hero, PowerUnit, Speed, Tyres } from './components/sections'
import { SECTIONS } from './data/sections'
import { useIsMobile, useReducedMotion } from './hooks/useReducedMotion'
import { useScrollProgress } from './hooks/useScrollProgress'
import { loadModel } from './lib/loadModel'

const Scene = lazy(() => import('./components/three/Scene'))
const [hero, aero, power, cockpit, tyres, speed, heritage, finale] = SECTIONS

/** If the browser cannot draw 3D, the story is still readable without it. */
class WithoutScene extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  const mobile = useIsMobile(), reduced = useReducedMotion()
  const [progress, setProgress] = useState(0)
  const [model, setModel] = useState<Object3D | null | undefined>(undefined) // undefined while loading, null if there is none
  const [ready, setReady] = useState(false)
  const finish = useCallback(() => { setProgress(1); setReady(true) }, [])
  const { active, goTo } = useScrollProgress(mobile, reduced, ready)

  useEffect(() => {
    let current = true
    loadModel(share => { if (current) setProgress(share * 0.95) }).then(m => { if (current) setModel(m) })
    return () => { current = false }
  }, [])

  const shared = { mobile, reduced }
  return (
    <>
      <Loader progress={progress} done={ready} />
      <a href="#aerodynamics" className="fixed top-2 left-2 z-40 -translate-y-20 bg-paper px-4 py-2 text-night focus:translate-y-0">Skip to the story</a>
      <Navbar active={active} goTo={goTo} />
      <div id="stage" aria-hidden className="fixed inset-0">
        {model !== undefined && <WithoutScene onFail={finish}><Suspense fallback={null}><Scene key={String(mobile)} model={model} mobile={mobile} still={reduced} onReady={finish} /></Suspense></WithoutScene>}
      </div>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-night via-night/85 via-60% to-transparent md:h-1/2 md:via-night/60" />
      <main id="story" className="relative">
        <Hero data={hero} {...shared} />
        <Aerodynamics data={aero} {...shared} />
        <PowerUnit data={power} {...shared} />
        <Cockpit data={cockpit} {...shared} />
        <Tyres data={tyres} {...shared} />
        <Speed data={speed} {...shared} />
        <Heritage data={heritage} {...shared} />
        <Finale data={finale} {...shared} goTo={goTo} />
      </main>
      <ProgressRail active={active} goTo={goTo} />
    </>
  )
}
