"use client"

import { frame } from 'motion'
import { useMotionValue, useSpring } from 'motion/react'
import { useEffect, type RefObject } from 'react'

const spring = { damping: 30, stiffness: 90, restDelta: 0.001 }

/**
 * A point of light that follows the pointer within `ref`, in that element's
 * own pixel space, resting at `idle` (fractions of the box) until the pointer
 * arrives, or at `idleNarrow` where the window is too narrow for the light to
 * clear the text. Returned values are already sprung.
 */
export function usePointerLight(ref: RefObject<Element | null>, idle: [number, number], enabled = true, idleNarrow?: [number, number]) {
	const xPoint = useMotionValue(0)
	const yPoint = useMotionValue(0)
	const radius = useMotionValue(600)
	const x = useSpring(xPoint, spring)
	const y = useSpring(yPoint, spring)

	useEffect(() => {
		const el = ref.current
		if (!el) return
		const rest = () => {
			const r = el.getBoundingClientRect()
			radius.set(Math.max(r.width, r.height) * 0.55)
			const at = idleNarrow && window.matchMedia('(max-width: 1099px)').matches ? idleNarrow : idle
			return { x: r.width * at[0], y: r.height * at[1] }
		}
		const start = rest()
		xPoint.set(start.x); yPoint.set(start.y)
		x.jump(start.x); y.jump(start.y)

		const onResize = () => {
			const p = rest()
			xPoint.set(p.x); yPoint.set(p.y)
			if (!enabled) { x.jump(p.x); y.jump(p.y) }
		}
		window.addEventListener('resize', onResize)
		if (!enabled) return () => window.removeEventListener('resize', onResize)

		const onMove = ({ clientX, clientY }: PointerEvent) => {
			frame.read(() => {
				const r = el.getBoundingClientRect()
				xPoint.set(clientX - r.left)
				yPoint.set(Math.min(clientY - r.top, r.height + 80))
			})
		}
		window.addEventListener('pointermove', onMove)
		return () => {
			window.removeEventListener('pointermove', onMove)
			window.removeEventListener('resize', onResize)
		}
	// idle is a tuple literal at every call site; the ref and flag are what can change
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ref, enabled])

	return { x, y, radius }
}
