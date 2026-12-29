import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Object3D } from 'three'
import Navbar from './components/layout/Navbar'
import ProgressRail from './components/layout/ProgressRail'
import { SECTION } from './components/sections'
import { FIRST_PROJECT, STORY } from './data/story'
import { useIsMobile, useReducedMotion } from './hooks/useReducedMotion'
import { useScrollProgress } from './hooks/useScrollProgress'
import { loadModel } from './lib/loadModel'
import { isWeak } from './lib/quality'

const Scene = lazy(() => import('./components/three/Scene'))

/** If the browser cannot draw 3D, the page still works without it. */
class WithoutScene extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFail() }
  render() { return this.state.failed ? null : this.props.children }
}

export default function App() {
  const mobile = useIsMobile(), reduced = useReducedMotion()
  const [weak] = useState(isWeak), lite = mobile || weak, [start] = useState(lite) // the car keeps its first version when the window changes size
  useEffect(() => { document.documentElement.classList.toggle('lite', lite) }, [lite])
  const [progress, setProgress] = useState(0)
  const [model, setModel] = useState<Object3D | null | undefined>(undefined) // undefined while loading, null if there is none
  const [ready, setReady] = useState(false)
  const finish = useCallback(() => { setProgress(1); setReady(true) }, [])
  const { active, goTo } = useScrollProgress(mobile, reduced)

  // The words are on screen first. The car downloads behind them and fades in.
  useEffect(() => {
    let current = true
    loadModel(start, share => { if (current) setProgress(share * 0.95) }).then(m => { if (current) setModel(m) })
    return () => { current = false }
  }, [start])

  return (
    <>
      <a href={`#${FIRST_PROJECT ?? 'contact'}`} onClick={e => { e.preventDefault(); goTo(FIRST_PROJECT ?? 'contact') }} className="fixed top-2 left-2 z-40 -translate-y-20 bg-paper px-4 py-2 text-night focus:translate-y-0">Skip to my projects</a>
      <Navbar active={active} goTo={goTo} />
      <div aria-hidden className={`fixed inset-0 transition-opacity duration-1000 ${ready ? '' : 'opacity-0'}`}>
        <div id="stage" className="h-full">
          {model !== undefined && <WithoutScene onFail={finish}><Suspense fallback={null}><Scene key={String(lite)} model={model} mobile={lite} still={reduced} onReady={finish} /></Suspense></WithoutScene>}
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 transition-opacity duration-500 md:h-1/2" style={{ opacity: STORY[active].kind === 'hero' || STORY[active].kind === 'experience' ? 1 : 0 }}><div id="shade" className="h-full bg-gradient-to-t from-night via-night/60 via-60% to-transparent" /></div>
      </div>
      <div role="progressbar" aria-label="Loading the 3D car" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-hidden={ready} className={`fixed inset-x-0 top-0 z-40 h-0.5 origin-left bg-racing transition duration-300 ${ready ? 'opacity-0' : ''}`} style={{ transform: `scaleX(${progress})` }} />
      <main id="story" className="relative">
        {STORY.map(story => { const Part = SECTION[story.kind]; return <Part key={story.id} story={story} mobile={mobile} reduced={reduced} goTo={goTo} /> })}
      </main>
      <ProgressRail active={active} goTo={goTo} />
    </>
  )
}
