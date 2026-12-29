import { useEffect, useId, useRef, useState, type ElementType, type HTMLAttributes } from 'react'
import { isWeak } from '../../lib/quality'

/** Only Chromium browsers can bend what is behind an element. The others get the same glass without the bending. */
const CAN_BEND = typeof navigator !== 'undefined' && 'userAgentData' in navigator

/**
 * Draws how far each point of the glass bends the picture behind it. The middle is flat, and the rim curves like
 * the edge of a lens. Red carries the sideways shift and green the up and down shift; mid grey means none.
 */
function lens(width: number, height: number, radius: number, rim: number) {
  const scale = 0.5, w = Math.max(2, Math.round(width * scale)), h = Math.max(2, Math.round(height * scale)), canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const context = canvas.getContext('2d')!, image = context.createImageData(w, h)
  const r = Math.min(radius, width / 2, height / 2)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = (x + 0.5) / scale - width / 2, py = (y + 0.5) / scale - height / 2
    const qx = Math.abs(px) - (width / 2 - r), qy = Math.abs(py) - (height / 2 - r), corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
    const inside = r - corner - Math.min(Math.max(qx, qy), 0) // distance to the nearest edge
    const bend = Math.max(0, 1 - Math.max(0, inside) / rim) ** 2.2
    let nx = 0, ny = 0
    if (qx > 0 && qy > 0) { nx = qx / corner; ny = qy / corner } else if (qx > qy) nx = 1; else ny = 1
    const i = (y * w + x) * 4
    image.data[i] = 128 - Math.sign(px) * nx * bend * 127; image.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127; image.data[i + 2] = 128; image.data[i + 3] = 255
  }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

interface Props extends HTMLAttributes<HTMLElement> { as?: 'div' | 'nav' | 'ol' | 'li'; /** Bends the picture behind it, not just blurs it */ bend?: boolean }

/** A piece of liquid glass. Its look is the .glass class in index.css. */
export default function Glass({ as, bend = true, className = '', style, children, ...rest }: Props) {
  const Tag = (as ?? 'div') as ElementType, element = useRef<HTMLElement>(null), id = `glass-${useId().replace(/[^a-z0-9]/gi, '')}`
  const [map, setMap] = useState<{ url: string; width: number; height: number } | null>(null)

  useEffect(() => {
    if (!bend || !CAN_BEND || !matchMedia('(min-width: 768px) and (min-height: 481px)').matches || isWeak()) return
    let timer = 0
    const measure = () => {
      const node = element.current
      if (!node?.offsetWidth) return
      const { offsetWidth: width, offsetHeight: height } = node, radius = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0
      setMap({ url: lens(width, height, radius, Math.min(30, height * 0.45)), width, height })
    }
    const watch = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(measure, 80) })
    watch.observe(element.current!)
    return () => { clearTimeout(timer); watch.disconnect() }
  }, [bend])

  return (
    <Tag ref={element} className={`glass ${className}`} style={map ? { ...style, backdropFilter: `url(#${id}) saturate(1.6) brightness(0.8)` } : style} {...rest}>
      {map && (
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id={id} x="0" y="0" width={map.width} height={map.height} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="soft" />
            <feImage href={map.url} x="0" y="0" width={map.width} height={map.height} preserveAspectRatio="none" result="lens" />
            <feDisplacementMap in="soft" in2="lens" scale="90" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </Tag>
  )
}
