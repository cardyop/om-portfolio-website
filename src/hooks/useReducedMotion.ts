import { useSyncExternalStore } from 'react'

function useMedia(query: string) {
  return useSyncExternalStore(
    tell => { const m = matchMedia(query); m.addEventListener('change', tell); return () => m.removeEventListener('change', tell) },
    () => matchMedia(query).matches,
  )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
/** Narrow screens, and phones held sideways, get the simpler scene. */
export const useIsMobile = () => useMedia('(max-width: 767px), (max-height: 480px)')
