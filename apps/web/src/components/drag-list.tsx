import { animate } from "motion/react"
import {
  type PointerEvent as Press,
  type RefObject,
  type TouchEvent as Touching,
  useEffect,
  useRef,
} from "react"
import { EXIT, SPRING } from "./motion"

// Picking rows up and dropping them somewhere else, in the same list or another
// one. A mouse drags straight away; a finger holds first, so scrolling and
// swiping still work. On a `data-grip` (the drag icon) a finger drags at once.
//
// Put the handlers on an element around everything, `data-drag-id` on each row
// and `data-zone` on each place a row can land. While a row is held, `onOver`
// says where it would go, and the caller renders the lists that way, so the
// other rows make room. Keep another way to move rows (a menu) for keyboards.
export type DragList = {
  // `before` is the row it lands in front of, or null for the end.
  onOver: (id: string, zone: string, before: string | null) => void
  onDrop: () => void
  onCancel: () => void
}

const HOLD = 300
const SLOP = 8
// Rows are still sliding right after a change, so where they are means little.
const REST = 180
const EDGE = 96

type Held = {
  id: string
  ghost: HTMLElement
  left: number
  top: number
  height: number
  dx: number
  dy: number
  x: number
  y: number
  zone: string
  before: string | null
  since: number
  frame: number
}

export function useDragList(root: RefObject<HTMLElement | null>, list: DragList) {
  const now = useRef(list)
  now.current = list
  const held = useRef<Held | null>(null)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  function lift(row: HTMLElement, x: number, y: number) {
    const id = row.dataset.dragId as string
    const box = row.getBoundingClientRect()
    const ghost = row.cloneNode(true) as HTMLElement
    ghost.removeAttribute("data-drag-id")
    ghost.setAttribute("aria-hidden", "true")
    ghost.inert = true
    ghost.classList.add("drag-ghost")
    Object.assign(ghost.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      transformOrigin: `${x - box.left}px ${y - box.top}px`,
    })
    document.body.append(ghost)
    document.documentElement.classList.add("is-dragging")
    navigator.vibrate?.(10)
    const zone = row.closest<HTMLElement>("[data-zone]")?.dataset.zone ?? ""
    const next = rowsIn(row.closest("[data-zone]"), null)
    held.current = {
      id,
      ghost,
      left: box.left,
      top: box.top,
      height: box.height,
      dx: x - box.left,
      dy: y - box.top,
      x,
      y,
      zone,
      before: next[next.indexOf(row) + 1]?.dataset.dragId ?? null,
      since: 0,
      frame: 0,
    }
    now.current.onOver(id, zone, held.current.before)
    const tick = () => {
      const h = held.current
      if (!h) return
      // Near the top or bottom of the window, the page comes along.
      const by = h.y < EDGE ? h.y - EDGE : h.y > innerHeight - EDGE ? h.y - innerHeight + EDGE : 0
      if (by) scrollBy(0, by / 8)
      look(h)
      h.frame = requestAnimationFrame(tick)
    }
    tick()
  }
  function rowsIn(zone: Element | null, not: string | null) {
    return zone
      ? [...zone.querySelectorAll<HTMLElement>("[data-drag-id]")].filter(
          (r) => r.closest("[data-zone]") === zone && r.dataset.dragId !== not,
        )
      : []
  }
  function look(h: Held) {
    h.ghost.style.translate = `${h.x - h.dx - h.left}px ${h.y - h.dy - h.top}px`
    if (performance.now() - h.since < REST) return
    // The innermost place under the pointer. Between places, it stays put.
    const zone = [...(root.current?.querySelectorAll<HTMLElement>("[data-zone]") ?? [])]
      .filter((z) => {
        const b = z.getBoundingClientRect()
        return h.x >= b.left && h.x <= b.right && h.y >= b.top && h.y <= b.bottom
      })
      .at(-1)
    if (!zone) return
    const middle = h.y - h.dy + h.height / 2
    const before =
      rowsIn(zone, h.id).find((r) => {
        const b = r.getBoundingClientRect()
        return b.top + b.height / 2 > middle
      })?.dataset.dragId ?? null
    const name = zone.dataset.zone as string
    // Shrinks over a small target, like a day, so you can see where it goes.
    h.ghost.classList.toggle("is-small", zone.tagName === "BUTTON")
    if (name === h.zone && before === h.before) return
    Object.assign(h, { zone: name, before, since: performance.now() })
    now.current.onOver(h.id, name, before)
  }
  function end(drop: boolean) {
    stop.current?.()
    const h = held.current
    if (!h) return
    held.current = null
    cancelAnimationFrame(h.frame)
    document.documentElement.classList.remove("is-dragging")
    if (!drop) now.current.onCancel()
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const done = () => {
      h.ghost.remove()
      if (drop) now.current.onDrop()
    }
    const zone = drop
      ? [...(root.current?.querySelectorAll<HTMLElement>("[data-zone]") ?? [])].find(
          (z) => z.dataset.zone === h.zone,
        )
      : undefined
    const to = [...(zone?.querySelectorAll<HTMLElement>("[data-drag-id]") ?? [])]
      .find((r) => r.dataset.dragId === h.id)
      ?.getBoundingClientRect()
    h.ghost.classList.add("is-down")
    if (calm) done()
    // Settles into its new place, or fades when that isn't on screen.
    else if (to) {
      const from = { x: h.x - h.dx, y: h.y - h.dy }
      animate(0, 1, {
        ...SPRING,
        onUpdate: (p) => {
          h.ghost.style.translate = `${from.x + (to.left - from.x) * p - h.left}px ${from.y + (to.top - from.y) * p - h.top}px`
        },
      })
      setTimeout(done, 340)
    } else animate(h.ghost, { opacity: 0 }, EXIT).then(done)
  }

  const rowAt = (target: EventTarget) => {
    const el = target as HTMLElement
    return held.current ||
      document.querySelector(".drag-ghost") ||
      el.closest("button:not([data-row], [data-grip]), input, [role=menu]")
      ? null
      : el.closest<HTMLElement>("[data-drag-id]")
  }

  function onPointerDown(event: Press) {
    if (event.pointerType === "touch" || event.button !== 0) return
    const row = rowAt(event.target)
    if (!row) return
    const { clientX, clientY } = event
    const move = (e: PointerEvent) => {
      if (!held.current && Math.hypot(e.clientX - clientX, e.clientY - clientY) > 5)
        lift(row, clientX, clientY)
      if (held.current) Object.assign(held.current, { x: e.clientX, y: e.clientY })
    }
    const up = () => {
      // Letting go over a link or button isn't a click on it.
      if (held.current) {
        const block = (e: Event) => {
          e.preventDefault()
          e.stopPropagation()
        }
        window.addEventListener("click", block, { capture: true, once: true })
        setTimeout(() => window.removeEventListener("click", block, true))
      }
      end(true)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && held.current) {
        e.stopPropagation()
        end(false)
      }
    }
    const off = () => end(false)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", off)
    window.addEventListener("keydown", key, true)
    stop.current = () => {
      stop.current = null
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", off)
      window.removeEventListener("keydown", key, true)
    }
  }

  function onTouchStart(event: Touching) {
    stop.current?.()
    const row = rowAt(event.target)
    const first = event.touches[0]
    if (!row || !first || event.touches.length > 1) return
    // Listens on what was touched: it keeps getting the finger's moves even
    // after its row has gone to another list.
    const el = event.target as HTMLElement
    const { clientX, clientY } = first
    const grip = !!el.closest("[data-grip]")
    const timer = grip ? 0 : window.setTimeout(() => lift(row, clientX, clientY), HOLD)
    const move = (e: TouchEvent) => {
      const t = e.touches[0]
      if (!t) return
      if (grip && e.cancelable) e.preventDefault()
      if (!held.current && grip) {
        if (Math.hypot(t.clientX - clientX, t.clientY - clientY) < 4) return
        lift(row, clientX, clientY)
      }
      if (!held.current) {
        if (Math.hypot(t.clientX - clientX, t.clientY - clientY) > SLOP) stop.current?.()
        return
      }
      if (e.cancelable) e.preventDefault()
      Object.assign(held.current, { x: t.clientX, y: t.clientY })
    }
    const up = (e: TouchEvent) => {
      if (held.current && e.cancelable) e.preventDefault()
      end(true)
    }
    const off = () => end(false)
    // Keeps the row's own swipe out of it while it's held.
    const mute = (e: Event) => {
      if (grip || held.current) e.stopPropagation()
    }
    const menu = (e: Event) => e.preventDefault()
    el.addEventListener("touchmove", move, { passive: false })
    el.addEventListener("touchend", up)
    el.addEventListener("touchcancel", off)
    window.addEventListener("pointermove", mute, true)
    window.addEventListener("contextmenu", menu, true)
    stop.current = () => {
      stop.current = null
      clearTimeout(timer)
      el.removeEventListener("touchmove", move)
      el.removeEventListener("touchend", up)
      el.removeEventListener("touchcancel", off)
      window.removeEventListener("pointermove", mute, true)
      window.removeEventListener("contextmenu", menu, true)
    }
  }
  return { onPointerDown, onTouchStart }
}
