"use client"

import { useLayoutEffect, useRef, useState } from 'react'
import { ROW_UNITS, THREADS, threadPin, threadProgress, threadReach, threadRest } from './pinning'

/** How long the free ends take to reach a new row, in ms. */
const TRAVEL = 340

/**
 * One strung figure for the whole list. Every thread keeps its pin on the
 * left edge, spread from the first row to the last; the free ends gather
 * beside the active row. When the project changes the free ends travel to the
 * new row, each at a slightly different rate, so the same threads link the
 * old project to the new one and the figure is never taken down.
 *
 * The figure is laid out by its parent: it stretches from the first row's
 * name to the last row's.
 */
export default function ShuttleThreads({ active, rows, className }: { active: number, rows: number, className?: string }) {
	const art = useRef<SVGSVGElement>(null)
	/** The row the figure is first drawn on. After that the effect moves it. */
	const [first] = useState(active)

	useLayoutEffect(() => {
		const lines = Array.from(art.current?.querySelectorAll('line') ?? [])
		// Start from wherever each thread is now, so a change of mind mid-move bends
		// the path instead of jumping back to the start.
		const from = lines.map(line => Number(line.getAttribute('y2')))
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches
		const began = performance.now()
		let frame = 0
		const draw = (now: number) => {
			const t = still ? 1 : Math.max(0, Math.min(1, (now - began) / TRAVEL))
			lines.forEach((line, i) => {
				const to = threadRest(i, active)
				line.setAttribute('y2', String(from[i] + (to - from[i]) * threadProgress(i, t)))
			})
			if (t < 1) frame = requestAnimationFrame(draw)
		}
		draw(began)
		return () => cancelAnimationFrame(frame)
	}, [active])

	return (
		<svg
			ref={art}
			aria-hidden="true"
			viewBox={`0 0 40 ${(rows - 1) * ROW_UNITS}`}
			preserveAspectRatio="none"
			className={className}
		>
			{Array.from({ length: THREADS }, (_, i) => (
				<line
					key={i}
					x1="1"
					y1={threadPin(i, rows)}
					x2={threadReach(i)}
					// The first paint is already gathered on the current row; the effect moves it from there.
					y2={threadRest(i, first)}
					vectorEffect="non-scaling-stroke"
					strokeWidth=".85"
					strokeOpacity=".75"
				/>
			))}
		</svg>
	)
}
