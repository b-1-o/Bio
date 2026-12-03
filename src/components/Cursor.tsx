import { useEffect, useRef } from 'react'

type CursorState = 'default' | 'link' | 'button' | 'project' | 'click'

const LERP_OUTER = 0.16
const LERP_INNER = 0.42

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

export function Cursor() {
  const rootRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const outerRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  const pos = useRef({ x: 0, y: 0 })
  const outer = useRef({ x: 0, y: 0 })
  const inner = useRef({ x: 0, y: 0 })
  const state = useRef<CursorState>('default')
  const visible = useRef(false)
  const raf = useRef(0)

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return

    const root = rootRef.current
    const innerEl = innerRef.current
    const outerEl = outerRef.current
    const labelEl = labelRef.current
    if (!root || !innerEl || !outerEl || !labelEl) return

    document.documentElement.classList.add('has-custom-cursor')

    const setState = (next: CursorState) => {
      if (state.current === next) return
      state.current = next
      root.dataset.state = next
      if (next === 'project') {
        labelEl.textContent = 'Открыть'
        labelEl.style.opacity = '1'
      } else if (next === 'link') {
        labelEl.textContent = ''
        labelEl.style.opacity = '0'
      } else {
        labelEl.textContent = ''
        labelEl.style.opacity = '0'
      }
    }

    const resolveTarget = (target: EventTarget | null): CursorState => {
      if (!(target instanceof Element)) return 'default'
      if (target.closest('[data-cursor="project"]')) return 'project'
      if (target.closest('button, [role="button"], .button')) return 'button'
      if (target.closest('a, [data-cursor="link"]')) return 'link'
      return 'default'
    }

    const onMove = (e: PointerEvent) => {
      pos.current.x = e.clientX
      pos.current.y = e.clientY
      if (!visible.current) {
        visible.current = true
        root.classList.add('is-visible')
        outer.current.x = e.clientX
        outer.current.y = e.clientY
        inner.current.x = e.clientX
        inner.current.y = e.clientY
      }
      setState(resolveTarget(e.target))
    }

    const onLeave = () => {
      visible.current = false
      root.classList.remove('is-visible')
      setState('default')
    }

    const onDown = () => {
      setState('click')
      root.classList.add('is-click')
    }

    const onUp = (e: PointerEvent) => {
      root.classList.remove('is-click')
      setState(resolveTarget(e.target))
    }

    const tick = () => {
      outer.current.x = lerp(outer.current.x, pos.current.x, LERP_OUTER)
      outer.current.y = lerp(outer.current.y, pos.current.y, LERP_OUTER)
      inner.current.x = lerp(inner.current.x, pos.current.x, LERP_INNER)
      inner.current.y = lerp(inner.current.y, pos.current.y, LERP_INNER)

      outerEl.style.transform = `translate3d(${outer.current.x}px,${outer.current.y}px,0) translate(-50%,-50%)`
      innerEl.style.transform = `translate3d(${inner.current.x}px,${inner.current.y}px,0) translate(-50%,-50%)`

      raf.current = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    raf.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf.current)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.classList.remove('has-custom-cursor')
    }
  }, [])

  return (
    <div ref={rootRef} className="cursor" aria-hidden="true" data-state="default">
      <div ref={outerRef} className="cursor__outer">
        <span ref={labelRef} className="cursor__label" />
      </div>
      <div ref={innerRef} className="cursor__inner" />
    </div>
  )
}
