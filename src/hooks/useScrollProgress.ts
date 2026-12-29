import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useCallback, useEffect, useRef, useState } from 'react'
import { STORY } from '../data/story'
import { buildStageTimeline, layout, stage } from '../lib/stage'

gsap.registerPlugin(ScrollTrigger)

/**
 * Connects scrolling to the story: the camera, the car and the text all follow the same position.
 * Returns the section on screen, and a function that scrolls to a section.
 */
export function useScrollProgress(mobile: boolean, reduced: boolean) {
  const [active, setActive] = useState(0)
  const lenis = useRef<Lenis | null>(null), scrub = useRef<ScrollTrigger | undefined>(undefined)

  useEffect(() => {
    const context = gsap.context(() => {
      const timeline = buildStageTimeline(mobile), { list, total } = layout(mobile)
      const element = (id: string, part = '') => document.querySelector<HTMLElement>(`#${id} ${part}`)

      if (reduced) {
        // No camera movement: each section shows one still view, with a simple fade between them.
        const canvas = document.querySelector('#stage'), show = (i: number) => timeline.time(list[i].time(list[i].section.still))
        let shown = 0
        show(0)
        list.forEach(({ section }, i) => ScrollTrigger.create({
          trigger: `#${section.id}`, start: 'top center', end: 'bottom center',
          onToggle: self => {
            if (!self.isActive || shown === i) return
            shown = i; setActive(i)
            gsap.timeline({ overwrite: true }).to(canvas, { opacity: 0, duration: 0.2 }).call(() => { show(i); stage.spin = stage.speed = 0 }).to(canvas, { opacity: 1, duration: 0.3 }, '+=0.05')
          },
        }))
        return
      }

      // Each piece fades by itself, because glass goes blind while something around it is fading.
      // Text fades in as its section arrives and out as it leaves, so one idea is on screen at a time.
      const text = gsap.timeline({ paused: true })
      list.forEach(({ section, start, length, time }, i) => {
        const content = gsap.utils.toArray<HTMLElement>(`#${section.id} [data-fade]`), specs = gsap.utils.toArray<HTMLElement>(`#${section.id} [data-spec]`), end = start + length - 1
        if (i > 0) text.fromTo(content, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' }, start - 0.3)
        if (i < list.length - 1) text.fromTo(content, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.35, immediateRender: false }, section.leave === undefined ? end + 0.05 : time(section.leave)) // some leave early, to show the race
        const slow = section.kind === 'skills'
        specs.forEach((spec, n) => text.fromTo(spec, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: slow ? 0.25 : 0.2, ease: 'power2.out' }, slow ? time(0.3 + (n * 0.4) / Math.max(1, specs.length - 1)) : start + 0.05 + n * 0.12))
      })

      // The dark behind the words of the first section goes with them, and is back for the experience.
      const opening = list[0], later = list.find(l => l.section.kind === 'experience')
      text.fromTo('#shade', { opacity: 1 }, { opacity: 0, duration: 0.35 }, opening.time(opening.section.leave ?? 1))
      if (later) text.fromTo('#shade', { opacity: 0 }, { opacity: 1, duration: 0.3, immediateRender: false }, later.start - 0.5)

      const rail = element('experience', '[data-track]'), history = list.find(l => l.section.kind === 'experience')
      if (rail && history) text.fromTo(rail, { x: 0 }, { x: () => -Math.max(0, rail.scrollWidth - rail.parentElement!.clientWidth), duration: history.length - 1.2, ease: 'none' }, history.start + 0.1)
      text.set({}, {}, total)

      const both = gsap.timeline({ scrollTrigger: {
        trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true,
        onUpdate: self => { const now = self.progress * total; setActive(Math.max(0, list.findLastIndex(l => now >= l.start - 0.5))) },
      } })
      scrub.current = both.scrollTrigger
      both.to([timeline, text], { time: total, duration: total, ease: 'none' })

      const smooth = new Lenis({ lerp: 0.12 }), tick = (t: number) => smooth.raf(t * 1000)
      lenis.current = smooth
      smooth.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)
      return () => { gsap.ticker.remove(tick); smooth.destroy(); lenis.current = null }
    })
    return () => context.revert()
  }, [mobile, reduced])

  const goTo = useCallback((id: string) => {
    const section = document.getElementById(id), i = STORY.findIndex(s => s.id === id)
    if (!section) return
    // Stop a little way in, where the text has settled.
    const top = section.offsetTop + (reduced || i === 0 ? 0 : innerHeight * 0.3)
    // Far away sections open at once, so nobody has to sit through the animation to reach the projects.
    const far = Math.abs(top - scrollY) > innerHeight * 2.2
    if (lenis.current) {
      lenis.current.scrollTo(top, far ? { immediate: true, force: true } : { duration: 1.2 })
      if (far) requestAnimationFrame(() => { ScrollTrigger.update(); scrub.current?.getTween()?.progress(1) })
    }
    else scrollTo({ top })
    section.focus({ preventScroll: true })
  }, [reduced])

  return { active, goTo }
}
