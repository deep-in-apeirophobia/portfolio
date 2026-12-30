"use client"

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { advance, choose, settled, type Layer } from './crossfade'

/**
 * Fades between the children of `box`, which must all sit in the same place,
 * so that child number `active` is the one showing. The rules are in
 * `crossfade.ts`; this applies them to the elements, one animation frame at a
 * time. With reduced motion the change is immediate.
 *
 * A child whose picture has not arrived yet is not faded to straight away:
 * what is showing stays until the picture loads (or fails, or `patience` ms
 * pass), so a slow connection never leaves the box empty.
 */
export function useCrossfade(box: RefObject<HTMLElement | null>, active: number, ms: number, patience: number) {
	const stack = useRef<Layer[]>([])
	const seen = useRef<HTMLElement | null>(null)
	const frame = useRef(0)

	useLayoutEffect(() => {
		const el = box.current
		if (!el) return
		// A new box (the layout was rebuilt) starts with nothing on screen.
		if (seen.current !== el) {
			seen.current = el
			stack.current = []
			cancelAnimationFrame(frame.current)
			frame.current = 0
		}

		const paint = () => {
			Array.from(el.children).forEach((child, i) => {
				const at = stack.current.findIndex(layer => layer.item === i)
				const style = (child as HTMLElement).style
				style.opacity = String(at < 0 ? 0 : stack.current[at].opacity)
				style.visibility = at < 0 ? 'hidden' : 'visible'
				style.zIndex = String(Math.max(0, at))
			})
		}

		const begin = () => {
			stack.current = choose(stack.current, active)
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) stack.current = advance(stack.current, 1)
			paint()

			if (frame.current || settled(stack.current)) return
			let last = performance.now()
			const step = (now: number) => {
				// A frame that arrives late moves no further than a normal one would, so a
				// stutter slows the fade instead of making it skip.
				stack.current = advance(stack.current, Math.min(now - last, 34) / ms)
				last = now
				paint()
				frame.current = settled(stack.current) ? 0 : requestAnimationFrame(step)
			}
			frame.current = requestAnimationFrame(step)
		}

		const child = el.children[active]
		const picture = child instanceof HTMLImageElement ? child : child?.querySelector('img')
		// Nothing showing yet, or the picture is there: go. Otherwise wait for it.
		if (!stack.current.length || !picture || (picture.complete && picture.naturalWidth > 0)) return begin()
		let waiting = true
		const arrived = () => {
			if (!waiting) return
			waiting = false
			begin()
		}
		picture.addEventListener('load', arrived)
		picture.addEventListener('error', arrived)
		const giveUp = window.setTimeout(arrived, patience)
		// Another choice was made first: this one is dropped.
		return () => {
			waiting = false
			picture.removeEventListener('load', arrived)
			picture.removeEventListener('error', arrived)
			clearTimeout(giveUp)
		}
	}, [box, active, ms, patience])

	useEffect(() => () => {
		cancelAnimationFrame(frame.current)
		frame.current = 0
	}, [])
}
